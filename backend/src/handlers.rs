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

use crate::db::{CATALOGO_WHERE, order_items, product_views, url_publica};
use crate::imagen::{miniatura_de, preparar, preparar_con_miniatura, reoptimizar};
use crate::models::{
    AppState, AltInput, CreateOrder, ErrorBody, ProductInput, ProductQuery, ProductRow,
    ProductSessionInput, ReorderImages, SessionInput, StatusInput, VariantInput,
    bad, conflict, from_cents, is_admin, is_unique, now, reproceso_json, slug_unico, slugify,
    to_cents, validar_imagen, validar_premium, multipart_error, url_imagen, clave_miniatura, Reproceso,
};

// ---------------------------------------------------------------------------
// Public catalog
// ---------------------------------------------------------------------------

pub async fn health(State(state): State<AppState>) -> impl IntoResponse {
    match sqlx::query("SELECT 1").execute(&state.db).await {
        Ok(_) => (StatusCode::OK, Json(json!({"status": "ok", "database": "postgresql"}))),
        Err(_) => (StatusCode::SERVICE_UNAVAILABLE, Json(json!({"status": "unavailable"}))),
    }
}

pub async fn list_products(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<ProductQuery>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    let buscar = query.search.as_deref().map(str::trim).filter(|s| !s.is_empty());
    let talla = query.size.as_deref().map(str::trim).filter(|s| !s.is_empty());
    let color = query.color.as_deref().map(str::trim).filter(|s| !s.is_empty());
    let sesiones: Vec<String> = query.session.as_deref()
        .map(|s| s.split(',').map(str::trim).filter(|x| !x.is_empty()).map(String::from).collect())
        .unwrap_or_default();
    let mut where_sql = CATALOGO_WHERE.to_string();
    let mut next_param = 4usize;
    if !sesiones.is_empty() {
        let lista = crate::db::placeholders(next_param, sesiones.len());
        next_param += sesiones.len();
        where_sql.push_str(&format!(" AND p.session_id IN ({lista})"));
    }
    let filtro_premium = match query.tier.as_deref() {
        Some("premium") => " AND p.is_premium = TRUE",
        Some("normal") => " AND p.is_premium = FALSE",
        _ => "",
    };
    where_sql.push_str(filtro_premium);
    if query.offers.unwrap_or(false) {
        where_sql.push_str(" AND p.original_price_cents IS NOT NULL AND p.original_price_cents > p.base_price_cents");
    }
    let count_sql = format!("SELECT COUNT(*) FROM products p WHERE {where_sql}");
    // Audited: dynamic parts are `$n` placeholder lists and fixed filter fragments; data is bound.
    let mut cuenta = query_scalar::<_, i64>(AssertSqlSafe(count_sql.as_str()))
        .bind(buscar).bind(talla).bind(color);
    for sesion in &sesiones { cuenta = cuenta.bind(sesion); }
    let total: i64 = cuenta.fetch_one(&state.db).await.map_err(|e| { tracing::error!(error = %e, "no se pudo contar el catalogo"); StatusCode::INTERNAL_SERVER_ERROR })?;
    let page = query.page.unwrap_or(1).clamp(1, 10_000);
    let page_size = query.page_size.unwrap_or(20).clamp(1, 60);
    let limit_param = next_param;
    let offset_param = next_param + 1;
    let select_sql = format!(
        "SELECT p.id, p.slug, p.name, p.description, p.base_price_cents, p.original_price_cents, p.published, p.is_premium, p.premium_rank, p.created_at, p.updated_at FROM products p WHERE {where_sql} ORDER BY p.is_premium DESC, COALESCE(p.premium_rank, 999999), p.created_at DESC, p.id LIMIT ${limit_param} OFFSET ${offset_param}");
    let mut consulta = query_as::<_, ProductRow>(AssertSqlSafe(select_sql.as_str()))
        .bind(buscar).bind(talla).bind(color);
    for sesion in &sesiones { consulta = consulta.bind(sesion); }
    let filas = consulta.bind(page_size).bind((page - 1) * page_size)
        .fetch_all(&state.db).await.map_err(|e| { tracing::error!(error = %e, "no se pudo listar el catalogo"); StatusCode::INTERNAL_SERVER_ERROR })?;
    let base = format!("{}://{}", crate::models::env_or("PUBLIC_SCHEME", "http"), headers.get("host").and_then(|v| v.to_str().ok()).unwrap_or("localhost"));
    let items = product_views(&state, filas, &base).await.map_err(|e| { tracing::error!(error = %e, "no se pudieron cargar los productos"); StatusCode::INTERNAL_SERVER_ERROR })?;
    Ok(Json(json!({"items": items, "total": total, "page": page, "pageSize": page_size, "hasMore": page * page_size < total})))
}

pub async fn list_premium(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<serde_json::Value>, StatusCode> {
    let filas = query_as::<_, ProductRow>("SELECT id, slug, name, description, base_price_cents, original_price_cents, published, is_premium, premium_rank, created_at, updated_at FROM products WHERE published = TRUE AND is_premium = TRUE ORDER BY COALESCE(premium_rank, 999999), created_at DESC")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let base = format!("{}://{}", crate::models::env_or("PUBLIC_SCHEME", "http"), headers.get("host").and_then(|v| v.to_str().ok()).unwrap_or("localhost"));
    let items = product_views(&state, filas, &base).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(json!({"items": items})))
}

pub async fn get_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, StatusCode> {
    let product = query_as::<_, ProductRow>("SELECT id, slug, name, description, base_price_cents, original_price_cents, published, is_premium, premium_rank, created_at, updated_at FROM products WHERE id = $1 AND published = TRUE")
        .bind(id).fetch_optional(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let Some(product) = product else { return Ok(StatusCode::NOT_FOUND.into_response()) };
    let base = format!("{}://{}", crate::models::env_or("PUBLIC_SCHEME", "http"), headers.get("host").and_then(|v| v.to_str().ok()).unwrap_or("localhost"));
    Ok(Json(crate::models::product_view(&state, product, &base).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?).into_response())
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
        let row = query_as::<_, (String, String, String, i64, Option<i64>)>("SELECT v.id, v.product_id, p.name, p.base_price_cents, v.price_override_cents FROM product_variants v JOIN products p ON p.id=v.product_id WHERE v.id=$1 AND v.is_active=TRUE AND p.published=TRUE")
            .bind(&item.variant_id).fetch_optional(&mut *tx).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
        let Some((variant_id, product_id, product_name, base, override_price)) = row else { return Err(bad("A selected variant is unavailable.")); };
        let details = query_as::<_, (String, String)>("SELECT size, color FROM product_variants WHERE id=$1")
            .bind(&variant_id).fetch_one(&mut *tx).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
        let price_cents = override_price.unwrap_or(base);
        let line_total_cents = price_cents * item.quantity;
        total_cents += line_total_cents;
        lines.push((product_id, variant_id, product_name, details.0, details.1, price_cents, item.quantity, line_total_cents));
    }
    query("INSERT INTO orders (id,status,customer_name,customer_phone,delivery_address,notes,total_cents,created_at,updated_at) VALUES ($1, 'Pending', $2, $3, $4, $5, $6, $7, $8)")
        .bind(&order_id).bind(req.customer_name.trim()).bind(req.customer_phone.trim()).bind(req.delivery_address.trim()).bind(req.notes.as_deref().map(str::trim)).bind(total_cents).bind(&created).bind(&created)
        .execute(&mut *tx).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    let respuesta_items: Vec<serde_json::Value> = lines.iter().map(|(_, _, nombre, talla, color, precio, cantidad, total_linea)| {
        json!({"name": nombre, "size": talla, "color": color, "unitPrice": from_cents(*precio), "quantity": cantidad, "lineTotal": from_cents(*total_linea)})
    }).collect();
    for (sort_order, (product_id, variant_id, name, size, color, price, quantity, line_total)) in lines.into_iter().enumerate() {
        query("INSERT INTO order_items (id,order_id,product_id,variant_id,product_name_snapshot,size_snapshot,color_snapshot,unit_price_cents,quantity,line_total_cents,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)")
            .bind(uuid::Uuid::new_v4().to_string()).bind(&order_id).bind(product_id).bind(variant_id).bind(name).bind(size).bind(color).bind(price).bind(quantity).bind(line_total).bind(sort_order as i64)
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
    let products = query_as::<_, ProductRow>("SELECT id, slug, name, description, base_price_cents, original_price_cents, published, is_premium, premium_rank, created_at, updated_at FROM products ORDER BY created_at DESC")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let base = format!("{}://{}", crate::models::env_or("PUBLIC_SCHEME", "http"), headers.get("host").and_then(|v| v.to_str().ok()).unwrap_or("localhost"));
    let mut result = Vec::new();
    for p in products {
        result.push(crate::models::product_view(&state, p, &base).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?);
    }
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
    if let Some(p) = &req.premium { validar_premium(p)?; }
    let id = uuid::Uuid::new_v4().to_string();
    let timestamp = now();
    let base_slug = req.slug.as_deref().map(slugify).filter(|s| !s.is_empty()).unwrap_or_else(|| slugify(&req.name));
    let mut tx = state.db.begin().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    let slug = slug_unico(&mut *tx, &base_slug).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    query("INSERT INTO products (id,slug,name,description,base_price_cents,original_price_cents,published,is_premium,premium_rank,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)")
        .bind(&id).bind(&slug).bind(req.name.trim()).bind(req.description.unwrap_or_default().trim()).bind(to_cents(req.base_price)).bind(req.original_price.map(to_cents)).bind(req.published).bind(req.is_premium).bind(req.premium_rank).bind(&timestamp).bind(&timestamp)
        .execute(&mut *tx).await.map_err(|e| if is_unique(&e) { conflict(format!("El identificador \"{}\" ya está en uso. Cambia el identificador; el nombre puede repetirse.", slug)) } else { tracing::error!(error = %e, "no se pudo crear el producto"); let detalle = match &e { sqlx::Error::Database(db) => db.message().to_string(), _ => e.to_string() }; bad(&format!("No se pudo crear el producto: {detalle}")) })?;
    if let Some(p) = &req.premium {
        crate::models::guardar_premium(&mut *tx, &id, p).await.map_err(|e| { tracing::error!(error = %e, "no se pudo guardar la ficha premium"); bad("Could not save the premium sheet") })?;
    }
    tx.commit().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    Ok((StatusCode::CREATED, Json(json!({
        "id": id, "slug": slug, "name": req.name, "basePrice": from_cents(to_cents(req.base_price)),
        "published": req.published, "isPremium": req.is_premium, "premiumRank": req.premium_rank,
        "createdAt": timestamp, "updatedAt": timestamp, "variants": [], "images": [],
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
    if let Some(p) = &req.premium { validar_premium(p)?; }
    let mut tx = state.db.begin().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    let result = query("UPDATE products SET slug=COALESCE(NULLIF($1,''),slug),name=$2,description=$3,base_price_cents=$4,original_price_cents=$5,published=$6,is_premium=$7,premium_rank=$8,updated_at=$9 WHERE id=$10")
        .bind(req.slug.as_deref().map(slugify).unwrap_or_default()).bind(req.name.trim()).bind(req.description.unwrap_or_default().trim()).bind(to_cents(req.base_price)).bind(req.original_price.map(to_cents)).bind(req.published).bind(req.is_premium).bind(req.premium_rank).bind(now()).bind(&id)
        .execute(&mut *tx).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not update product") })?;
    if result.rows_affected() == 0 { return Ok(StatusCode::NOT_FOUND.into_response()) }
    if let Some(p) = &req.premium {
        crate::models::guardar_premium(&mut *tx, &id, p).await.map_err(|e| { tracing::error!(error = %e, "no se pudo guardar la ficha premium"); bad("Could not save the premium sheet") })?;
    }
    tx.commit().await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Database error") })?;
    Ok(StatusCode::NO_CONTENT.into_response())
}

pub async fn delete_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<StatusCode, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED) }
    let result = query("DELETE FROM products WHERE id=$1").bind(id).execute(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT })
}

pub async fn save_variant(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<VariantInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let producto_existe = query("SELECT 1 FROM products WHERE id = $1").bind(&id).fetch_optional(&state.db).await.map_err(|_| bad("Could not create variant"))?.is_some();
    if !producto_existe {
        return Err((StatusCode::NOT_FOUND, Json(ErrorBody { request: "El producto ya no existe o la lista del panel esta desactualizada. Refresca la pagina (F5) e intentalo de nuevo.".into() })));
    }
    if req.size.trim().is_empty() || req.color.trim().is_empty() { return Err(bad("Size and color are required.")); }
    let variant_id = uuid::Uuid::new_v4().to_string();
    let result = query("INSERT INTO product_variants (id,product_id,size,color,sku,price_override_cents,stock_quantity,is_active) VALUES ($1,$2,$3,$4,$5,$6,0,$7)")
        .bind(&variant_id).bind(&id).bind(req.size.trim()).bind(req.color.trim()).bind(req.sku).bind(req.price_override.map(to_cents)).bind(req.is_active)
        .execute(&state.db).await.map_err(|e| if is_unique(&e) { conflict(format!("La talla {} / {} ya existe en este producto.", req.size.trim(), req.color.trim())) } else { tracing::error!(error = %e, "no se pudo crear la variante"); bad("Could not create variant") })?;
    if result.rows_affected() == 0 { return Ok(StatusCode::NOT_FOUND.into_response()) }
    Ok((StatusCode::CREATED, Json(json!({"id": variant_id, "productId": id}))).into_response())
}

pub async fn update_variant(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((id, variant_id)): Path<(String, String)>,
    Json(req): Json<VariantInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let result = query("UPDATE product_variants SET size=$1,color=$2,sku=$3,price_override_cents=$4,stock_quantity=0,is_active=$5 WHERE id=$6 AND product_id=$7")
        .bind(req.size.trim()).bind(req.color.trim()).bind(req.sku).bind(req.price_override.map(to_cents)).bind(req.is_active).bind(variant_id).bind(id)
        .execute(&state.db).await.map_err(|e| { tracing::error!(error = %e, "operacion fallida"); bad("Could not update variant") })?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

pub async fn delete_variant(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((id, variant_id)): Path<(String, String)>,
) -> Result<StatusCode, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED) }
    let result = query("DELETE FROM product_variants WHERE id=$1 AND product_id=$2").bind(variant_id).bind(id).execute(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT })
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
    let mut bytes = Vec::new();
    let mut alt = String::new();
    let mut variant_id: Option<String> = None;
    while let Some(field) = multipart.next_field().await.map_err(|e| multipart_error(&e))? {
        if field.name() == Some("file") || field.name() == Some("image") {
            bytes = field.bytes().await.map_err(|e| multipart_error(&e))?.to_vec();
        } else if field.name() == Some("altText") {
            alt = field.text().await.unwrap_or_default().trim().to_string();
        } else if field.name() == Some("variantId") {
            let value = field.text().await.unwrap_or_default().trim().to_string();
            if !value.is_empty() { variant_id = Some(value); }
        }
    }
    let content_type = validar_imagen(&bytes)?;
    if let Some(selected_variant) = &variant_id {
        let belongs = query("SELECT 1 FROM product_variants WHERE id = $1 AND product_id = $2")
            .bind(selected_variant).bind(&id).fetch_optional(&state.db).await.map_err(|_| bad("No se pudo comprobar la variante."))?.is_some();
        if !belongs { return Err(bad("La variante seleccionada no pertenece a este producto.")); }
    }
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
    query("INSERT INTO product_images (id,product_id,blob_key,content_type,size_bytes,sort_order,alt_text,variant_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)")
        .bind(&image_id).bind(&id).bind(&key).bind(content_type).bind(size_bytes).bind(siguiente).bind(alt).bind(&variant_id)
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
// Admin: sessions
// ---------------------------------------------------------------------------

pub async fn create_session(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<SessionInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if req.name.trim().is_empty() { return Err(bad("El nombre de la sesion es obligatorio.")); }
    let id = uuid::Uuid::new_v4().to_string();
    let slug = req.slug.as_deref().map(slugify).filter(|s| !s.is_empty()).unwrap_or_else(|| slugify(&req.name));
    let timestamp = now();
    query("INSERT INTO catalog_sessions (id, slug, name, description, sort_order, visible, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)")
        .bind(&id).bind(&slug).bind(req.name.trim()).bind(req.description.unwrap_or_default().trim()).bind(req.sort_order.max(0)).bind(req.visible).bind(&timestamp).bind(&timestamp)
        .execute(&state.db).await.map_err(|e| if is_unique(&e) { conflict(format!("Ya existe una sesion con el identificador \"{}\".", slug)) } else { bad("No se pudo crear la sesion.") })?;
    Ok((StatusCode::CREATED, Json(json!({"id": id, "slug": slug}))).into_response())
}

pub async fn update_session(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<SessionInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if req.name.trim().is_empty() { return Err(bad("El nombre de la sesion es obligatorio.")); }
    let slug = req.slug.as_deref().map(slugify).filter(|s| !s.is_empty());
    let result = query("UPDATE catalog_sessions SET slug=COALESCE(NULLIF($1, ''), slug), name=$2, description=$3, sort_order=$4, visible=$5, updated_at=$6 WHERE id=$7")
        .bind(slug).bind(req.name.trim()).bind(req.description.unwrap_or_default().trim()).bind(req.sort_order.max(0)).bind(req.visible).bind(now()).bind(id)
        .execute(&state.db).await.map_err(|e| if is_unique(&e) { conflict("El identificador de la sesion ya existe.".into()) } else { bad("No se pudo actualizar la sesion.") })?;
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

#[allow(clippy::explicit_auto_deref)]
pub async fn delete_session(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, StatusCode> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let fondo = query("SELECT background_image FROM catalog_sessions WHERE id = $1").bind(&id)
        .fetch_optional(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .and_then(|row| row.get::<Option<String>, _>("background_image"));
    let mut tx = state.db.begin().await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    query("UPDATE products SET session_id = NULL WHERE session_id = $1").bind(&id).execute(&mut *tx).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let result = query("DELETE FROM catalog_sessions WHERE id = $1").bind(id).execute(&mut *tx).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    tx.commit().await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    if let Some(key) = fondo { let _ = tokio::fs::remove_file(state.uploads.join(key)).await; }
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

pub async fn subir_fondo_sesion(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    mut multipart: axum::extract::Multipart,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let mut bytes = Vec::new();
    while let Some(field) = multipart.next_field().await.map_err(|e| multipart_error(&e))? {
        if field.name() == Some("file") || field.name() == Some("image") {
            bytes = field.bytes().await.map_err(|e| multipart_error(&e))?.to_vec();
        }
    }
    let content_type = validar_imagen(&bytes)?;
    let fila_fondo = query("SELECT background_image FROM catalog_sessions WHERE id = $1").bind(&id)
        .fetch_optional(&state.db).await.map_err(|_| bad("No se pudo leer la sesion."))?;
    let Some(row_fondo) = fila_fondo else {
        return Err((StatusCode::NOT_FOUND, Json(ErrorBody { request: "La sesion no existe o la lista del panel esta desactualizada. Refresca la pagina (F5) e intentalo de nuevo.".into() })));
    };
    let vieja = row_fondo.get::<Option<String>, _>("background_image");
    let foto = preparar(bytes, content_type).await;
    let (bytes, extension) = (foto.bytes, foto.extension);
    let key = format!("{}.{extension}", uuid::Uuid::new_v4());
    tokio::fs::create_dir_all(&state.uploads).await.map_err(|_| bad("Could not store image"))?;
    tokio::fs::write(state.uploads.join(&key), bytes).await.map_err(|_| bad("Could not store image"))?;
    let result = query("UPDATE catalog_sessions SET background_image = $1, updated_at = $2 WHERE id = $3")
        .bind(&key).bind(now()).bind(&id).execute(&state.db).await
        .map_err(|e| { tracing::error!(error = %e, "no se pudo guardar el fondo de la sesion"); bad("Could not save background") })?;
    if result.rows_affected() == 0 {
        let _ = tokio::fs::remove_file(state.uploads.join(&key)).await;
        return Ok(StatusCode::NOT_FOUND.into_response());
    }
    if let Some(clave_vieja) = vieja { let _ = tokio::fs::remove_file(state.uploads.join(clave_vieja)).await; }
    let base = url_publica(&headers);
    Ok((StatusCode::CREATED, Json(json!({ "backgroundImage": url_imagen(&base, &key) }))).into_response())
}

pub async fn borrar_fondo_sesion(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    let fila_fondo = query("SELECT background_image FROM catalog_sessions WHERE id = $1").bind(&id)
        .fetch_optional(&state.db).await.map_err(|_| bad("No se pudo leer la sesion."))?;
    let Some(row_fondo) = fila_fondo else { return Ok(StatusCode::NOT_FOUND.into_response()) };
    let vieja = row_fondo.get::<Option<String>, _>("background_image");
    let result = query("UPDATE catalog_sessions SET background_image = NULL, updated_at = $1 WHERE id = $2")
        .bind(now()).bind(&id).execute(&state.db).await.map_err(|_| bad("Could not clear background"))?;
    if let Some(clave) = vieja { let _ = tokio::fs::remove_file(state.uploads.join(clave)).await; }
    Ok(if result.rows_affected() == 0 { StatusCode::NOT_FOUND } else { StatusCode::NO_CONTENT }.into_response())
}

pub async fn set_product_session(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<ProductSessionInput>,
) -> Result<impl IntoResponse, (StatusCode, Json<ErrorBody>)> {
    if !is_admin(&state, &headers) { return Ok(StatusCode::UNAUTHORIZED.into_response()) }
    if let Some(session_id) = &req.session_id {
        let exists = query("SELECT 1 FROM catalog_sessions WHERE id = $1").bind(session_id).fetch_optional(&state.db).await.map_err(|_| bad("No se pudo comprobar la sesion."))?.is_some();
        if !exists { return Err(bad("La sesion seleccionada no existe.")); }
    }
    let result = query("UPDATE products SET session_id = $1, updated_at = $2 WHERE id = $3")
        .bind(req.session_id).bind(now()).bind(id).execute(&state.db).await.map_err(|_| bad("No se pudo asignar la sesion."))?;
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
