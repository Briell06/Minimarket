use axum::http::HeaderMap;
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use chrono::Utc;
use hmac::{Hmac, KeyInit, Mac};
use pbkdf2::pbkdf2_hmac;
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use sqlx::{FromRow, PgConnection};
use std::{
    collections::HashMap,
    env,
    path::PathBuf,
    sync::{Arc, Mutex},
};
use subtle::ConstantTimeEq;

type HmacSha256 = Hmac<Sha256>;

pub const MAX_UPLOAD: usize = 5 * 1024 * 1024;
pub const MAX_FAILED: u32 = 10;
pub const WINDOW_SECONDS: i64 = 15 * 60;

/// Progreso del reproceso de fotos antiguas a WebP.
#[derive(Default)]
pub struct Reproceso {
    pub en_curso: bool,
    pub procesadas: u64,
    pub convertidas: u64,
    pub omitidas: u64,
    pub bytes_antes: u64,
    pub bytes_despues: u64,
}

/// Frena la fuerza bruta contra `/api/auth/login`.
#[derive(Clone)]
pub struct LoginThrottle {
    pub failed: Arc<Mutex<HashMap<String, (u32, i64)>>>,
}

impl LoginThrottle {
    pub fn new() -> Self {
        Self {
            failed: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    pub fn blocked(&self, key: &str) -> bool {
        let Ok(mut map) = self.failed.lock() else {
            return false;
        };
        let now = Utc::now().timestamp();
        let entry = map.entry(key.to_string()).or_insert((0, now));
        if now - entry.1 > WINDOW_SECONDS {
            *entry = (0, now);
        }
        entry.0 >= MAX_FAILED
    }

    pub fn register_failure(&self, key: &str) {
        let Ok(mut map) = self.failed.lock() else {
            return;
        };
        let now = Utc::now().timestamp();
        let entry = map.entry(key.to_string()).or_insert((0, now));
        if now - entry.1 > WINDOW_SECONDS {
            *entry = (0, now);
        }
        entry.0 += 1;
    }

    pub fn clear(&self, key: &str) {
        let Ok(mut map) = self.failed.lock() else {
            return;
        };
        map.remove(key);
    }
}

#[derive(Clone)]
pub struct AppState {
    pub db: sqlx::PgPool,
    pub uploads: PathBuf,
    pub admin_hash: String,
    pub signing_key: String,
    pub throttle: LoginThrottle,
    pub reproceso: Arc<Mutex<Reproceso>>,
}

#[derive(Serialize)]
pub struct ErrorBody {
    pub request: String,
}

pub fn bad(message: &str) -> (axum::http::StatusCode, axum::Json<ErrorBody>) {
    (
        axum::http::StatusCode::BAD_REQUEST,
        axum::Json(ErrorBody {
            request: message.into(),
        }),
    )
}

pub fn conflict(message: String) -> (axum::http::StatusCode, axum::Json<ErrorBody>) {
    (
        axum::http::StatusCode::CONFLICT,
        axum::Json(ErrorBody { request: message }),
    )
}

pub fn is_unique(err: &sqlx::Error) -> bool {
    matches!(err, sqlx::Error::Database(e) if e.is_unique_violation())
}

pub fn now() -> String {
    Utc::now().to_rfc3339()
}

/// El dinero se guarda en centimos enteros.
pub fn to_cents(value: f64) -> i64 {
    if value.is_finite() {
        (value * 100.0).round() as i64
    } else {
        0
    }
}

pub fn from_cents(cents: i64) -> f64 {
    cents as f64 / 100.0
}

pub fn env_or(name: &str, default: &str) -> String {
    env::var(name).unwrap_or_else(|_| default.into())
}

// ---------------------------------------------------------------------------
// Auth helpers
// ---------------------------------------------------------------------------

pub fn valid_password(candidate: &str, encoded: &str) -> bool {
    let parts: Vec<_> = encoded.split('$').collect();
    if parts.len() != 4 || parts[0] != "pbkdf2" {
        return false;
    }
    let iterations = match parts[1].parse::<u32>() {
        Ok(v) => v,
        Err(_) => return false,
    };
    let salt = match B64.decode(parts[2]) {
        Ok(v) => v,
        Err(_) => return false,
    };
    let expected = match B64.decode(parts[3]) {
        Ok(v) => v,
        Err(_) => return false,
    };
    let mut actual = vec![0u8; expected.len()];
    pbkdf2_hmac::<Sha256>(candidate.as_bytes(), &salt, iterations, &mut actual);
    actual.ct_eq(&expected).into()
}

pub fn token(state: &AppState) -> String {
    let expiry = Utc::now().timestamp() + 8 * 60 * 60;
    let payload = format!("admin|{expiry}");
    let mut mac = HmacSha256::new_from_slice(state.signing_key.as_bytes()).expect("valid HMAC key");
    mac.update(payload.as_bytes());
    format!("{}.{}", payload, B64.encode(mac.finalize().into_bytes()))
}

pub fn is_admin(state: &AppState, headers: &HeaderMap) -> bool {
    let Some(value) = headers
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
    else {
        return false;
    };
    let Some(raw) = value
        .strip_prefix("Bearer ")
        .or_else(|| value.strip_prefix("bearer "))
    else {
        return false;
    };
    let Some((payload, signature)) = raw.split_once('.') else {
        return false;
    };
    let mut parts = payload.split('|');
    if parts.next() != Some("admin") {
        return false;
    }
    let Ok(expiry) = parts.next().unwrap_or_default().parse::<i64>() else {
        return false;
    };
    if parts.next().is_some() || expiry <= Utc::now().timestamp() {
        return false;
    }
    let Ok(expected) = B64.decode(signature) else {
        return false;
    };
    let mut mac = HmacSha256::new_from_slice(state.signing_key.as_bytes()).expect("valid HMAC key");
    mac.update(payload.as_bytes());
    mac.verify_slice(&expected).is_ok()
}

// ---------------------------------------------------------------------------
// Database row types
// ---------------------------------------------------------------------------

#[derive(Serialize, FromRow)]
pub struct ProductRow {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub description: String,
    pub base_price_cents: i64,
    #[sqlx(default)]
    pub original_price_cents: Option<i64>,
    pub published: bool,
    pub is_premium: bool,
    pub premium_rank: Option<i64>,
    pub created_at: String,
    pub updated_at: String,
    #[sqlx(default)]
    pub session_id: Option<String>,
}

#[allow(dead_code)]
#[derive(Serialize, FromRow)]
pub struct UserRow {
    pub id: String,
    pub clerk_id: Option<String>,
    pub email: String,
    pub name: String,
    pub role: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, FromRow)]
pub struct VariantRow {
    pub id: String,
    pub product_id: String,
    pub size: String,
    pub color: String,
    pub sku: Option<String>,
    pub price_override_cents: Option<i64>,
    pub stock_quantity: i64,
    pub is_active: bool,
}

#[derive(Serialize, FromRow)]
pub struct ImageRow {
    pub id: String,
    pub product_id: String,
    pub blob_key: String,
    pub content_type: String,
    pub size_bytes: i64,
    pub sort_order: i64,
    pub alt_text: String,
    pub variant_id: Option<String>,
}

#[derive(Serialize, FromRow)]
pub struct PremiumRow {
    pub product_id: String,
    pub tagline: String,
    pub composition: String,
    pub fabric_weight_gsm: Option<i64>,
    pub origin: String,
    pub care: String,
    pub tests: String,
    pub story: String,
    pub limited_units: Option<i64>,
}

#[derive(Serialize, FromRow)]
pub struct SessionRow {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub description: String,
    #[serde(rename = "sortOrder")]
    pub sort_order: i64,
    pub visible: bool,
    #[serde(rename = "backgroundImage")]
    pub background_image: Option<String>,
    #[serde(rename = "productCount")]
    pub product_count: i64,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

impl SessionRow {
    pub fn con_url_de_fondo(self, base: &str) -> Self {
        SessionRow {
            background_image: self.background_image.map(|key| url_imagen(base, &key)),
            ..self
        }
    }
}

// ---------------------------------------------------------------------------
// View types
// ---------------------------------------------------------------------------

#[derive(Serialize)]
pub struct VariantView {
    pub id: String,
    pub size: String,
    pub color: String,
    pub sku: Option<String>,
    #[serde(rename = "priceOverride")]
    pub price_override: Option<f64>,
    pub price: f64,
    #[serde(rename = "stockQuantity")]
    pub stock_quantity: i64,
    #[serde(rename = "isActive")]
    pub is_active: bool,
}

#[derive(Serialize)]
pub struct ImageView {
    pub id: String,
    pub url: String,
    #[serde(rename = "thumbUrl", skip_serializing_if = "Option::is_none")]
    pub thumb_url: Option<String>,
    #[serde(rename = "contentType")]
    pub content_type: String,
    #[serde(rename = "sizeBytes")]
    pub size_bytes: i64,
    #[serde(rename = "sortOrder")]
    pub sort_order: i64,
    #[serde(rename = "altText")]
    pub alt_text: String,
    #[serde(rename = "variantId")]
    pub variant_id: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Default)]
pub struct CompositionItem {
    pub fiber: String,
    pub percent: i64,
}

#[derive(Serialize, Deserialize, Clone, Default)]
pub struct TestItem {
    pub name: String,
    pub method: String,
    pub result: String,
}

impl PremiumRow {
    pub fn into_view(self) -> PremiumView {
        PremiumView {
            composition: serde_json::from_str(&self.composition).unwrap_or_default(),
            care: serde_json::from_str(&self.care).unwrap_or_default(),
            tests: serde_json::from_str(&self.tests).unwrap_or_default(),
            tagline: self.tagline,
            fabric_weight_gsm: self.fabric_weight_gsm,
            origin: self.origin,
            story: self.story,
            limited_units: self.limited_units,
        }
    }
}

#[derive(Serialize)]
pub struct PremiumView {
    pub tagline: String,
    pub composition: Vec<CompositionItem>,
    #[serde(rename = "fabricWeightGsm")]
    pub fabric_weight_gsm: Option<i64>,
    pub origin: String,
    pub care: Vec<String>,
    pub tests: Vec<TestItem>,
    pub story: String,
    #[serde(rename = "limitedUnits")]
    pub limited_units: Option<i64>,
}

#[derive(Serialize)]
pub struct ProductView {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub description: String,
    #[serde(rename = "basePrice")]
    pub base_price: f64,
    #[serde(rename = "originalPrice", skip_serializing_if = "Option::is_none")]
    pub original_price: Option<f64>,
    pub published: bool,
    #[serde(rename = "isPremium")]
    pub is_premium: bool,
    #[serde(rename = "premiumRank")]
    pub premium_rank: Option<i64>,
    #[serde(rename = "sessionId")]
    pub session_id: Option<String>,
    pub premium: Option<PremiumView>,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
    pub variants: Vec<VariantView>,
    pub images: Vec<ImageView>,
}

pub async fn product_view(
    state: &AppState,
    product: ProductRow,
    base: &str,
) -> Result<ProductView, sqlx::Error> {
    crate::db::product_views(state, vec![product], base)
        .await?
        .into_iter()
        .next()
        .ok_or(sqlx::Error::RowNotFound)
}

// ---------------------------------------------------------------------------
// Input / request types
// ---------------------------------------------------------------------------

#[derive(Deserialize)]
pub struct LoginRequest {
    pub password: String,
}

#[derive(Deserialize)]
pub struct ProductQuery {
    pub search: Option<String>,
    pub size: Option<String>,
    pub color: Option<String>,
    pub session: Option<String>,
    pub page: Option<i64>,
    pub page_size: Option<i64>,
    pub tier: Option<String>,
    pub offers: Option<bool>,
}

#[derive(Deserialize)]
pub struct ProductInput {
    pub name: String,
    pub description: Option<String>,
    pub slug: Option<String>,
    #[serde(rename = "basePrice")]
    pub base_price: f64,
    #[serde(rename = "originalPrice", default)]
    pub original_price: Option<f64>,
    pub published: bool,
    #[serde(rename = "isPremium", default)]
    pub is_premium: bool,
    #[serde(rename = "premiumRank", default)]
    pub premium_rank: Option<i64>,
    #[serde(default)]
    pub premium: Option<PremiumInput>,
}

#[derive(Deserialize, Default)]
pub struct PremiumInput {
    pub tagline: Option<String>,
    pub composition: Option<Vec<CompositionItem>>,
    #[serde(rename = "fabricWeightGsm")]
    pub fabric_weight_gsm: Option<i64>,
    pub origin: Option<String>,
    pub care: Option<Vec<String>>,
    pub tests: Option<Vec<TestItem>>,
    pub story: Option<String>,
    #[serde(rename = "limitedUnits")]
    pub limited_units: Option<i64>,
}

#[derive(Deserialize)]
pub struct VariantInput {
    pub size: String,
    pub color: String,
    pub sku: Option<String>,
    #[serde(rename = "priceOverride")]
    pub price_override: Option<f64>,
    #[serde(rename = "isActive")]
    pub is_active: bool,
}

#[derive(Deserialize)]
pub struct OrderLine {
    #[serde(rename = "variantId")]
    pub variant_id: String,
    pub quantity: i64,
}

#[derive(Deserialize)]
pub struct CreateOrder {
    #[serde(rename = "customerName")]
    pub customer_name: String,
    #[serde(rename = "customerPhone")]
    pub customer_phone: String,
    #[serde(rename = "deliveryAddress")]
    pub delivery_address: String,
    pub notes: Option<String>,
    pub items: Vec<OrderLine>,
}

#[derive(Deserialize)]
pub struct SessionInput {
    pub name: String,
    pub description: Option<String>,
    pub slug: Option<String>,
    #[serde(rename = "sortOrder", default)]
    pub sort_order: i64,
    #[serde(default = "default_visible")]
    pub visible: bool,
}

pub fn default_visible() -> bool {
    true
}

#[derive(Deserialize)]
pub struct ProductSessionInput {
    #[serde(rename = "sessionId")]
    pub session_id: Option<String>,
}

#[derive(Deserialize)]
pub struct ReorderImages {
    pub ids: Vec<String>,
}

#[derive(Deserialize)]
pub struct AltInput {
    #[serde(rename = "altText")]
    pub alt_text: String,
}

#[derive(Deserialize)]
pub struct StatusInput {
    pub status: String,
}

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

pub fn slugify(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    let mut pending_dash = false;
    for ch in value.trim().to_lowercase().chars() {
        let ch = match ch {
            'ñ' => 'n',
            'á' | 'à' | 'ä' | 'â' | 'ã' => 'a',
            'é' | 'è' | 'ë' | 'ê' => 'e',
            'í' | 'ì' | 'ï' | 'î' => 'i',
            'ó' | 'ò' | 'ö' | 'ô' | 'õ' => 'o',
            'ú' | 'ù' | 'ü' | 'û' => 'u',
            'ç' => 'c',
            other => other,
        };
        if ch.is_ascii_alphanumeric() {
            if pending_dash && !out.is_empty() {
                out.push('-');
            }
            pending_dash = false;
            out.push(ch);
        } else {
            pending_dash = true;
        }
    }
    out
}

#[allow(clippy::explicit_auto_deref)]
pub async fn slug_unico(conn: &mut PgConnection, base: &str) -> Result<String, sqlx::Error> {
    let base = if base.trim().is_empty() {
        "producto"
    } else {
        base
    };
    let mut candidato = base.to_string();
    let mut sufijo = 1u32;
    loop {
        let existe: Option<(String,)> = sqlx::query_as("SELECT id FROM products WHERE slug = $1")
            .bind(&candidato)
            .fetch_optional(&mut *conn)
            .await?;
        if existe.is_none() {
            return Ok(candidato);
        }
        sufijo += 1;
        candidato = format!("{}-{}", base, sufijo);
    }
}

pub fn sniff_image(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(&[0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a]) {
        Some("image/png")
    } else if bytes.starts_with(&[0xff, 0xd8, 0xff]) {
        Some("image/jpeg")
    } else if bytes.len() > 12 && bytes.starts_with(b"RIFF") && &bytes[8..12] == b"WEBP" {
        Some("image/webp")
    } else {
        None
    }
}

pub const MAX_SIDE: u32 = 12_000;
pub const MAX_PIXELS: u64 = 40_000_000;

pub fn image_dimensions(bytes: &[u8]) -> Option<(u32, u32)> {
    if bytes.len() > 24 && bytes.starts_with(&[0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a]) {
        let width = u32::from_be_bytes(bytes[16..20].try_into().ok()?);
        let height = u32::from_be_bytes(bytes[20..24].try_into().ok()?);
        return Some((width, height));
    }
    if bytes.len() > 4 && bytes.starts_with(&[0xff, 0xd8, 0xff]) {
        let mut i = 2;
        while i + 9 < bytes.len() {
            if bytes[i] != 0xff {
                i += 1;
                continue;
            }
            let marker = bytes[i + 1];
            if (0xc0..=0xcf).contains(&marker) && !matches!(marker, 0xc4 | 0xc8 | 0xcc) {
                let height = u16::from_be_bytes([bytes[i + 5], bytes[i + 6]]) as u32;
                let width = u16::from_be_bytes([bytes[i + 7], bytes[i + 8]]) as u32;
                return Some((width, height));
            }
            let length = u16::from_be_bytes([bytes[i + 2], bytes[i + 3]]) as usize;
            if length < 2 {
                return None;
            }
            i += 2 + length;
        }
    }
    None
}

pub fn validar_imagen(
    bytes: &[u8],
) -> Result<&'static str, (axum::http::StatusCode, axum::Json<ErrorBody>)> {
    if bytes.is_empty() {
        return Err(bad(
            "No se recibio ningun fichero. El campo debe llamarse \"file\".",
        ));
    }
    if bytes.len() > MAX_UPLOAD {
        return Err((
            axum::http::StatusCode::PAYLOAD_TOO_LARGE,
            axum::Json(ErrorBody {
                request: format!(
                    "La imagen supera el limite de {} MB.",
                    MAX_UPLOAD / 1024 / 1024
                ),
            }),
        ));
    }
    let content_type = sniff_image(bytes)
        .ok_or_else(|| bad("El fichero no es una imagen JPG, PNG o WebP valida."))?;
    if let Some((width, height)) = image_dimensions(bytes) {
        if width > MAX_SIDE
            || height > MAX_SIDE
            || u64::from(width) * u64::from(height) > MAX_PIXELS
        {
            return Err(bad(&format!("La imagen es de {}x{} px. El maximo son {} px de lado y {} megapixeles. Bajala de tamano antes de subirla.", width, height, MAX_SIDE, MAX_PIXELS / 1_000_000)));
        }
    }
    Ok(content_type)
}

pub fn multipart_error(
    err: &axum::extract::multipart::MultipartError,
) -> (axum::http::StatusCode, axum::Json<ErrorBody>) {
    if err.status() == axum::http::StatusCode::PAYLOAD_TOO_LARGE {
        return (
            axum::http::StatusCode::PAYLOAD_TOO_LARGE,
            axum::Json(ErrorBody {
                request: format!(
                    "La imagen supera el limite de {} MB.",
                    MAX_UPLOAD / 1024 / 1024
                ),
            }),
        );
    }
    bad("No se pudo leer la subida. Comprueba que sea un fichero JPG, PNG o WebP.")
}

pub fn validar_premium(
    p: &PremiumInput,
) -> Result<(), (axum::http::StatusCode, axum::Json<ErrorBody>)> {
    if let Some(items) = &p.composition {
        if items.iter().any(|i| i.fiber.trim().is_empty()) {
            return Err(bad("Cada fibra necesita un nombre."));
        }
        if items.iter().any(|i| i.percent < 0 || i.percent > 100) {
            return Err(bad("Cada fibra debe estar entre 0 y 100 %."));
        }
        let total: i64 = items.iter().map(|i| i.percent).sum();
        if !items.is_empty() && total != 100 {
            return Err(bad("La composicion debe sumar 100 %."));
        }
    }
    if let Some(gsm) = p.fabric_weight_gsm {
        if gsm <= 0 {
            return Err(bad("El gramaje debe ser mayor que 0."));
        }
    }
    if let Some(units) = p.limited_units {
        if units < 0 {
            return Err(bad("Las unidades limitadas no pueden ser negativas."));
        }
    }
    Ok(())
}

pub async fn guardar_premium(
    db: &mut PgConnection,
    product_id: &str,
    p: &PremiumInput,
) -> Result<(), sqlx::Error> {
    let composition = serde_json::to_string(&p.composition.clone().unwrap_or_default())
        .unwrap_or_else(|_| "[]".to_string());
    let care = serde_json::to_string(&p.care.clone().unwrap_or_default())
        .unwrap_or_else(|_| "[]".to_string());
    let tests = serde_json::to_string(&p.tests.clone().unwrap_or_default())
        .unwrap_or_else(|_| "[]".to_string());
    sqlx::query("INSERT INTO product_premium (product_id, tagline, composition, fabric_weight_gsm, origin, care, tests, story, limited_units, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(product_id) DO UPDATE SET tagline=excluded.tagline, composition=excluded.composition, fabric_weight_gsm=excluded.fabric_weight_gsm, origin=excluded.origin, care=excluded.care, tests=excluded.tests, story=excluded.story, limited_units=excluded.limited_units, updated_at=excluded.updated_at")
        .bind(product_id)
        .bind(p.tagline.as_deref().unwrap_or("").trim())
        .bind(composition)
        .bind(p.fabric_weight_gsm)
        .bind(p.origin.as_deref().unwrap_or("").trim())
        .bind(care)
        .bind(tests)
        .bind(p.story.as_deref().unwrap_or("").trim())
        .bind(p.limited_units)
        .bind(now())
        .execute(db)
        .await?;
    Ok(())
}

pub fn url_imagen(base: &str, clave: &str) -> String {
    format!("{base}/uploads/{clave}")
}

pub fn clave_miniatura(blob_key: &str) -> String {
    match blob_key.rsplit_once('.') {
        Some((stem, extension)) => format!("{stem}_thumb.{extension}"),
        None => format!("{blob_key}_thumb"),
    }
}

pub fn reproceso_json(p: &Reproceso) -> serde_json::Value {
    serde_json::json!({
        "enCurso": p.en_curso, "procesadas": p.procesadas, "convertidas": p.convertidas,
        "omitidas": p.omitidas, "bytesAntes": p.bytes_antes, "bytesDespues": p.bytes_despues,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slugify_removes_accents_and_symbols() {
        assert_eq!(slugify("Bañador «Niño» Ñandú"), "banador-nino-nandu");
        assert_eq!(slugify("Camiseta Roja"), "camiseta-roja");
        assert_eq!(slugify("  Triple   Espacios  "), "triple-espacios");
    }

    #[test]
    fn slugify_is_deterministic() {
        let s1 = slugify("Camiseta Roja");
        let s2 = slugify("Camiseta Roja");
        assert_eq!(s1, s2);
    }
}
