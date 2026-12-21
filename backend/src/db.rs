use axum::{http::HeaderMap, http::StatusCode};
use sqlx::{query, query_as, AssertSqlSafe, Row, SqlitePool};
use std::collections::HashMap;
use std::path::Path;

use crate::models::{AppState, ImageRow, PremiumRow, ProductRow, SessionRow, VariantRow, from_cents, url_imagen};

/// Marcadores `?` para un `IN (...)` con el numero de elementos pedido.
pub fn placeholders(n: usize) -> String {
    std::iter::repeat_n("?", n).collect::<Vec<_>>().join(", ")
}

/// Esquema publico + host de la peticion.
pub fn url_publica(headers: &HeaderMap) -> String {
    format!("{}://{}", crate::models::env_or("PUBLIC_SCHEME", "http"), headers.get("host").and_then(|v| v.to_str().ok()).unwrap_or("localhost"))
}

/// Convierte varios productos en ProductView en una sola pasada (4 consultas totales).
pub async fn product_views(
    state: &AppState,
    products: Vec<ProductRow>,
    base: &str,
) -> Result<Vec<crate::models::ProductView>, sqlx::Error> {
    if products.is_empty() { return Ok(Vec::new()) }
    let ids: Vec<String> = products.iter().map(|p| p.id.clone()).collect();
    let lista = placeholders(ids.len());

    let sql_variantes = format!("SELECT id, product_id, size, color, sku, price_override_cents, stock_quantity, is_active FROM product_variants WHERE product_id IN ({lista}) ORDER BY product_id, size, color");
    // Audited: the only dynamic part is the `?` placeholder list; all data is bound.
    let mut consulta_variantes = query_as::<_, VariantRow>(AssertSqlSafe(sql_variantes.as_str()));
    for id in &ids { consulta_variantes = consulta_variantes.bind(id); }
    let mut variantes: HashMap<String, Vec<crate::models::VariantView>> = HashMap::new();
    for fila in consulta_variantes.fetch_all(&state.db).await? {
        let precio_base = products.iter().find(|p| p.id == fila.product_id).map(|p| p.base_price_cents).unwrap_or(0);
        variantes.entry(fila.product_id.clone()).or_default().push(crate::models::VariantView {
            id: fila.id, size: fila.size, color: fila.color, sku: fila.sku,
            price: from_cents(fila.price_override_cents.unwrap_or(precio_base)),
            price_override: fila.price_override_cents.map(from_cents),
            stock_quantity: fila.stock_quantity, is_active: fila.is_active });
    }

    let sql_imagenes = format!("SELECT id, product_id, blob_key, content_type, size_bytes, sort_order, alt_text, variant_id FROM product_images WHERE product_id IN ({lista}) ORDER BY product_id, sort_order");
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
            sort_order: fila.sort_order, alt_text: fila.alt_text, variant_id: fila.variant_id });
    }

    let sql_sesiones = format!("SELECT id, session_id FROM products WHERE id IN ({lista})");
    let mut consulta_sesiones = query_as::<_, (String, Option<String>)>(AssertSqlSafe(sql_sesiones.as_str()));
    for id in &ids { consulta_sesiones = consulta_sesiones.bind(id); }
    let sesiones: HashMap<String, Option<String>> = consulta_sesiones.fetch_all(&state.db).await?.into_iter().collect();

    let sql_premium = format!("SELECT product_id, tagline, composition, fabric_weight_gsm, origin, care, tests, story, limited_units FROM product_premium WHERE product_id IN ({lista})");
    let mut consulta_premium = query_as::<_, PremiumRow>(AssertSqlSafe(sql_premium.as_str()));
    for id in &ids { consulta_premium = consulta_premium.bind(id); }
    let mut fichas: HashMap<String, crate::models::PremiumView> = HashMap::new();
    for fila in consulta_premium.fetch_all(&state.db).await? {
        let product_id = fila.product_id.clone();
        fichas.insert(product_id, fila.into_view());
    }

    Ok(products.into_iter().map(|product| {
        let id = product.id.clone();
        crate::models::ProductView {
            id: id.clone(), slug: product.slug, name: product.name, description: product.description,
            base_price: from_cents(product.base_price_cents),
            original_price: product.original_price_cents.map(from_cents),
            published: product.published,
            is_premium: product.is_premium, premium_rank: product.premium_rank,
            session_id: sesiones.get(&id).cloned().flatten(),
            premium: fichas.remove(&id),
            created_at: product.created_at, updated_at: product.updated_at,
            variants: variantes.remove(&id).unwrap_or_default(),
            images: imagenes.remove(&id).unwrap_or_default() }
    }).collect())
}

/// Aplica las migraciones pendientes de `migrations/`.
pub async fn init_db(pool: &SqlitePool) -> Result<(), sqlx::migrate::MigrateError> {
    sqlx::migrate!("./migrations").run(pool).await
}

/// Restaura el permiso de escritura si la base llego como solo-lectura.
pub fn ensure_db_writable(database_url: &str) {
    let Some(path) = database_url.strip_prefix("sqlite://").and_then(|resto| resto.split('?').next()) else { return };
    if path.is_empty() { return }
    let db_path = Path::new(path);
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let parent = db_path.parent().filter(|p| !p.as_os_str().is_empty()).unwrap_or_else(|| Path::new("."));
        for (target, extra) in [(parent, 0o700), (db_path, 0o600)] {
            let Ok(meta) = std::fs::metadata(target) else { continue };
            let mut perms = meta.permissions();
            let mode = perms.mode();
            if mode & 0o200 != 0 { continue }
            perms.set_mode(mode | extra);
            match std::fs::set_permissions(target, perms) {
                Ok(()) => tracing::info!(path = %target.display(), "permiso de escritura restaurado"),
                Err(error) => tracing::warn!(%error, path = %target.display(), "no se pudo dar permiso de escritura"),
            }
        }
    }
}

/// Items de un pedido para la respuesta del administrador.
pub async fn order_items(state: &AppState, order_id: &str) -> Result<Vec<serde_json::Value>, sqlx::Error> {
    let rows = query("SELECT product_name_snapshot, size_snapshot, color_snapshot, unit_price_cents, quantity, line_total_cents FROM order_items WHERE order_id = ? ORDER BY rowid")
        .bind(order_id).fetch_all(&state.db).await?;
    Ok(rows.iter().map(|r| serde_json::json!({
        "name": r.get::<String, _>("product_name_snapshot"),
        "size": r.get::<String, _>("size_snapshot"),
        "color": r.get::<String, _>("color_snapshot"),
        "unitPrice": from_cents(r.get::<i64, _>("unit_price_cents")),
        "quantity": r.get::<i64, _>("quantity"),
        "lineTotal": from_cents(r.get::<i64, _>("line_total_cents")),
    })).collect())
}

/// Filtro del catalogo: publicados, busqueda, talla, color.
pub const CATALOGO_WHERE: &str = "p.published = 1 \
    AND (? IS NULL OR lower(p.name) LIKE '%' || lower(?) || '%' OR lower(p.description) LIKE '%' || lower(?) || '%') \
    AND (? IS NULL OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1 AND v.size = ?)) \
    AND (? IS NULL OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1 AND v.color = ?))";

/// Sesiones publicas (visible = 1) con conteo de productos.
pub async fn list_sessions(
    axum::extract::State(state): axum::extract::State<AppState>,
    headers: HeaderMap,
) -> Result<axum::Json<Vec<SessionRow>>, StatusCode> {
    let base = url_publica(&headers);
    let rows = query_as::<_, SessionRow>("SELECT s.id, s.slug, s.name, s.description, s.sort_order, s.visible, s.background_image, COUNT(p.id) AS product_count, s.created_at, s.updated_at FROM catalog_sessions s LEFT JOIN products p ON p.session_id = s.id WHERE s.visible = 1 GROUP BY s.id ORDER BY s.sort_order, s.name")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(axum::Json(rows.into_iter().map(|fila| fila.con_url_de_fondo(&base)).collect()))
}

/// Todas las sesiones (para el panel, sin filtro de visible).
pub async fn admin_sessions(
    axum::extract::State(state): axum::extract::State<AppState>,
    headers: HeaderMap,
) -> Result<axum::Json<Vec<SessionRow>>, StatusCode> {
    let base = url_publica(&headers);
    let rows = query_as::<_, SessionRow>("SELECT s.id, s.slug, s.name, s.description, s.sort_order, s.visible, s.background_image, COUNT(p.id) AS product_count, s.created_at, s.updated_at FROM catalog_sessions s LEFT JOIN products p ON p.session_id = s.id GROUP BY s.id ORDER BY s.sort_order, s.name")
        .fetch_all(&state.db).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(axum::Json(rows.into_iter().map(|fila| fila.con_url_de_fondo(&base)).collect()))
}
