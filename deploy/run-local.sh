#!/usr/bin/env bash
# Levanta el backend en local contra PostgreSQL con uploads aislados en .local-dev/.
#
# Uso:
#   export ADMIN_PASSWORD_HASH='pbkdf2$600000$SALT$HASH'   # genera con deploy/generate-hash.py
#   export AUTH_SIGNING_KEY='clave-local-de-al-menos-32-caracteres'
#   ./deploy/run-local.sh            # puerto 8080 por defecto (PORT=9000 para cambiarlo)
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

# cargo puede no estar en el PATH de shells no interactivos
export PATH="$HOME/.cargo/bin:$PATH"

PORT="${PORT:-8080}"
UPLOADS_DIR="${UPLOADS_DIR:-$PROJECT_DIR/.local-dev/uploads}"
mkdir -p "$UPLOADS_DIR"
# Fotos demo deterministas (las mismas que sirve la imagen Docker en Render).
cp -rn "$PROJECT_DIR/backend/seed-images/." "$UPLOADS_DIR/"

: "${ADMIN_PASSWORD_HASH:?Exporta ADMIN_PASSWORD_HASH antes de ejecutar (pbkdf2\$iterations\$salt\$hash)}"
: "${AUTH_SIGNING_KEY:?Exporta AUTH_SIGNING_KEY antes de ejecutar}"

export PORT
export DATABASE_URL="${DATABASE_URL:-postgresql://devuser:87acc01c1f11bbc7f226274ec5924291cc452e2ebef411d1@localhost:5432/boom_market}"
export UPLOADS_DIR

cd "$PROJECT_DIR/backend"
cargo run --release
