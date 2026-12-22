#!/usr/bin/env python3
"""Descarga fotos de Unsplash y las sube al backend para el catalogo demo.

Requiere que el backend este levantado y que `deploy/seed-dummy-data.sql` ya se
haya ejecutado (productos prod-0001..prod-0050). Las fotos se suben por la API
admin para que el backend las optimice y genere sus miniaturas.

Uso:
    ADMIN_PASSWORD='AuditPass2026' python3 deploy/seed-images.py
    # opcional: API_BASE=http://127.0.0.1:8080 ADMIN_PASSWORD=... python3 deploy/seed-images.py
"""
import json
import os
import sys
import urllib.error
import urllib.request
import uuid

API_BASE = os.environ.get("API_BASE", "http://127.0.0.1:8080").rstrip("/")
PASSWORD = os.environ.get("ADMIN_PASSWORD")

# product_id -> (id de la foto en images.unsplash.com, texto alternativo)
FOTOS = {
    "prod-0001": ("1560806887-1e4cd0b6cbd6", "Manzanas rojas"),
    "prod-0002": ("1571771894821-ce9b6c11b08e", "Platanos"),
    "prod-0003": ("1592924357228-91a4daadcfea", "Tomates en rama"),
    "prod-0004": ("1556801712-76c8eb07bbc9", "Lechuga romana"),
    "prod-0005": ("1598170845058-32b9d6a5da37", "Zanahorias"),
    "prod-0006": ("1601039641847-7857b994d704", "Aguacates Hass"),
    "prod-0007": ("1464965911861-746a04b4bca6", "Fresas"),
    "prod-0008": ("1590502593747-42a996133562", "Limones"),
    "prod-0009": ("1509440159596-0249088772ff", "Pan de masa madre"),
    "prod-0010": ("1589367920969-ab8e050bbb04", "Hogaza de centeno"),
    "prod-0011": ("1608198093002-ad4e005484ec", "Baguette artesanal"),
    "prod-0012": ("1530610476181-d83430b64dcd", "Croissants de mantequilla"),
    "prod-0013": ("1549931319-a545dcf3bc73", "Pan integral de semillas"),
    "prod-0014": ("1568254183919-78a4f43a2877", "Brioche trenzado"),
    "prod-0015": ("1474979266404-7eaacbcd87c5", "Aceite de oliva virgen extra"),
    "prod-0016": ("1586201375761-83865001e31c", "Arroz basmati"),
    "prod-0017": ("1551462147-37885acc36f1", "Pasta integral"),
    "prod-0018": ("1515543237350-b3eea1ec8082", "Lentejas pardinas"),
    "prod-0019": ("1512621776951-a57141f2eefd", "Garbanzos cocidos"),
    "prod-0020": ("1546094096-0df4bcaaa337", "Tomate triturado"),
    "prod-0021": ("1447933601403-0c6688de566e", "Cafe molido natural"),
    "prod-0022": ("1558642452-9d2a7deb7f62", "Miel de flores"),
    "prod-0023": ("1550583724-b2692b85b150", "Leche entera"),
    "prod-0024": ("1571212515416-fef01fc43637", "Yogur natural"),
    "prod-0025": ("1486297678162-eb2a19b0a32d", "Queso manchego curado"),
    "prod-0026": ("1506976785307-8732e854ad03", "Huevos camperos"),
    "prod-0027": ("1589985270826-4b7bb135bc9d", "Mantequilla sin sal"),
    "prod-0028": ("1552767059-ce182ead6c1b", "Queso fresco"),
    "prod-0029": ("1523362628745-0c100150b504", "Agua mineral"),
    "prod-0030": ("1613478223719-2ab802602423", "Zumo de naranja"),
    "prod-0031": ("1576092768241-dec231879fc3", "Te verde en bolsitas"),
    "prod-0032": ("1597481499750-3e6b22637e12", "Infusion de manzanilla"),
    "prod-0033": ("1622483767028-3f66f32aef97", "Refresco de cola"),
    "prod-0034": ("1535958636474-b021ee887b13", "Cerveza artesanal"),
    "prod-0035": ("1610557892470-55d9e80c0bce", "Detergente para ropa"),
    "prod-0036": ("1583947215259-38e31be8751f", "Lavavajillas liquido"),
    "prod-0037": ("1584556812952-905ffd0c611a", "Papel higienico"),
    "prod-0038": ("1605600659908-0ef719419d41", "Bolsas de basura"),
    "prod-0039": ("1563453392212-326f5e854473", "Limpiador multiusos"),
    "prod-0040": ("1584820927498-cfe5211fd8bf", "Esponjas de cocina"),
    "prod-0041": ("1547514701-42782101795e", "Naranjas"),
    "prod-0042": ("1537640538966-79f369143f8f", "Uvas"),
    "prod-0043": ("1518977676601-b53f82aba655", "Patatas"),
    "prod-0044": ("1618512496248-a07fe83aa8cb", "Cebollas"),
    "prod-0045": ("1563565375-f3fdfdbefa83", "Pimientos"),
    "prod-0046": ("1604977042946-1eecc30f269e", "Pepinos"),
    "prod-0047": ("1459411621453-7b03977f4bfc", "Brocoli"),
    "prod-0048": ("1452195100486-9cc805987862", "Queso azul"),
    "prod-0049": ("1576045057995-568f588f82fb", "Espinacas"),
    "prod-0050": ("1564890369478-c89ca6d9cde9", "Te negro en bolsitas"),
}


def http(method: str, path: str, body: bytes | None = None, headers: dict | None = None):
    req = urllib.request.Request(
        API_BASE + path, data=body, headers=headers or {}, method=method
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def login() -> str:
    body = json.dumps({"password": PASSWORD}).encode()
    st, raw = http(
        "POST",
        "/api/auth/login",
        body,
        {"Content-Type": "application/json", "Accept": "application/json"},
    )
    if st != 200:
        raise SystemExit(f"No se pudo iniciar sesion en la API (HTTP {st}: {raw!r})")
    return json.loads(raw)["token"]


def descargar_unsplash(photo_id: str) -> bytes:
    url = (
        f"https://images.unsplash.com/photo-{photo_id}"
        "?w=960&h=1200&fit=crop&crop=entropy&q=85&fm=jpg"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "Boommarket-seed/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        if resp.status != 200:
            raise RuntimeError(f"Unsplash respondio {resp.status}")
        return resp.read()


def subir_imagen(token: str, product_id: str, alt: str, imagen: bytes) -> None:
    boundary = "----boommarket" + uuid.uuid4().hex
    filename = f"{product_id}.jpg"
    partes = [
        f"--{boundary}\r\n".encode(),
        b'Content-Disposition: form-data; name="altText"\r\n\r\n',
        alt.encode("utf-8") + b"\r\n",
        f"--{boundary}\r\n".encode(),
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'.encode(),
        b"Content-Type: image/jpeg\r\n\r\n",
        imagen,
        b"\r\n",
        f"--{boundary}--\r\n".encode(),
    ]
    body = b"".join(partes)
    st, raw = http(
        "POST",
        f"/api/admin/products/{product_id}/images",
        body,
        {
            "Authorization": f"Bearer {token}",
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Accept": "application/json",
        },
    )
    if st != 201:
        raise RuntimeError(f"HTTP {st}: {raw.decode(errors='replace')}")


def ya_tiene_imagen(product_id: str) -> bool:
    st, raw = http("GET", f"/api/products/{product_id}", headers={"Accept": "application/json"})
    if st != 200:
        return False
    try:
        return bool(json.loads(raw).get("images"))
    except Exception:
        return False


def main() -> int:
    if not PASSWORD:
        raise SystemExit("Falta la variable ADMIN_PASSWORD.")

    token = login()
    ok = 0
    fallos = 0
    for product_id, (photo_id, alt) in FOTOS.items():
        if ya_tiene_imagen(product_id):
            print(f"  okey  {product_id} ya tiene imagen, se omite")
            ok += 1
            continue
        try:
            imagen = descargar_unsplash(photo_id)
            subir_imagen(token, product_id, alt, imagen)
            print(f"  subida {product_id} ({len(imagen) // 1024} KB)")
            ok += 1
        except Exception as e:
            print(f"  FALLO {product_id}: {e}")
            fallos += 1

    print(f"\nProductos con imagen: {ok} · Fallos: {fallos}")
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())
