use axum::{
    extract::{ConnectInfo, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use std::net::SocketAddr;

use crate::models::{AppState, LoginRequest, token, valid_password};

/// POST /api/auth/login — valida la contrasena pbkdf2 y devuelve un token HMAC (8h).
pub async fn login(
    State(state): State<AppState>,
    ConnectInfo(client): ConnectInfo<SocketAddr>,
    Json(req): Json<LoginRequest>,
) -> impl IntoResponse {
    let key = client.ip().to_string();
    // El bloqueo se comprueba ANTES de validar la contrasena: si no, un atacante
    // podria seguir probando contrasenas indefinidamente y entrar al acertar.
    if state.throttle.blocked(&key) {
        return (StatusCode::TOO_MANY_REQUESTS, Json(serde_json::json!({"error": format!("Demasiados intentos fallidos desde esta IP. Prueba en {} minutos.", crate::models::WINDOW_SECONDS / 60)})));
    }
    // PBKDF2 con 600k iteraciones es CPU intensivo: se ejecuta fuera del runtime async.
    let hash = state.admin_hash.clone();
    let valido = tokio::task::spawn_blocking(move || valid_password(&req.password, &hash))
        .await
        .unwrap_or(false);
    if valido {
        state.throttle.clear(&key);
        return (StatusCode::OK, Json(serde_json::json!({"token": token(&state), "expiresInHours": 8})));
    }
    state.throttle.register_failure(&key);
    (StatusCode::UNAUTHORIZED, Json(serde_json::json!({"error": "Invalid credentials"})))
}

/// POST /api/auth/logout — sin estado en el servidor; el cliente descarta el token.
pub async fn logout() -> StatusCode {
    StatusCode::NO_CONTENT
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valid_password_rejects_wrong_format() {
        assert!(!valid_password("x", "not-pbkdf2"));
        assert!(!valid_password("x", "pbkdf2$1000$salt"));
    }
}
