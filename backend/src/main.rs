mod auth;
mod db;
mod handlers;
mod imagen;
mod models;

use axum::{
    extract::DefaultBodyLimit,
    http::{header, HeaderValue},
    routing::{delete, get, patch, post, put},
    Router,
};
use std::{net::SocketAddr, path::PathBuf, sync::Arc};
use tower::ServiceBuilder;
use tower_http::{compression::CompressionLayer, cors::{Any, CorsLayer}, services::ServeDir, set_header::SetResponseHeaderLayer, trace::TraceLayer};

use crate::auth::{login, logout};
use crate::db::{admin_sessions, ensure_db_writable, init_db, list_sessions};
use crate::handlers::{
    admin_orders, admin_products, borrar_fondo_sesion, create_order, create_product,
    create_session, delete_image, delete_order, delete_product, delete_session, delete_variant,
    generate_thumbs, get_product, health, list_premium, list_products, reorder_images,
    reprocess_status, save_variant, set_product_session, start_reprocess, subir_fondo_sesion,
    update_image, update_product, update_session, update_status, update_variant, upload_image,
};
use crate::models::{AppState, env_or};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt().with_env_filter(env_or("RUST_LOG", "info")).init();

    let database_url = env_or("DATABASE_URL", "sqlite://.local-dev/data/jenny.db?mode=rwc");
    if let Some(path) = database_url.strip_prefix("sqlite://").and_then(|p| p.split('?').next()) {
        if path != "jenny.db" {
            if let Some(parent) = std::path::Path::new(path).parent() {
                tokio::fs::create_dir_all(parent).await?;
            }
        }
    }
    ensure_db_writable(&database_url);

    let opciones_db = database_url.parse::<sqlx::sqlite::SqliteConnectOptions>()?
        .create_if_missing(true)
        .busy_timeout(std::time::Duration::from_secs(15));
    let db = sqlx::sqlite::SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(opciones_db)
        .await?;
    init_db(&db).await?;

    let uploads = PathBuf::from(env_or("UPLOADS_DIR", "uploads"));
    tokio::fs::create_dir_all(&uploads).await?;

    let state = AppState {
        db,
        uploads: uploads.clone(),
        admin_hash: std::env::var("ADMIN_PASSWORD_HASH").expect("ADMIN_PASSWORD_HASH is required"),
        signing_key: std::env::var("AUTH_SIGNING_KEY").expect("AUTH_SIGNING_KEY is required"),
        throttle: crate::models::LoginThrottle::new(),
        reproceso: Arc::new(std::sync::Mutex::new(crate::models::Reproceso::default())),
    };

    let frontend_dir = std::env::var("FRONTEND_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|_| {
            std::env::current_exe()
                .ok()
                .and_then(|exe| exe.parent().map(|dir| dir.join("Frontend/dist")))
                .unwrap_or_else(|| PathBuf::from("Frontend/dist"))
        });

    let cors = if allowed_origins().is_empty() {
        CorsLayer::new()
    } else {
        CorsLayer::new().allow_origin(allowed_origins()).allow_methods(Any).allow_headers(Any)
    };

    let app = Router::new()
        .route("/api/health", get(health))
        .route("/api/auth/login", post(login))
        .route("/api/auth/logout", post(logout))
        .route("/api/products", get(list_products).layer(SetResponseHeaderLayer::overriding(header::CACHE_CONTROL, HeaderValue::from_static("public, max-age=60"))))
        .route("/api/sessions", get(list_sessions).layer(SetResponseHeaderLayer::overriding(header::CACHE_CONTROL, HeaderValue::from_static("public, max-age=60"))))
        .route("/api/premium", get(list_premium).layer(SetResponseHeaderLayer::overriding(header::CACHE_CONTROL, HeaderValue::from_static("public, max-age=60"))))
        .route("/api/products/{id}", get(get_product).layer(SetResponseHeaderLayer::overriding(header::CACHE_CONTROL, HeaderValue::from_static("public, max-age=60"))))
        .route("/api/orders", post(create_order))
        .route("/api/admin/products", get(admin_products).post(create_product))
        .route("/api/admin/products/{id}", put(update_product).delete(delete_product))
        .route("/api/admin/products/{id}/session", patch(set_product_session))
        .route("/api/admin/products/{id}/variants", post(save_variant))
        .route("/api/admin/products/{id}/variants/{variant_id}", put(update_variant).delete(delete_variant))
        .route("/api/admin/products/{id}/images", post(upload_image).patch(reorder_images))
        .route("/api/admin/products/{id}/images/{image_id}", delete(delete_image).patch(update_image))
        .route("/api/admin/images/generate-thumbs", post(generate_thumbs))
        .route("/api/admin/images/reprocess", get(reprocess_status).post(start_reprocess))
        .route("/api/admin/sessions", get(admin_sessions).post(create_session))
        .route("/api/admin/sessions/{id}", put(update_session).delete(delete_session))
        .route("/api/admin/sessions/{id}/background", post(subir_fondo_sesion).delete(borrar_fondo_sesion))
        .route("/api/admin/orders", get(admin_orders))
        .route("/api/admin/orders/{id}", delete(delete_order))
        .route("/api/admin/orders/{id}/status", patch(update_status))
        .nest_service("/uploads", ServiceBuilder::new()
            .layer(SetResponseHeaderLayer::overriding(header::CACHE_CONTROL, HeaderValue::from_static("public, max-age=31536000, immutable")))
            .service(ServeDir::new(&uploads)))
        .nest_service("/assets", ServiceBuilder::new()
            .layer(SetResponseHeaderLayer::overriding(header::CACHE_CONTROL, HeaderValue::from_static("public, max-age=31536000, immutable")))
            .service(ServeDir::new(frontend_dir.join("assets"))))
        .fallback_service(ServiceBuilder::new()
            .layer(SetResponseHeaderLayer::overriding(header::CACHE_CONTROL, HeaderValue::from_static("no-cache")))
            .service(ServeDir::new(&frontend_dir)))
        .layer(DefaultBodyLimit::max(6 * 1024 * 1024))
        .layer(cors)
        .layer(CompressionLayer::new())
        .layer(security_header(header::X_CONTENT_TYPE_OPTIONS, "nosniff"))
        .layer(security_header(header::X_FRAME_OPTIONS, "SAMEORIGIN"))
        .layer(security_header(header::REFERRER_POLICY, "strict-origin-when-cross-origin"))
        .layer(security_header(header::STRICT_TRANSPORT_SECURITY, "max-age=31536000; includeSubDomains"))
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let port = env_or("PORT", "8080").parse::<u16>()?;
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!(%addr, "Jenny Rust API listening");
    axum::serve(tokio::net::TcpListener::bind(addr).await?, app.into_make_service_with_connect_info::<SocketAddr>()).await?;
    Ok(())
}

fn allowed_origins() -> Vec<HeaderValue> {
    match std::env::var("ALLOWED_ORIGINS") {
        Ok(value) if !value.trim().is_empty() => value.split(',').filter_map(|o| HeaderValue::from_str(o.trim()).ok()).collect(),
        _ => Vec::new(),
    }
}

fn security_header(name: header::HeaderName, value: &'static str) -> SetResponseHeaderLayer<HeaderValue> {
    SetResponseHeaderLayer::if_not_present(name, HeaderValue::from_static(value))
}
