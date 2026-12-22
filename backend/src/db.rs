use axum::http::{HeaderMap, StatusCode};
use sqlx::{query, query_as, AssertSqlSafe, PgPool, Row};
use std::collections::HashMap;

use crate::models::{AppState, CategoryRow, ImageRow, ProductRow, from_cents, url_imagen};

/// Marcadores `$1, $2...` para un `IN (...)` con el numero de elementos pedido.
pub fn placeholders(start: usize, n: usize) -> String {
    (0..n).map(|i| format!("${}", start + i)).collect::<Vec<_>>().join(", ")
}

/// Convierte varios productos en ProductView en una sola pasada (2 consultas totales).
pub async fn product_views(
    state: &AppState,
    products: Vec<ProductRow>,
    base: &str,
) -> Result<Vec<crate::models::ProductView>, sqlx::Error> {
    if products.is_empty() { return Ok(Vec::new()) }
    let ids: Vec<String> = products.iter().map(|p| p.id.clone()).collect();
    let lista = placeholders(1, ids.len());

    let sql_imagenes = format!("SELECT id, product_id, blob_key, content_type, size_bytes, sort_order, alt_text FROM product_images WHERE product_id IN ({lista}) ORDER BY product_id, sort_order");
    let mut consulta_imagenes = query_as::<_, ImageRow>(AssertSqlSafe(sql_imagenes.as_str()));
    for id in &ids { consulta_imagenes = consulta_imagenes.bind(id); }
    let mut imagenes: HashMap<String, Vec<crate::models::ImageView>> = HashMap::new();
    for fila in consulta_imagenes.fetch_all(&state.db).await? {
        let clave_thumb = crate::models::clave_miniatura(&fila.blob_key);
        let thumb_url = match tokio::fs::try_exists(state.uploads.join(&clave_thumb)).await {
            Ok(true) => Some(url_imagen(base, &clave_thumb)),
            _ => None,
        };
        imagenes.entry(fila.product_id.clone()).or_default().push(crate::models::ImageView {
            id: fila.id, url: url_imagen(base, &fila.blob_key), thumb_url,
            content_type: fila.content_type, size_bytes: fila.size_bytes,
            sort_order: fila.sort_order, alt_text: fila.alt_text });
    }

    Ok(products.into_iter().map(|product| {
        let id = product.id.clone();
        crate::models::ProductView {
            id: id.clone(), slug: product.slug, name: product.name, description: product.description,
            base_price: from_cents(product.base_price_cents),
            original_price: product.original_price_cents.map(from_cents),
            published: product.published,
            category_id: product.category_id,
            created_at: product.created_at, updated_at: product.updated_at,
            images: imagenes.remove(&id).unwrap_or_default() }
    }).collect())
}

/// Aplica las migraciones pendientes de `migrations/`.
pub async fn init_db(pool: &PgPool) -> Result<(), sqlx::migrate::MigrateError> {
    sqlx::migrate!("./migrations").run(pool).await
}

/// Items de un pedido para la respuesta del administrador.
pub async fn order_items(state: &AppState, order_id: &str) -> Result<Vec<serde_json::Value>, sqlx::Error> {
    let rows = query("SELECT product_name_snapshot, unit_price_cents, quantity, line_total_cents FROM order_items WHERE order_id = $1 ORDER BY sort_order, id")
        .bind(order_id).fetch_all(&state.db).await?;
    Ok(rows.iter().map(|r| serde_json::json!({
        "name": r.get::<String, _>("product_name_snapshot"),
        "unitPrice": from_cents(r.get::<i64, _>("unit_price_cents")),
        "quantity": r.get::<i64, _>("quantity"),
        "lineTotal": from_cents(r.get::<i64, _>("line_total_cents")),
    })).collect())
}

/// Filtro del catalogo: publicados, busqueda y categoria visible por slug.
///
/// La busqueda normaliza tildes y dieresis con `translate` para que "platano"
/// encuentre "Plátanos" y "azucares" encuentre "azúcares".
pub const CATALOGO_WHERE: &str = "p.published = TRUE \
    AND ($1::text IS NULL \
        OR translate(lower(p.name), 'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ', 'aaaaaeeeeiiiiooooouuuuncaaaaaeeeeiiiiooooouuuunc') LIKE '%' || translate(lower($1::text), 'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ', 'aaaaaeeeeiiiiooooouuuuncaaaaaeeeeiiiiooooouuuunc') || '%' \
        OR translate(lower(p.description), 'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ', 'aaaaaeeeeiiiiooooouuuuncaaaaaeeeeiiiiooooouuuunc') LIKE '%' || translate(lower($1::text), 'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ', 'aaaaaeeeeiiiiooooouuuuncaaaaaeeeeiiiiooooouuuunc') || '%') \
    AND ($2::text IS NULL OR EXISTS (SELECT 1 FROM categories c WHERE c.id = p.category_id AND c.slug = $2::text AND c.visible = TRUE))";

/// Categorias publicas (visible = TRUE) con conteo de productos publicados.
pub async fn list_categories(
    axum::extract::State(state): axum::extract::State<AppState>,
) -> Result<axum::Json<Vec<CategoryRow>>, StatusCode> {
    let rows = query_as::<_, CategoryRow>("SELECT c.id, c.slug, c.name, c.description, c.image_url, c.sort_order, c.visible, COUNT(p.id) FILTER (WHERE p.published = TRUE) AS product_count, c.created_at, c.updated_at FROM categories c LEFT JOIN products p ON p.category_id = c.id WHERE c.visible = TRUE GROUP BY c.id ORDER BY c.sort_order, c.name")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(axum::Json(rows))
}

/// Las 3 categorias publicas con los productos publicados mas recientes.
pub async fn list_featured_categories(
    axum::extract::State(state): axum::extract::State<AppState>,
) -> Result<axum::Json<Vec<CategoryRow>>, StatusCode> {
    let rows = query_as::<_, CategoryRow>("SELECT c.id, c.slug, c.name, c.description, c.image_url, c.sort_order, c.visible, COUNT(p.id) AS product_count, c.created_at, c.updated_at FROM categories c JOIN products p ON p.category_id = c.id AND p.published = TRUE WHERE c.visible = TRUE GROUP BY c.id ORDER BY MAX(p.created_at) DESC, c.sort_order, c.name LIMIT 3")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(axum::Json(rows))
}

/// Todas las categorias (para el panel, sin filtro de visible).
pub async fn admin_categories(
    axum::extract::State(state): axum::extract::State<AppState>,
    headers: HeaderMap,
) -> Result<axum::Json<Vec<CategoryRow>>, StatusCode> {
    if !crate::models::is_admin(&state, &headers) { return Err(StatusCode::UNAUTHORIZED); }
    let rows = query_as::<_, CategoryRow>("SELECT c.id, c.slug, c.name, c.description, c.image_url, c.sort_order, c.visible, COUNT(p.id) AS product_count, c.created_at, c.updated_at FROM categories c LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.sort_order, c.name")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(axum::Json(rows))
}
