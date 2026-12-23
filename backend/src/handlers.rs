use axum::{
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use serde_json::json;
use sqlx::{query, query_as, query_scalar, AssertSqlSafe, Row};
use std::path::PathBuf;
use std::sync::Arc;

use crate::db::{CATALOGO_WHERE, order_items, product_views};
use crate::imagen::{miniatura_de, preparar_con_miniatura, reoptimizar};
use crate::models::{
    AppState, AltInput, CategoryInput, CreateOrder, ErrorBody, ExchangeRateInput, ProductCategoryInput, ProductInput,
    ProductQuery, ProductRow, ReorderImages, StatusInput, bad, clave_miniatura, conflict,
    from_cents, is_admin, is_unique, multipart_error, now, reproceso_json, slug_unico, slugify,
    to_cents, validar_imagen, Reproceso,
};

// ---------------------------------------------------------------------------
// Public catalog
// ---------------------------------------------------------------------------

pub async fn health(State(state): State<AppState>) -> impl IntoResponse {
    match sqlx::query("SELECT 1").execute(&state.db).await {
        Ok(_) => (StatusCode::OK, Json(json!({"status": "ok", "database": "postgresql"}))),
        Err(_) => (StatusCode::SERVICE_UNAVAILABLE, Json(json!({"status": "unavailable", "database": "unavailable"}))),
    }
}

pub async fn list_products(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<ProductQuery>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    let buscar = query.search.as_deref().map(str::trim).filter(|s| !s.is_empty());
    let categoria = query.category.as_deref().map(str::trim).filter(|s| !s.is_empty());
    let where_sql = if query.offers.unwrap_or(false) {
        format!("{CATALOGO_WHERE} AND p.original_price_cents IS NOT NULL AND p.original_price_cents > p.base_price_cents")
    } else {
        CATALOGO_WHERE.to_string()
    };
    let count_sql = format!("SELECT COUNT(*) FROM products p WHERE {where_sql}");
    // Audited: dynamic parts are fixed filter fragments; data is bound.
    let total: i64 = query_scalar::<_, i64>(AssertSqlSafe(count_sql.as_str()))
        .bind(buscar).bind(categoria)
        .fetch_one(&state.db).await.map_err(|e| { tracing::error!(error = %e, "no se pudo contar el catalogo"); StatusCode::INTERNAL_SERVER_ERROR })?;
    let page = query.page.unwrap_or(1).clamp(1, 10_000);
    let page_size = query.page_size.unwrap_or(20).clamp(1, 60);
    let select_sql = format!(
        "SELECT p.id, p.slug, p.name, p.description, p.base_price_cents, p.original_price_cents, p.published, p.category_id, p.created_at, p.updated_at FROM products p WHERE {where_sql} ORDER BY p.created_at DESC, p.id LIMIT $3 OFFSET $4");
    let filas = query_as::<_, ProductRow>(AssertSqlSafe(select_sql.as_str()))
        .bind(buscar).bind(categoria).bind(page_size).bind((page - 1) * page_size)
        .fetch_all(&state.db).await.map_err(|e| { tracing::error!(error = %e, "no se pudo listar el catalogo"); StatusCode::INTERNAL_SERVER_ERROR })?;
    let base = format!("{}://{}", crate::models::env_or("PUBLIC_SCHEME", "http"), headers.get("host").and_then(|v| v.to_str().ok()).unwrap_or("localhost"));
    let items = product_views(&state, filas, &base).await.map_err(|e| { tracing::error!(error = %e, "no se pudieron cargar los productos"); StatusCode::INTERNAL_SERVER_ERROR })?;
    Ok(Json(json!({"items": items, "total": total, "page": page, "pageSize": page_size, "hasMore": page * page_size < total})))
}

pub async fn get_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, StatusCode> {
    let product = query_as::<_, ProductRow>("SELECT id, slug, name, description, base_price_cents, original_price_cents, published, category_id, created_at, updated_at FROM products WHERE id = $1 AND published = TRUE")
        .bind(id).fetch_optional(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let Some(product) = product else { return Ok(StatusCode::NOT_FOUND.into_response()) };
    let base = format!("{}://{}", crate::models::env_or("PUBLIC_SCHEME", "http"), headers.get("host").and_then(|v| v.to_str().ok()).unwrap_or("localhost"));
    Ok(Json(crate::models::product_view(&state, product, &base).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?).into_response())
}

// ---------------------------------------------------------------------------
// Exchange rate (USD -> CUP), set by the admin
// ---------------------------------------------------------------------------

async fn exchange_rate_json(state: &AppState) -> Result<serde_json::Value, sqlx::Error> {
    let row = query("SELECT usd_to_cup, updated_at FROM store_settings WHERE id = 1")
        .fetch_optional(&state.db).await?;
    Ok(match row {
        Some(r) => json!({"usdToCup": r.get::<Option<f64>, _>("usd_to_cup"), "updatedAt": r.get::<String, _>("updated_at")}),
        None => json!({"usdToCup": null, "updatedAt": now()}),
    })
}

/// GET /api/exchange-rate — tasa pública que usa la tienda para mostrar CUP.
pub async fn get_exchange_rate(State(state): State<AppState>) -> Result<Json<serde_json::Value>, StatusCode> {
    exchange_rate_json(&state).await.map(Json).map_err(|e| { tracing::error!(error = %e, "no se pudo leer la tasa"); StatusCode::INTERNAL_SERVER_ERROR })
}

/// PUT /api/admin/exchange-rate — el admin fija (o quita con `null`) la tasa.
pub async fn set_exchange_rate(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<ExchangeRateInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if let Some(rate) = req.usd_to_cup {
        if !rate.is_finite() || rate <= 0.0 || rate > 1_000_000.0 {
            return Err(bad("La tasa debe ser un número mayor que 0."));
        }
    }
    query("INSERT INTO store_settings (id, usd_to_cup, updated_at) VALUES (1, $1, $2) ON CONFLICT (id) DO UPDATE SET usd_to_cup = EXCLUDED.usd_to_cup, updated_at = EXCLUDED.updated_at")
        .bind(req.usd_to_cup).bind(now())
        .execute(&state.db).await.map_err(|e| { tracing::error!(error = %e, "no se pudo guardar la tasa"); bad("Database error") })?;
    let body = exchange_rate_json(&state).await.map_err(|e| { tracing::error!(error = %e, "no se pudo leer la tasa"); bad("Database error") })?;
    Ok(Json(body).into_response())
}

// ---------------------------------------------------------------------------
// Public orders (checkout)
// ---------------------------------------------------------------------------

#[allow(clippy::explicit_auto_deref)]
pub async fn create_order(
    State(state): State<AppState>,
    Json(req): Json<CreateOrder>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if req.customer_name.trim().is_empty() || req.customer_phone.trim().is_empty() || req.delivery_address.trim().is_empty() || req.items.is_empty() || req.items.len() > 50 {
        return Err(bad("Customer details and 1-50 items are required."));
    }
    let mut tx = state.db.begin().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    let order_id = uuid::Uuid::new_v4().to_string();
    let created = now();
    let mut total_cents = 0_i64;
    let mut lines = Vec::new();
    for item in req.items {
        if !(1..=20).contains(&item.quantity) { return Err(bad("Quantity must be between 1 and 20.")); }
        let row = query_as::<_, (String, String, i64)>("SELECT id, name, base_price_cents FROM products WHERE id=$1 AND published=TRUE")
            .bind(&item.product_id).fetch_optional(&mut *tx).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
        let Some((product_id, product_name, price_cents)) = row else { return Err(bad("A selected product is unavailable.")); };
        let line_total_cents = price_cents * item.quantity;
        total_cents += line_total_cents;
        lines.push((product_id, product_name, price_cents, item.quantity, line_total_cents));
    }
    query("INSERT INTO orders (id,status,customer_name,customer_phone,delivery_address,notes,total_cents,created_at,updated_at) VALUES ($1, 'Pending', $2, $3, $4, $5, $6, $7, $8)")
        .bind(&order_id).bind(req.customer_name.trim()).bind(req.customer_phone.trim()).bind(req.delivery_address.trim()).bind(req.notes.as_deref().map(str::trim)).bind(total_cents).bind(&created).bind(&created)
        .execute(&mut *tx).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    let respuesta_items: Vec<serde_json::Value> = lines.iter().map(|(_, nombre, precio, cantidad, total_linea)| {
        json!({"name": nombre, "unitPrice": from_cents(*precio), "quantity": cantidad, "lineTotal": from_cents(*total_linea)})
    }).collect();
    for (sort_order, (product_id, name, price, quantity, line_total)) in lines.into_iter().enumerate() {
        query("INSERT INTO order_items (id,order_id,product_id,product_name_snapshot,unit_price_cents,quantity,line_total_cents,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)")
            .bind(uuid::Uuid::new_v4().to_string()).bind(&order_id).bind(product_id).bind(name).bind(price).bind(quantity).bind(line_total).bind(sort_order as i64)
            .execute(&mut *tx).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    }
    tx.commit().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    Ok((StatusCode::CREATED, Json(json!({
        "id": order_id, "status": "Pending",
        "customerName": req.customer_name.trim(),
        "customerPhone": req.customer_phone.trim(),
        "deliveryAddress": req.delivery_address.trim(),
        "notes": req.notes.as_deref().map(str::trim).filter(|n| !n.is_empty()),
        "total": from_cents(total_cents),
        "createdAt": created, "updatedAt": created, "items": respuesta_items,
    }))).into_response())
}

// ---------------------------------------------------------------------------
// Admin: products
// ---------------------------------------------------------------------------

pub async fn admin_products(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let products = query_as::<_, ProductRow>("SELECT id, slug, name, description, base_price_cents, original_price_cents, published, category_id, created_at, updated_at FROM products ORDER BY created_at DESC, id")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let base = format!("{}://{}", crate::models::env_or("PUBLIC_SCHEME", "http"), headers.get("host").and_then(|v| v.to_str().ok()).unwrap_or("localhost"));
    let result = product_views(&state, products, &base).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(result).into_response())
}

#[allow(clippy::explicit_auto_deref)]
pub async fn create_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<ProductInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if req.name.trim().is_empty() || req.base_price < 0.0 { return Err(bad("Name and a non-negative price are required.")); }
    let id = uuid::Uuid::new_v4().to_string();
    let timestamp = now();
    let base_slug = req.slug.as_deref().map(slugify).filter(|s| !s.is_empty()).unwrap_or_else(|| slugify(&req.name));
    let mut tx = state.db.begin().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    let slug = slug_unico(&mut *tx, &base_slug).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    query("INSERT INTO products (id,slug,name,description,base_price_cents,original_price_cents,published,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)")
        .bind(&id).bind(&slug).bind(req.name.trim()).bind(req.description.unwrap_or_default().trim()).bind(to_cents(req.base_price)).bind(req.original_price.map(to_cents)).bind(req.published).bind(&timestamp).bind(&timestamp)
        .execute(&mut *tx).await.map_err(|e| if is_unique(&e) { conflict(format!("El identificador \"{}\" ya está en uso. Cambia el identificador; el nombre puede repetirse.", slug)) } else { tracing::error!(error = %e, "no se pudo crear el producto"); let detalle = match &e { sqlx::Error::Database(db) => db.message().to_string(), _ => e.to_string() }; bad(&format!("No se pudo crear el producto: {detalle}")) })?;
    tx.commit().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    Ok((StatusCode::CREATED, Json(json!({
        "id": id, "slug": slug, "name": req.name, "basePrice": from_cents(to_cents(req.base_price)),
        "published": req.published,
        "createdAt": timestamp, "updatedAt": timestamp, "images": [],
    }))).into_response())
}

#[allow(clippy::explicit_auto_deref)]
pub async fn update_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<ProductInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if req.name.trim().is_empty() || req.base_price < 0.0 { return Err(bad("Name and a non-negative price are required.")); }
    let result = query("UPDATE products SET slug=COALESCE(NULLIF($1,''),slug),name=$2,description=$3,base_price_cents=$4,original_price_cents=$5,published=$6,updated_at=$7 WHERE id=$8")
        .bind(req.slug.as_deref().map(slugify).unwrap_or_default()).bind(req.name.trim()).bind(req.description.unwrap_or_default().trim()).bind(to_cents(req.base_price)).bind(req.original_price.map(to_cents)).bind(req.published).bind(now()).bind(&id)
        .execute(&state.db).await.map_err(|e| if is_unique(&e) { conflict("Ese identificador ya está en uso por otro producto. Cambia el identificador; el nombre puede repetirse.".to_string()) } else { tracing::error!(error = %e, "operacion fallida"); bad("Could not update product") })?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

pub async fn delete_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<StatusCode, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED) }
    // Las filas de product_images se borran en cascada; los archivos hay que quitarlos a mano.
    let claves: Vec<String> = query_scalar("SELECT blob_key FROM product_images WHERE product_id=$1")
        .bind(&id).fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let result = query("DELETE FROM products WHERE id=$1").bind(&id).execute(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    if result.rows_affected() == 0 { return Ok(StatusCode::NOT_FOUND) }
    for key in claves {
        let _ = tokio::fs::remove_file(state.uploads.join(&key)).await;
        let _ = tokio::fs::remove_file(state.uploads.join(clave_miniatura(&key))).await;
    }
    Ok(StatusCode::NO_CONTENT)
}

// ---------------------------------------------------------------------------
// Admin: product images
// ---------------------------------------------------------------------------

pub async fn upload_image(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    mut multipart: axum::extract::Multipart,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    // Validar el producto antes de escribir nada en disco para no dejar archivos huérfanos.
    let existe: Option<i32> = query_scalar("SELECT 1 FROM products WHERE id = $1")
        .bind(&id).fetch_optional(&state.db).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    if existe.is_none() { return Ok(StatusCode::NOT_FOUND.into_response()) }
    let mut bytes = Vec::new();
    let mut alt = String::new();
    while let Some(field) = multipart.next_field().await.map_err(|e| multipart_error(&e))? {
        if field.name() == Some("file") || field.name() == Some("image") {
            bytes = field.bytes().await.map_err(|e| multipart_error(&e))?.to_vec();
        } else if field.name() == Some("altText") {
            alt = field.text().await.unwrap_or_default().trim().to_string();
        }
    }
    let content_type = validar_imagen(&bytes)?;
    let (foto, miniatura) = preparar_con_miniatura(bytes, content_type).await;
    let (bytes, content_type, extension) = (foto.bytes, foto.content_type, foto.extension);
    let size_bytes = bytes.len() as i64;
    let key = format!("{}.{extension}", uuid::Uuid::new_v4());
    tokio::fs::create_dir_all(&state.uploads).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not store image") })?;
    tokio::fs::write(state.uploads.join(&key), bytes).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not store image") })?;
    let thumb_key = match miniatura {
        Some(mini) => {
            let clave_thumb = clave_miniatura(&key);
            match tokio::fs::write(state.uploads.join(&clave_thumb), mini.bytes).await {
                Ok(()) => Some(clave_thumb),
                Err(e) => { tracing::error!(error = %e, "no se pudo guardar la miniatura"); None }
            }
        }
        None => None,
    };
    let image_id = uuid::Uuid::new_v4().to_string();
    let siguiente: i64 = query("SELECT COALESCE(MAX(sort_order) + 1, 0) FROM product_images WHERE product_id = $1")
        .bind(&id).fetch_one(&state.db).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not save image") })?.get(0);
    query("INSERT INTO product_images (id,product_id,blob_key,content_type,size_bytes,sort_order,alt_text) VALUES ($1,$2,$3,$4,$5,$6,$7)")
        .bind(&image_id).bind(&id).bind(&key).bind(content_type).bind(size_bytes).bind(siguiente).bind(alt)
        .execute(&state.db).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not save image") })?;
    Ok((StatusCode::CREATED, Json(json!({
        "id": image_id, "blobKey": key, "thumbKey": thumb_key, "contentType": content_type,
        "sizeBytes": size_bytes, "sortOrder": siguiente,
    }))).into_response())
}

#[allow(clippy::explicit_auto_deref)]
pub async fn reorder_images(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<ReorderImages>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if req.ids.is_empty() || req.ids.len() > 30 { return Err(bad("La galeria admite entre 1 y 30 fotos.")) }
    let actuales: Vec<String> = query("SELECT id FROM product_images WHERE product_id = $1 ORDER BY sort_order")
        .bind(&id).fetch_all(&state.db).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not reorder images") })?.into_iter().map(|r| r.get(0)).collect();
    let mut a = actuales.clone(); let mut b = req.ids.clone(); a.sort(); b.sort();
    if a != b { return Err(bad("La lista de fotos no coincide con las del producto. Recarga el producto y vuelve a intentarlo.")) }
    let mut tx = state.db.begin().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not reorder images") })?;
    for (posicion, image_id) in req.ids.iter().enumerate() {
        query("UPDATE product_images SET sort_order = $1 WHERE id = $2 AND product_id = $3")
            .bind(posicion as i64).bind(image_id).bind(&id)
            .execute(&mut *tx).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not reorder images") })?;
    }
    tx.commit().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not reorder images") })?;
    Ok(StatusCode::NO_CONTENT.into_response())
}

pub async fn update_image(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((id, image_id)): Path<(String, String)>,
    Json(req): Json<AltInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if req.alt_text.chars().count() > 200 { return Err(bad("El texto alternativo no puede pasar de 200 caracteres.")) }
    let result = query("UPDATE product_images SET alt_text = $1 WHERE id = $2 AND product_id = $3")
        .bind(req.alt_text.trim()).bind(image_id).bind(&id)
        .execute(&state.db).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not update image") })?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

pub async fn delete_image(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((id, image_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let blob = query("SELECT blob_key FROM product_images WHERE id = $1 AND product_id = $2")
        .bind(&image_id).bind(&id).fetch_optional(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let Some(row) = blob else { return Ok(StatusCode::NOT_FOUND.into_response()) };
    let result = query("DELETE FROM product_images WHERE id = $1 AND product_id = $2")
        .bind(&image_id).bind(&id).execute(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    if result.rows_affected() > 0 {
        let key = row.get::<String, _>("blob_key");
        let clave_thumb = clave_miniatura(&key);
        let _ = tokio::fs::remove_file(state.uploads.join(&key)).await;
        let _ = tokio::fs::remove_file(state.uploads.join(clave_thumb)).await;
    }
    Ok(StatusCode::NO_CONTENT.into_response())
}

pub async fn generate_thumbs(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let filas = query_as::<_, (String, String)>("SELECT blob_key, content_type FROM product_images")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let (mut generadas, mut existentes, mut omitidas) = (0_i64, 0_i64, 0_i64);
    for (blob_key, content_type) in filas {
        let clave_thumb = clave_miniatura(&blob_key);
        if tokio::fs::try_exists(state.uploads.join(&clave_thumb)).await.unwrap_or(false) { existentes += 1; continue; }
        let Ok(bytes) = tokio::fs::read(state.uploads.join(&blob_key)).await else { omitidas += 1; continue; };
        let extension = blob_key.rsplit_once('.').map(|(_, e)| e).unwrap_or("").to_string();
        let Some(mini) = miniatura_de(bytes, content_type, extension).await else { omitidas += 1; continue; };
        match tokio::fs::write(state.uploads.join(&clave_thumb), mini.bytes).await {
            Ok(()) => generadas += 1,
            Err(e) => { tracing::error!(error = %e, "no se pudo escribir la miniatura"); omitidas += 1; }
        }
    }
    Ok(Json(json!({"generadas": generadas, "existentes": existentes, "omitidas": omitidas})).into_response())
}

// ---------------------------------------------------------------------------
// Admin: categories
// ---------------------------------------------------------------------------

pub async fn create_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CategoryInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if req.name.trim().is_empty() { return Err(bad("El nombre de la categoria es obligatorio.")); }
    let id = uuid::Uuid::new_v4().to_string();
    let slug = req.slug.as_deref().map(slugify).filter(|s| !s.is_empty()).unwrap_or_else(|| slugify(&req.name));
    let timestamp = now();
    query("INSERT INTO categories (id, slug, name, description, image_url, sort_order, visible, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)")
        .bind(&id).bind(&slug).bind(req.name.trim()).bind(req.description.unwrap_or_default().trim()).bind(req.image_url.unwrap_or_default().trim()).bind(req.sort_order.max(0)).bind(req.visible).bind(&timestamp).bind(&timestamp)
        .execute(&state.db).await.map_err(|e| if is_unique(&e) { conflict(format!("Ya existe una categoria con el identificador \"{}\".", slug)) } else { bad("No se pudo crear la categoria.") })?;
    Ok((StatusCode::CREATED, Json(json!({"id": id, "slug": slug}))).into_response())
}

pub async fn update_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<CategoryInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if req.name.trim().is_empty() { return Err(bad("El nombre de la categoria es obligatorio.")); }
    let slug = req.slug.as_deref().map(slugify).filter(|s| !s.is_empty());
    let image_url = req.image_url.map(|value| value.trim().to_string());
    let result = query("UPDATE categories SET slug=COALESCE(NULLIF($1, ''), slug), name=$2, description=$3, image_url=COALESCE($4::text, image_url), sort_order=$5, visible=$6, updated_at=$7 WHERE id=$8")
        .bind(slug).bind(req.name.trim()).bind(req.description.unwrap_or_default().trim()).bind(image_url.as_deref()).bind(req.sort_order.max(0)).bind(req.visible).bind(now()).bind(id)
        .execute(&state.db).await.map_err(|e| if is_unique(&e) { conflict("El identificador de la categoria ya existe.".into()) } else { bad("No se pudo actualizar la categoria.") })?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

#[allow(clippy::explicit_auto_deref)]
pub async fn delete_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let result = query("DELETE FROM categories WHERE id = $1").bind(id).execute(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

pub async fn set_product_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<ProductCategoryInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let category_id = req.category_id.as_deref().map(str::trim).filter(|s| !s.is_empty());
    if let Some(category_id) = category_id {
        let exists = query("SELECT 1 FROM categories WHERE id = $1").bind(category_id).fetch_optional(&state.db).await.map_err(|_| bad("No se pudo comprobar la categoria."))?.is_some();
        if !exists { return Err(bad("La categoria seleccionada no existe.")); }
    }
    let result = query("UPDATE products SET category_id = $1, updated_at = $2 WHERE id = $3")
        .bind(category_id).bind(now()).bind(id).execute(&state.db).await.map_err(|_| bad("No se pudo asignar la categoria."))?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

// ---------------------------------------------------------------------------
// Admin: orders
// ---------------------------------------------------------------------------

pub async fn admin_orders(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let orders = query("SELECT id,status,customer_name,customer_phone,delivery_address,notes,total_cents,created_at,updated_at FROM orders ORDER BY created_at DESC")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let mut result = Vec::new();
    for r in &orders {
        let id = r.get::<String, _>("id");
        let items = order_items(&state, &id).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        result.push(json!({
            "id": id, "status": r.get::<String, _>("status"),
            "customerName": r.get::<String, _>("customer_name"),
            "customerPhone": r.get::<String, _>("customer_phone"),
            "deliveryAddress": r.get::<String, _>("delivery_address"),
            "notes": r.get::<Option<String>, _>("notes"),
            "total": from_cents(r.get::<i64, _>("total_cents")),
            "createdAt": r.get::<String, _>("created_at"),
            "updatedAt": r.get::<String, _>("updated_at"), "items": items,
        }));
    }
    Ok(Json(result).into_response())
}

pub async fn delete_order(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let result = query("DELETE FROM orders WHERE id = $1").bind(&id).execute(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

pub async fn update_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<StatusInput>,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let allowed = ["Pending", "Confirmed", "Preparing", "Shipped", "Delivered", "Cancelled"];
    if !allowed.iter().any(|x| x.eq_ignore_ascii_case(&req.status)) {
        return Ok(bad("Invalid order status.").into_response());
    }
    let status = allowed.iter().find(|x| x.eq_ignore_ascii_case(&req.status)).unwrap();
    let result = query("UPDATE orders SET status=$1, updated_at=$2 WHERE id=$3")
        .bind(status).bind(now()).bind(id).execute(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

// ---------------------------------------------------------------------------
// Admin: image reprocessing
// ---------------------------------------------------------------------------

pub async fn start_reprocess(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    {
        let mut p = state.reproceso.lock().unwrap();
        if p.en_curso { return Ok(Json(reproceso_json(&p)).into_response()); }
        *p = Reproceso { en_curso: true, ..Default::default() };
    }
    let db = state.db.clone();
    let uploads = state.uploads.clone();
    let progreso = Arc::clone(&state.reproceso);
    tokio::spawn(async move {
        reprocesar_fotos(&db, &uploads, &progreso).await;
        if let Ok(mut p) = progreso.lock() { p.en_curso = false; }
    });
    Ok(Json(reproceso_json(&Reproceso { en_curso: true, ..Default::default() })).into_response())
}

pub async fn reprocess_status(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let p = state.reproceso.lock().unwrap();
    Ok(Json(reproceso_json(&p)).into_response())
}

fn anotar(progreso: &std::sync::Mutex<Reproceso>, procesadas: u64, convertidas: u64, omitidas: u64, antes: u64, despues: u64) {
    if let Ok(mut p) = progreso.lock() {
        p.procesadas += procesadas; p.convertidas += convertidas; p.omitidas += omitidas;
        p.bytes_antes += antes; p.bytes_despues += despues;
    }
}

#[allow(clippy::ptr_arg)]
async fn reprocesar_fotos(db: &sqlx::PgPool, uploads: &PathBuf, progreso: &std::sync::Mutex<Reproceso>) {
    let filas = match query_as::<_, (String, String, String)>(
        "SELECT id, blob_key, content_type FROM product_images WHERE blob_key NOT LIKE '%.webp' ORDER BY id")
        .fetch_all(db).await {
        Ok(f) => f,
        Err(e) => { tracing::error!(error = %e, "reproceso: no se pudieron leer las fotos"); return; }
    };
    for (id, blob_key, content_type) in filas {
        let Ok(antes) = tokio::fs::read(uploads.join(&blob_key)).await else { anotar(progreso, 1, 0, 1, 0, 0); continue };
        let bytes_antes = antes.len() as u64;
        let Some(foto) = reoptimizar(antes, content_type).await else { anotar(progreso, 1, 0, 1, 0, 0); continue };
        let nueva_clave = format!("{}.{}", uuid::Uuid::new_v4(), foto.extension);
        if tokio::fs::write(uploads.join(&nueva_clave), &foto.bytes).await.is_err() { anotar(progreso, 1, 0, 1, 0, 0); continue; }
        let actualizada = query("UPDATE product_images SET blob_key = $1, content_type = $2, size_bytes = $3 WHERE id = $4")
            .bind(&nueva_clave).bind(foto.content_type).bind(foto.bytes.len() as i64).bind(&id).execute(db).await;
        if actualizada.is_err() {
            let _ = tokio::fs::remove_file(uploads.join(&nueva_clave)).await;
            anotar(progreso, 1, 0, 1, 0, 0); continue;
        }
        let _ = tokio::fs::remove_file(uploads.join(&blob_key)).await;
        let _ = tokio::fs::remove_file(uploads.join(clave_miniatura(&blob_key))).await;
        if let Some(mini) = miniatura_de(foto.bytes.clone(), foto.content_type.to_string(), foto.extension.to_string()).await {
            let _ = tokio::fs::write(uploads.join(clave_miniatura(&nueva_clave)), mini.bytes).await;
        }
        anotar(progreso, 1, 1, 0, bytes_antes, foto.bytes.len() as u64);
    }
}
