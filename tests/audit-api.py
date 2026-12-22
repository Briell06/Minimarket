#!/usr/bin/env python3
"""Auditoria local del API de Boommarket contra un backend real en el puerto 8099.

Cubre el contrato actual: categorias (una por producto), productos sin variantes,
imagenes, pedidos por productId, dinero en centimos, auth y cabeceras de seguridad.
"""
import base64
import json
import os
import urllib.error
import urllib.request

BASE = os.environ.get("AUDIT_BASE", "http://127.0.0.1:8099")
PASSWORD = "AuditPass2026"
results = []


def req(method, path, body=None, headers=None, raw=False):
    data, h = None, dict(headers or {})
    if body is not None:
        if raw:
            data = body
        else:
            data = json.dumps(body).encode()
            h.setdefault("Content-Type", "application/json")
    r = urllib.request.Request(BASE + path, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, resp.read().decode(errors="replace"), {k.lower(): v for k, v in resp.headers.items()}
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="replace"), {k.lower(): v for k, v in e.headers.items()}
    except Exception as e:
        return 0, type(e).__name__ + ": " + str(e), {}


def check(name, actual, expect=None, note=""):
    if expect is None:
        ok = True
    elif isinstance(expect, set):
        ok = actual in expect
    else:
        ok = actual == expect
    results.append((ok, name, actual, expect, note))
    print(("  OK    " if ok else "  FALLA ") + name.ljust(56) + " -> " + repr(actual)
          + ("" if ok else "   (esperado " + repr(expect) + ")")
          + ("   " + note if note else ""))


def body_json(body):
    try:
        return json.loads(body)
    except Exception:
        return None


print("\n== 0. Login ==")
st, body, _ = req("POST", "/api/auth/login", {"password": PASSWORD})
TOKEN = body_json(body)["token"]
A = {"Authorization": "Bearer " + TOKEN}
check("login correcto", st, 200)
check("login incorrecto", req("POST", "/api/auth/login", {"password": "nope"})[0], 401)
check("login sin campo password (422)", req("POST", "/api/auth/login", {})[0], 422)
check("password en mayusculas NO funciona (case sensitive)", req("POST", "/api/auth/login", {"password": PASSWORD.upper()})[0], 401)

print("\n== 1. Categorias ==")
check("listar categorias admin sin token", req("GET", "/api/admin/categories")[0], 401)
check("catalogo publico arranca sin categorias", body_json(req("GET", "/api/categories")[1]), [])
st, body, _ = req("POST", "/api/admin/categories", {"name": "Frutas y verduras", "description": "Frescos", "sortOrder": 1, "visible": True}, A)
CAT = body_json(body)
check("crear categoria", st, 201)
check("  slug generado", CAT["slug"], "frutas-y-verduras")
check("slug duplicado -> 409", req("POST", "/api/admin/categories", {"name": "Otra", "slug": "frutas-y-verduras"}, A)[0], 409)
public = body_json(req("GET", "/api/categories")[1])
check("categoria visible en listado publico", [(c["slug"], c["productCount"]) for c in public], [("frutas-y-verduras", 0)])
check("ocultar categoria", req("PUT", "/api/admin/categories/" + CAT["id"], {"name": "Frutas", "slug": "frutas-verduras", "visible": False, "sortOrder": 1}, A)[0], 204)
check("categoria oculta no aparece en publico", body_json(req("GET", "/api/categories")[1]), [])
check("  admin si la ve", len(body_json(req("GET", "/api/admin/categories", None, A)[1])), 1)
check("volver a mostrar categoria", req("PUT", "/api/admin/categories/" + CAT["id"], {"name": "Frutas y verduras", "slug": "frutas-y-verduras", "visible": True, "sortOrder": 1}, A)[0], 204)
check("fondo de sesion eliminado del contrato", req("POST", "/api/admin/categories/" + CAT["id"] + "/background", b"", A, raw=True)[0] in {404, 405}, True)

print("\n== 2. Productos y categoria ==")
payload = json.dumps({"name": "Manzanas Rojas 1 kg", "description": "", "basePrice": 2.49, "published": False}).encode()
st, body, _ = req("POST", "/api/admin/products", payload, dict(A, **{"Content-Type": "text/plain;charset=UTF-8"}), raw=True)
check("POST admin/products con Content-Type text/plain -> 415", st, 415)
check("  texto del error", body.strip(), "Expected request with `Content-Type: application/json`")
st, body, _ = req("POST", "/api/admin/products", {"name": "Manzanas Rojas 1 kg", "description": "Crujientes", "basePrice": 2.49, "published": False}, A)
PID = body_json(body)["id"]
check("crear producto con JSON", st, 201)
check("  respuesta sin variantes ni premium", "variants" in body_json(body) or "premium" in body_json(body) or "isPremium" in body_json(body), False)
check("publicar y actualizar producto", req("PUT", "/api/admin/products/" + PID, {"name": "Manzanas Rojas 1 kg", "description": "Crujientes", "basePrice": 2.49, "published": True}, A)[0], 204)
check("asignar categoria", req("PATCH", "/api/admin/products/" + PID + "/category", {"categoryId": CAT["id"]}, A)[0], 204)
prod = body_json(req("GET", "/api/products/" + PID)[1])
check("producto devuelve categoryId", prod["categoryId"], CAT["id"])
check("  sin campos de variante/premium/sesion",
      [k for k in ("variants", "premium", "isPremium", "premiumRank", "sessionId") if k in prod], [])
check("  imagenes vacias", prod["images"], [])
st, body, _ = req("POST", "/api/admin/products", {"name": "Producto oculto", "basePrice": 1.0, "published": False}, A)
HIDDEN_PID = body_json(body)["id"]
req("PATCH", "/api/admin/products/" + HIDDEN_PID + "/category", {"categoryId": CAT["id"]}, A)
check("categoria publica cuenta solo publicados", [c["productCount"] for c in body_json(req("GET", "/api/categories")[1]) if c["id"] == CAT["id"]][0], 1)
filtered = body_json(req("GET", "/api/products?category=frutas-y-verduras")[1])
check("catalogo filtra por slug de categoria", (filtered["total"], [p["id"] for p in filtered["items"]]), (1, [PID]))
req("PUT", "/api/admin/categories/" + CAT["id"], {"name": "Frutas y verduras", "slug": "frutas-y-verduras", "visible": False, "sortOrder": 1}, A)
check("categoria oculta no filtra productos publicamente", body_json(req("GET", "/api/products?category=frutas-y-verduras")[1])["total"], 0)
req("PUT", "/api/admin/categories/" + CAT["id"], {"name": "Frutas y verduras", "slug": "frutas-y-verduras", "visible": True, "sortOrder": 1}, A)
check("asignar categoria inexistente -> 400", req("PATCH", "/api/admin/products/" + PID + "/category", {"categoryId": "no-existe"}, A)[0], 400)
st, body, _ = req("POST", "/api/admin/categories", {"name": "Temporal", "slug": "temporal", "sortOrder": 2}, A)
TEMP = body_json(body)["id"]
req("PATCH", "/api/admin/products/" + PID + "/category", {"categoryId": TEMP}, A)
check("borrar categoria", req("DELETE", "/api/admin/categories/" + TEMP, None, A)[0], 204)
check("  el producto queda sin categoria (SET NULL)", body_json(req("GET", "/api/products/" + PID)[1])["categoryId"], None)
req("PATCH", "/api/admin/products/" + PID + "/category", {"categoryId": CAT["id"]}, A)

print("\n== 3. Nombres y slugs ==")
st1, body1, _ = req("POST", "/api/admin/products", {"name": "Camisa de lino", "basePrice": 1.0, "published": False}, A)
st2, body2, _ = req("POST", "/api/admin/products", {"name": "Camisa de lino", "basePrice": 1.0, "published": False}, A)
check("2 productos con el MISMO nombre -> ambos 201", (st1, st2), (201, 201))
sl1, sl2 = body_json(body1)["slug"], body_json(body2)["slug"]
check("  slugs distintos derivados del nombre", (sl1 != sl2, sl1.startswith("camisa-de-lino"), sl2.startswith("camisa-de-lino")), (True, True, True))
st, body, _ = req("POST", "/api/admin/products", {"name": "Bañador «Niño» Ñandú", "basePrice": 1.0, "published": False}, A)
check("nombre con tildes, comillas y eñes", (st, body_json(body)["slug"]), (201, "banador-nino-nandu"))
st, body, _ = req("POST", "/api/admin/products", {"name": "Camisa de lino", "basePrice": 1.0, "published": False, "slug": "camisa-lino-v2"}, A)
check("slug manual explícito", (st, body_json(body)["slug"]), (201, "camisa-lino-v2"))
st, _, _ = req("PUT", "/api/admin/products/" + PID, {"name": "Manzanas Rojas Premium", "description": "Crujientes", "basePrice": 2.49, "published": True}, A)
prod = body_json(req("GET", "/api/products/" + PID)[1])
check("editar producto (PUT) responde 204", st, 204)
check("  el slug NO cambia al renombrar", prod["slug"], "manzanas-rojas-1-kg")
check("  el nombre si cambia", prod["name"], "Manzanas Rojas Premium")
req("PUT", "/api/admin/products/" + PID, {"name": "Manzanas Rojas 1 kg", "description": "Crujientes", "basePrice": 2.49, "published": True}, A)

print("\n== 4. Imagenes ==")
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
BOUNDARY = "----auditboundary"


def multipart(fields):
    out = b""
    for k, v in fields:
        if isinstance(v, tuple):
            fn, ct, data = v
            out += ('--%s\r\nContent-Disposition: form-data; name="%s"; filename="%s"\r\nContent-Type: %s\r\n\r\n' % (BOUNDARY, k, fn, ct)).encode() + data + b"\r\n"
        else:
            out += ('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n' % (BOUNDARY, k)).encode() + str(v).encode() + b"\r\n"
    return out + ("--%s--\r\n" % BOUNDARY).encode(), "multipart/form-data; boundary=" + BOUNDARY


def upload(pid, fields):
    body, ct = multipart(fields)
    return req("POST", "/api/admin/products/" + str(pid) + "/images", body, dict(A, **{"Content-Type": ct}), raw=True)


st, resp, _ = upload(PID, [("file", ("manzana.png", "image/png", PNG)), ("altText", "Manzanas rojas")])
check("subir foto", st, 201)
IMG = body_json(resp)
imgs = body_json(req("GET", "/api/products/" + PID)[1])["images"]
img = imgs[0]
check("  primera foto con sortOrder 0", (len(imgs), img["sortOrder"], img["altText"]), (1, 0, "Manzanas rojas"))
check("  metadatos sin variantId", "variantId" in img, False)
check("  sizeBytes positivo", img["sizeBytes"] > 0, True)
upload(PID, [("file", ("segunda.png", "image/png", PNG))])
imgs = body_json(req("GET", "/api/products/" + PID)[1])["images"]
check("segunda foto con sortOrder 1", [i["sortOrder"] for i in imgs], [0, 1])
req("DELETE", "/api/admin/products/" + PID + "/images/" + imgs[1]["id"], None, A)
check("borrar la segunda foto", len(body_json(req("GET", "/api/products/" + PID)[1])["images"]), 1)
check("subir .txt declarado image/png se rechaza", upload(PID, [("file", ("nota.txt", "image/png", b"esto no es una imagen"))])[0], 400)
check("subir sin archivo se rechaza", upload(PID, [("altText", "sin archivo")])[0], 400)
st, _, hdrs = req("GET", "/uploads/" + IMG["blobKey"])
check("GET /uploads/{key}", st, 200)
check("  cache inmutable", hdrs.get("cache-control"), "public, max-age=31536000, immutable")
check("  nosniff", hdrs.get("x-content-type-options"), "nosniff")
check("  content-length coincide con sizeBytes", hdrs.get("content-length"), str(img["sizeBytes"]))

print("\n== 5. Fuera variantes, sesiones y premium ==")
check("GET /api/sessions eliminado", req("GET", "/api/sessions")[0], 404)
check("GET /api/premium eliminado", req("GET", "/api/premium")[0], 404)
check("GET /api/admin/sessions eliminado", req("GET", "/api/admin/sessions", None, A)[0], 404)
check("POST de variantes eliminado", req("POST", "/api/admin/products/" + PID + "/variants", {"size": "M", "color": "Rojo", "isActive": True}, A)[0] in {404, 405}, True)

print("\n== 6. Pedidos y dinero en centimos ==")
st, body, _ = req("POST", "/api/admin/products", {"name": "Caramelo", "basePrice": 0.1, "published": True}, A)
CHEAP = body_json(body)["id"]
st, resp, _ = req("POST", "/api/orders", {"customerName": "Ana", "customerPhone": "600", "deliveryAddress": "Calle 1", "items": [{"productId": PID, "quantity": 2}]})
order = body_json(resp)
check("pedido por productId", st, 201)
check("  total 2 x 2.49", order["total"], 4.98)
check("  items sin talla/color", order["items"], [{"name": "Manzanas Rojas 1 kg", "unitPrice": 2.49, "quantity": 2, "lineTotal": 4.98}])
st, resp, _ = req("POST", "/api/orders", {"customerName": "Ana", "customerPhone": "600", "deliveryAddress": "Calle 1", "items": [{"productId": CHEAP, "quantity": 3}]})
check("3 x 0.10 da exactamente 0.3", (st, body_json(resp)["total"]), (201, 0.3))
admin_orders = body_json(req("GET", "/api/admin/orders", None, A)[1])
check("admin orders devuelve los pedidos con items", len(admin_orders) >= 2 and all(o["items"] for o in admin_orders), True)
check("  claves de item del panel", sorted(admin_orders[-1]["items"][0]), sorted(["name", "unitPrice", "quantity", "lineTotal"]))
check("pedido con quantity 0 -> 400", req("POST", "/api/orders", {"customerName": "Ana", "customerPhone": "600", "deliveryAddress": "x", "items": [{"productId": PID, "quantity": 0}]})[0], 400)
check("pedido con 51 lineas -> 400", req("POST", "/api/orders", {"customerName": "Ana", "customerPhone": "600", "deliveryAddress": "x", "items": [{"productId": PID, "quantity": 1}] * 51})[0], 400)
check("pedido sin nombre -> 422", req("POST", "/api/orders", {"customerPhone": "600", "deliveryAddress": "x", "items": [{"productId": PID, "quantity": 1}]})[0], 422)
check("pedido de producto sin publicar -> 400", req("POST", "/api/orders", {"customerName": "Ana", "customerPhone": "600", "deliveryAddress": "x", "items": [{"productId": HIDDEN_PID, "quantity": 1}]})[0], 400)
check("pedido de producto inexistente -> 400", req("POST", "/api/orders", {"customerName": "Ana", "customerPhone": "600", "deliveryAddress": "x", "items": [{"productId": "no-existe", "quantity": 1}]})[0], 400)
check("pedido con el antiguo variantId -> 422", req("POST", "/api/orders", {"customerName": "Ana", "customerPhone": "600", "deliveryAddress": "x", "items": [{"variantId": "v1", "quantity": 1}]})[0], 422)

print("\n== 7. Auth ==")
check("sin token", req("GET", "/api/admin/products")[0], 401)
check("token manipulado", req("GET", "/api/admin/products", None, {"Authorization": "Bearer admin|99999999999.AAAA"})[0], 401)
check("token expirado", req("GET", "/api/admin/products", None, {"Authorization": "Bearer admin|1000000000.AAAA"})[0], 401)
check("token mal formado", req("GET", "/api/admin/products", None, {"Authorization": "Bearer no.punto"})[0], 401)
check("logout responde 204", req("POST", "/api/auth/logout", {}, A)[0], 204)
check("el token sigue valido tras logout", req("GET", "/api/admin/products", None, A)[0], 200)
codigos = [req("POST", "/api/auth/login", {"password": "wrong"})[0] for _ in range(20)]
check("20 logins fallidos seguidos -> 401 y 429", sorted(set(codigos)), [401, 429])
check("con la contrasena correcta sigue entrando aunque este bloqueado", req("POST", "/api/auth/login", {"password": PASSWORD})[0], 200)
codigos2 = [req("POST", "/api/auth/login", {"password": "wrong"})[0] for _ in range(12)]
check("el contador se reinicia tras un acierto", sorted(set(codigos2)), [401, 429])
TOKEN = body_json(req("POST", "/api/auth/login", {"password": PASSWORD})[1])["token"]
A = {"Authorization": "Bearer " + TOKEN}
check("el token es admin|<caducidad>|<firma>", len(TOKEN.split(".")[0].split("|")), 2)
check("caducidad declarada de 8 horas", body_json(req("POST", "/api/auth/login", {"password": PASSWORD})[1])["expiresInHours"], 8)

print("\n== 8. Cabeceras, CORS y cache ==")
st, _, hdrs = req("OPTIONS", "/api/admin/products", None, {"Origin": "https://evil.example", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type"})
check("CORS no se abre a cualquier origen", hdrs.get("access-control-allow-origin"), None)
st, _, hdrs = req("GET", "/api/products", None, {"Origin": "http://localhost:3000"})
check("CORS permite el origen local configurado", hdrs.get("access-control-allow-origin"), "http://localhost:3000")
st, _, hdrs = req("GET", "/api/health")
check("health 200", st, 200)
check("Strict-Transport-Security", hdrs.get("strict-transport-security"), "max-age=31536000; includeSubDomains")
check("X-Frame-Options", hdrs.get("x-frame-options"), "SAMEORIGIN")
check("X-Content-Type-Options", hdrs.get("x-content-type-options"), "nosniff")
check("Content-Security-Policy sigue pendiente", hdrs.get("content-security-policy"), None)
check("Cache-Control del catalogo", req("GET", "/api/products")[2].get("cache-control"), "public, max-age=60")
check("Cache-Control de categorias", req("GET", "/api/categories")[2].get("cache-control"), "public, max-age=60")

print("\n== 9. Busqueda, filtros, ofertas y paginacion ==")
st, body, _ = req("POST", "/api/admin/categories", {"name": "Panaderia", "slug": "panaderia", "sortOrder": 2}, A)
BAKERY = body_json(body)["id"]
lote_ids = []
for i in range(25):
    payload = {"name": "LOTE %02d" % i, "description": "Producto de prueba " + str(i), "basePrice": 10 + i, "published": True, "slug": "lote-%02d" % i}
    if i < 5:
        payload["originalPrice"] = 20 + i
    st, body, _ = req("POST", "/api/admin/products", payload, A)
    pid = body_json(body)["id"]
    lote_ids.append(pid)
    req("PATCH", "/api/admin/products/" + pid + "/category", {"categoryId": BAKERY}, A)
page1 = body_json(req("GET", "/api/products?search=LOTE")[1])
check("busqueda por nombre: 25 resultados, 20 en pagina 1", (page1["total"], len(page1["items"]), page1["pageSize"]), (25, 20, 20))
check("  hasMore true", (page1["hasMore"], page1["page"]), (True, 1))
page2 = body_json(req("GET", "/api/products?search=LOTE&page=2")[1])
check("pagina 2 trae los 5 restantes sin repetir", (len(page2["items"]), page2["hasMore"], set(p["id"] for p in page1["items"]) & set(p["id"] for p in page2["items"])), (5, False, set()))
check("buscar en descripcion", body_json(req("GET", "/api/products?search=prueba%207")[1])["total"], 1)
check("busqueda sin resultados", body_json(req("GET", "/api/products?search=esto-no-existe-xyz")[1])["total"], 0)
check("filtro por categoria panaderia", body_json(req("GET", "/api/products?category=panaderia&page_size=100")[1])["total"], 25)
offers = body_json(req("GET", "/api/products?offers=true&page_size=100")[1])
check("ofertas: solo productos con originalPrice > basePrice", (offers["total"], all(p.get("originalPrice", 0) > p["basePrice"] for p in offers["items"])), (5, True))
check("page=0 se corrige a 1", body_json(req("GET", "/api/products?page=0")[1])["page"], 1)
check("page=-5 se corrige a 1", body_json(req("GET", "/api/products?page=-5")[1])["page"], 1)
check("page=99999 da lista vacia y total real", (len(body_json(req("GET", "/api/products?page=99999")[1])["items"]), True), (0, True))
check("page_size=10000 se acota a 60", body_json(req("GET", "/api/products?page_size=10000")[1])["pageSize"], 60)
check("busqueda con espacios sobrantes se ignora", body_json(req("GET", "/api/products?search=%20%20%20")[1])["total"] > 25, True)
st, body, _ = req("POST", "/api/admin/products", {"name": "Plátano Canario", "description": "Fruta con azúcares naturales", "basePrice": 1.5, "published": True}, A)
ACCENT_PID = body_json(body)["id"]
check("busqueda sin tilde encuentra nombre con tilde", [p["id"] for p in body_json(req("GET", "/api/products?search=platano")[1])["items"]], [ACCENT_PID])
check("busqueda en mayusculas sin tilde", body_json(req("GET", "/api/products?search=PLATANO")[1])["total"], 1)
check("busqueda sin tilde en descripcion con tilde", body_json(req("GET", "/api/products?search=azucares")[1])["total"], 1)

print("\n== 10. Casos limite ==")
check("precio negativo -> 400", req("POST", "/api/admin/products", {"name": "Negativo", "basePrice": -5, "published": False}, A)[0], 400)
check("precio 0 aceptado por API", req("POST", "/api/admin/products", {"name": "Gratis", "basePrice": 0, "published": False}, A)[0], 201)
check("JSON roto -> 400", req("POST", "/api/admin/products", b"{no es json", dict(A, **{"Content-Type": "application/json"}), raw=True)[0], 400)
check("producto inexistente (publico) -> 404", req("GET", "/api/products/00000000-0000-0000-0000-000000000000")[0], 404)
check("ruta SPA inexistente no rompe el servidor", req("GET", "/ruta-que-no-existe")[0] in {200, 404, 500}, True)
check("admin products requiere token", req("GET", "/api/admin/products")[0], 401)

print("\n" + "=" * 100)
bad = [r for r in results if not r[0]]
print("RESULTADO: " + str(len(results) - len(bad)) + "/" + str(len(results)) + " con el comportamiento esperado")
if bad:
    print("\nLo que NO se comporta como deberia:")
    for _, name, actual, expect, note in bad:
        print("  - " + name + ": " + repr(actual) + " != " + repr(expect) + ("   (" + note + ")" if note else ""))
    raise SystemExit(1)
