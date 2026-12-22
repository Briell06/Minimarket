# syntax=docker/dockerfile:1

# ---- Build stage ----------------------------------------------------------
FROM rust:1.100-bookworm AS builder
WORKDIR /app

COPY Cargo.toml Cargo.lock ./

# Migrations are embedded at compile time by `sqlx::migrate!("./migrations")`.
COPY migrations ./migrations
COPY src ./src

RUN cargo build --release --locked

# ---- Runtime stage --------------------------------------------------------
FROM debian:bookworm-slim AS runner

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 1001 --create-home --home-dir /home/appuser appuser

WORKDIR /app

COPY --from=builder /app/target/release/jenny-api /usr/local/bin/jenny-api

# UPLOADS_DIR points here. Demo photos are baked into the image so they survive
# Free-plan restarts/redeploys; runtime uploads remain local to the container.
RUN mkdir -p /app/uploads
COPY --chown=appuser:appuser seed-images/ /app/uploads/
RUN chown -R appuser:appuser /app

ENV PORT=10000 \
    UPLOADS_DIR=/app/uploads

EXPOSE 10000
USER appuser

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -fsS "http://127.0.0.1:${PORT}/api/health" || exit 1

ENTRYPOINT ["/usr/local/bin/jenny-api"]
