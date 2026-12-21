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
    // El limite corta la fuerza bruta pero NO bloquea a quien acierta: primero se valida
    // la contrasena y, si es correcta, se limpia el contador.
    if valid_password(&req.password, &state.admin_hash) {
        state.throttle.clear(&key);
        return (StatusCode::OK, Json(serde_json::json!({"token": token(&state), "expiresInHours": 8})));
    }
    if state.throttle.blocked(&key) {
        return (StatusCode::TOO_MANY_REQUESTS, Json(serde_json::json!({"error": format!("Demasiados intentos fallidos desde esta IP. Prueba en {} minutos.", crate::models::WINDOW_SECONDS / 60)})));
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
