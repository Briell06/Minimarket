#!/usr/bin/env python3
"""Genera el ADMIN_PASSWORD_HASH (PBKDF2-SHA256, 600k iteraciones) para el backend.

Uso:
    python3 deploy/generate-hash.py "tu contrasena"
    # -> pbkdf2$600000$SALT_BASE64$HASH_BASE64   (pegar en ADMIN_PASSWORD_HASH)

Mismo formato que espera el backend (Backend-Rust de JEN STUDIO, portado a Minimarket):
`pbkdf2$iteraciones$saltBase64$hashBase64`, verificado en tiempo constante.
"""
import base64
import hashlib
import os
import sys

ITERACIONES = 600_000

def main() -> None:
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    password = sys.argv[1].encode()
    salt = os.urandom(16)
    derived = hashlib.pbkdf2_hmac("sha256", password, salt, ITERACIONES, 32)
    print(
        "pbkdf2$%d$%s$%s"
        % (ITERACIONES, base64.b64encode(salt).decode(), base64.b64encode(derived).decode())
    )

if __name__ == "__main__":
    main()
