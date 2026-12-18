from dotenv import load_dotenv
from pathlib import Path
load_dotenv(Path(__file__).parent / ".env")

import os
import uuid
import asyncio
import base64
import logging
import bcrypt
import jwt
import stripe
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Any, Dict
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, UploadFile, File
from fastapi.responses import Response as RawResponse
from starlette.middleware.cors import CORSMiddleware
from sqlite_docstore import SQLiteDocumentStore
from pydantic import BaseModel, Field, field_validator
from seed_data import COLLECTIONS, LOOKS, OLD_SEED_COVERS, PRODUCTS
import ai3d

db = SQLiteDocumentStore(os.environ.get("SQLITE_PATH", "yurei.db"))
stripe.api_key = os.environ["STRIPE_SECRET_KEY"]
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
JWT_ALG = "HS256"
CORS_ORIGINS = [origin.strip() for origin in os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if origin.strip()]

app = FastAPI(openapi_url="/api/openapi.json", docs_url="/api/docs", redoc_url=None)
api = APIRouter(prefix="/api")
log = logging.getLogger("yurei")

TIERS = [
    {"key": "echo", "name": "Écho", "min": 0, "discount": 0, "early": False, "mult": 1.0},
    {"key": "ombre", "name": "Ombre", "min": 500, "discount": 3, "early": False, "mult": 1.0},
    {"key": "spectre", "name": "Spectre", "min": 1500, "discount": 5, "early": True, "mult": 1.0},
    {"key": "legende", "name": "Légende", "min": 4000, "discount": 10, "early": True, "mult": 1.5},
]


def now():
    return datetime.now(timezone.utc)


def tier_for(points: int):
    t = TIERS[0]
    for x in TIERS:
        if points >= x["min"]:
            t = x
    return t


# ---------- auth ----------
def hash_pw(p): return bcrypt.hashpw(p.encode("utf-8"), bcrypt.gensalt()).decode()
def check_pw(p, h):
    try:
        return bcrypt.checkpw(p.encode("utf-8")[:72], h.encode())
    except (ValueError, TypeError):
        return False


def make_token(uid, kind, delta):
    return jwt.encode({"sub": uid, "type": kind, "exp": now() + delta}, os.environ["JWT_SECRET"], algorithm=JWT_ALG)


def set_cookies(resp: Response, uid: str):
    access = make_token(uid, "access", timedelta(days=1))
    resp.set_cookie("access_token", access, httponly=True, secure=True, samesite="none", max_age=86400, path="/")
    resp.set_cookie("refresh_token", make_token(uid, "refresh", timedelta(days=7)), httponly=True, secure=True, samesite="none", max_age=604800, path="/")
    return access


CARD_RULES = {"color": {"albatre": 0, "pierre": 0, "graphite": 500, "anthracite": 1500},
              "finish": {"mat": 0, "satine": 1500, "gaufre": 4000}}
CARD_LEGACY = {"nuit": "albatre", "violet": "pierre", "glace": "graphite", "encre": "anthracite",
               "bordeaux": "anthracite", "lueur": "satine", "holo": "gaufre"}
DEFAULT_CARD = {"color": "albatre", "finish": "mat"}


def norm_card(c) -> dict:
    c = c or {}
    out = {}
    for k, rules in CARD_RULES.items():
        v = CARD_LEGACY.get(c.get(k), c.get(k))
        out[k] = v if v in rules else DEFAULT_CARD[k]
    return out


def public_user(u: dict) -> dict:
    u = {k: v for k, v in u.items() if k not in ("_id", "password_hash", "avatar")}
    t = tier_for(u.get("points", 0))
    nxt = next((x for x in TIERS if x["min"] > u.get("points", 0)), None)
    u["tier"] = t
    u["next_tier"] = nxt
    u["card"] = norm_card(u.get("card"))
    return u


async def current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    h = request.headers.get("Authorization", "")
    if h.startswith("Bearer "):
        token = h[7:]
    if not token:
        raise HTTPException(401, "Non connecté")
    try:
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALG])
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Session expirée")
    if payload.get("type") != "access":
        raise HTTPException(401, "Jeton invalide")
    u = await db.users.find_one({"id": payload["sub"]})
    if not u:
        raise HTTPException(401, "Utilisateur introuvable")
    return u


async def optional_user(request: Request) -> Optional[dict]:
    try:
        return await current_user(request)
    except HTTPException:
        return None


async def admin_user(u: dict = Depends(current_user)) -> dict:
    if u.get("role") != "admin":
        raise HTTPException(403, "Accès admin requis")
    return u


class RegisterIn(BaseModel):
    pseudo: str = Field(min_length=2, max_length=30)
    email: str
    password: str = Field(min_length=10, max_length=72)

    @field_validator("password")
    @classmethod
    def password_must_fit_bcrypt(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Le mot de passe ne doit pas dépasser 72 octets UTF-8.")
        return value


class LoginIn(BaseModel):
    email: str
    password: str


async def next_member_number():
    r = await db.counters.find_one_and_update({"_id": "member"}, {"$inc": {"n": 1}}, upsert=True, return_document=True)
    return str(r["n"]).zfill(4)


def new_user_doc(email, pseudo, password, role, number):
    return {"id": str(uuid.uuid4()), "email": email, "pseudo": pseudo, "password_hash": hash_pw(password),
            "role": role, "member_number": number, "points": 0, "created_at": now().isoformat(),
            "sizes": {"top": "", "bottom": "", "chest": "", "fit": "Oversize"},
            "card": dict(DEFAULT_CARD),
            "wishlist": [], "wardrobe": [], "badges": []}


@api.post("/auth/register")
async def register(body: RegisterIn, response: Response):
    email = body.email.strip().lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Cet email est déjà utilisé")
    u = new_user_doc(email, body.pseudo.strip(), body.password, "client", await next_member_number())
    await db.users.insert_one(u)
    token = set_cookies(response, u["id"])
    return {"user": public_user(u), "token": token}


@api.post("/auth/login")
async def login(body: LoginIn, request: Request, response: Response):
    email = body.email.strip().lower()
    ident = f"{request.client.host if request.client else 'x'}:{email}"
    att = await db.login_attempts.find_one({"identifier": ident})
    if att and att.get("count", 0) >= 5 and att.get("until") and datetime.fromisoformat(att["until"]) > now():
        raise HTTPException(429, "Trop de tentatives. Réessayez dans 15 minutes.")
    u = await db.users.find_one({"email": email})
    if not u or not check_pw(body.password, u["password_hash"]):
        await db.login_attempts.update_one({"identifier": ident}, {"$inc": {"count": 1}, "$set": {"until": (now() + timedelta(minutes=15)).isoformat()}}, upsert=True)
        raise HTTPException(401, "Email ou mot de passe incorrect")
    await db.login_attempts.delete_many({"identifier": ident})
    token = set_cookies(response, u["id"])
    return {"user": public_user(u), "token": token}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/", secure=True, samesite="none")
    response.delete_cookie("refresh_token", path="/", secure=True, samesite="none")
    return {"ok": True}


@api.get("/auth/me")
async def me(u: dict = Depends(current_user)):
    return public_user(u)


# ---------- profile ----------
class ProfileIn(BaseModel):
    pseudo: Optional[str] = None
    sizes: Optional[Dict[str, str]] = None
    card: Optional[Dict[str, str]] = None


@api.put("/me/profile")
async def update_profile(body: ProfileIn, u: dict = Depends(current_user)):
    upd = {}
    if body.pseudo:
        upd["pseudo"] = body.pseudo.strip()[:30]
    if body.sizes is not None:
        upd["sizes"] = {k: str(body.sizes.get(k, ""))[:20] for k in ("top", "bottom", "chest", "fit")}
    if body.card is not None:
        card = {}
        cur = norm_card(u.get("card"))
        for k, rules in CARD_RULES.items():
            v = body.card.get(k) or cur[k]
            v = CARD_LEGACY.get(v, v)
            if v not in rules or rules[v] > u.get("points", 0) and u.get("role") != "admin":
                raise HTTPException(403, "Option de carte non débloquée pour votre rang")
            card[k] = v
        upd["card"] = card
    if upd:
        await db.users.update_one({"id": u["id"]}, {"$set": upd})
    return public_user(await db.users.find_one({"id": u["id"]}))


@api.post("/me/wishlist/{slug}")
async def toggle_wish(slug: str, u: dict = Depends(current_user)):
    wl = u.get("wishlist", [])
    wl = [s for s in wl if s != slug] if slug in wl else wl + [slug]
    await db.users.update_one({"id": u["id"]}, {"$set": {"wishlist": wl}})
    return {"wishlist": wl}


@api.get("/me/orders")
async def my_orders(u: dict = Depends(current_user)):
    return await db.payment_transactions.find({"user_id": u["id"], "payment_status": "paid"}, {"_id": 0}).sort("created_at", -1).to_list(100)


# ---------- catalog ----------
def can_early(u):
    return bool(u) and (u.get("role") == "admin" or tier_for(u.get("points", 0))["early"])


@api.get("/catalog")
async def catalog(u: Optional[dict] = Depends(optional_user)):
    is_admin = bool(u) and u.get("role") == "admin"
    q = {} if is_admin else {"status": {"$ne": "hidden"}}
    cols = await db.collections.find(q, {"_id": 0}).sort("order", 1).to_list(200)
    visible = {c["slug"] for c in cols}
    prods = await db.products.find({"collection": {"$in": list(visible)}}, {"_id": 0}).sort("order", 1).to_list(1000)
    return {"collections": cols, "products": prods, "can_early": can_early(u), "tiers": TIERS}


@api.get("/lookbook")
async def lookbook(u: Optional[dict] = Depends(optional_user)):
    is_admin = bool(u) and u.get("role") == "admin"
    cols = {c["slug"]: c for c in await db.collections.find({} if is_admin else {"status": {"$ne": "hidden"}}, {"_id": 0}).to_list(200)}
    prods = {p["slug"]: p for p in await db.products.find({"collection": {"$in": list(cols)}}, {"_id": 0, "slug": 1, "name": 1, "price": 1}).to_list(1000)}
    looks = await db.looks.find({"collection": {"$in": list(cols)}}, {"_id": 0}).to_list(100)
    looks.sort(key=lambda lk: (cols[lk["collection"]].get("order", 0), lk.get("order", 0)))
    out = []
    for lk in looks:
        c = cols[lk["collection"]]
        pieces = [{**pc, "name": prods[pc["slug"]]["name"], "price": prods[pc["slug"]]["price"]} for pc in lk["pieces"] if pc["slug"] in prods]
        out.append({**lk, "pieces": pieces, "collection": {k: c.get(k) for k in ("slug", "code", "name", "status")}})
    return {"looks": out}


def _hd(v):
    if isinstance(v, str) and v.startswith("/assets/legacy/"):
        return v.replace("/assets/legacy/", "/assets/legacy-hd/", 1)
    if isinstance(v, dict):
        return {k: _hd(x) for k, x in v.items()}
    if isinstance(v, list):
        return [_hd(x) for x in v]
    return v


async def migrate_phase3():
    # HD packshots: only seed paths are switched (admin uploads never start with /assets/legacy/)
    async for p in db.products.find({}, {"_id": 0}):
        new = _hd(p)
        if new != p:
            await db.products.replace_one({"slug": p["slug"]}, new)
    for c in COLLECTIONS:
        await db.collections.update_one({"slug": c["slug"], "cover": {"$in": OLD_SEED_COVERS + [""]}}, {"$set": {"cover": c["cover"]}})
    await db.looks.create_index("n", unique=True)
    for lk in LOOKS:
        await db.looks.update_one({"n": lk["n"]}, {"$setOnInsert": lk}, upsert=True)


@api.get("/products/{slug}")
async def product(slug: str):
    p = await db.products.find_one({"slug": slug}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Pièce introuvable")
    col = await db.collections.find_one({"slug": p["collection"]}, {"_id": 0})
    if not col or col.get("status") == "hidden":
        raise HTTPException(404, "Pièce introuvable")
    return {"product": p, "collection": col}


from pydantic import BaseModel, Field, field_validator

class SupportRequestIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=254)
    order_number: str = Field(default="", max_length=80)
    topic: str = Field(pattern="^(order|refund|return|defect|other)$")
    message: str = Field(min_length=10, max_length=4000)

    @field_validator("name", "email", "order_number", "message")
    @classmethod
    def trim_text(cls, value: str) -> str:
        return value.strip()

@api.get("/admin/support/requests")\nasync def admin_support_requests(_: dict = Depends(admin_user)):\n    return await db.support_tickets.find({}, {"_id": 0, "client_ip": 0}).sort("created_at", -1).to_list(200)\n\n\n@api.post("/support/requests")
async def create_support_request(body: SupportRequestIn, request: Request, u: Optional[dict] = Depends(optional_user)):
    email = body.email.strip().lower()
    if "@" not in email or "." not in email.rsplit("@", 1)[-1]:
        raise HTTPException(400, "Adresse e-mail invalide")
    reference = "YR-" + uuid.uuid4().hex[:8].upper()
    await db.support_tickets.insert_one({
        "reference": reference,
        "user_id": u["id"] if u else None,
        "name": body.name,
        "email": email,
        "order_number": body.order_number,
        "topic": body.topic,
        "message": body.message,
        "status": "received",
        "created_at": now().isoformat(),
        "client_ip": request.client.host if request.client else None,
    })
    log.info("Support request %s received (%s)", reference, body.topic)
    return {"ok": True, "reference": reference, "message": "Votre demande a bien été enregistrée."}


# ---------- checkout ----------
class CartItem(BaseModel):
    slug: str
    colorway: str
    size: str
    qty: int = Field(1, ge=1, le=10)


class CheckoutIn(BaseModel):
    items: List[CartItem]
    origin_url: str


@api.post("/checkout")
async def checkout(body: CheckoutIn, u: dict = Depends(current_user)):
    if not body.items:
        raise HTTPException(400, "Panier vide")
    tier = tier_for(u.get("points", 0))
    early = can_early(u)
    lines, items, total = [], [], 0.0
    for it in body.items:
        p = await db.products.find_one({"slug": it.slug}, {"_id": 0})
        if not p:
            raise HTTPException(400, f"Pièce introuvable : {it.slug}")
        col = await db.collections.find_one({"slug": p["collection"]}, {"_id": 0}) or {}
        if not p.get("available", True) or col.get("status") in ("coming_soon", "hidden"):
            raise HTTPException(400, f"{p['name']} n'est pas disponible")
        if (p.get("early_access") or col.get("status") == "early_access") and not early:
            raise HTTPException(403, f"{p['name']} est en accès anticipé (rang Spectre et plus)")
        cwy = next((c for c in p["colorways"] if c["key"] == it.colorway), p["colorways"][0])
        unit = round(float(p["price"]) * (100 - tier["discount"]) / 100, 2)
        total += unit * it.qty
        items.append({"slug": p["slug"], "name": p["name"], "kind": p.get("kind", ""), "colorway": cwy["key"], "colorway_label": cwy["label"], "size": it.size, "qty": it.qty, "unit": unit, "drop": col.get("code", "")})
        lines.append({"quantity": it.qty, "price_data": {"currency": "eur", "unit_amount": int(round(unit * 100)),
                      "product_data": {"name": f"{p['name']} · {cwy['label']} · {it.size}"}}})
    free_shipping_bundle = any(i.get("kind") == "tee" for i in items) and any(i.get("kind") == "cap" for i in items)\n    base = dict(line_items=lines, mode="payment",
                success_url=f"{body.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
                cancel_url=f"{body.origin_url}/payment/cancel", metadata={"user_id": u["id"], "free_shipping_bundle": "true" if free_shipping_bundle else "false"})
    # En mode de test local, ne contacte jamais l'API Stripe et ne crée aucun vrai paiement.
    # L'URL simulée permet de tester le flux checkout sans clé Stripe ni accès réseau.
    if os.environ.get("YUREI_TEST_MODE") == "1":
        session_id = f"cs_test_local_{uuid.uuid4().hex}"
        checkout_url = f"https://checkout.stripe.com/c/pay/{session_id}"
    else:
        try:
            session = stripe.checkout.Session.create(**base, automatic_tax={"enabled": True}, billing_address_collection="required")
        except stripe.error.StripeError as e:
            log.warning("automatic tax unavailable, fallback: %s", e)
            session = stripe.checkout.Session.create(**base)
        session_id = session.id
        checkout_url = session.url

    await db.payment_transactions.insert_one({
        "session_id": session_id, "user_id": u["id"], "items": items, "amount": round(total, 2), "currency": "eur", "free_shipping_bundle": free_shipping_bundle,
        "discount": tier["discount"], "status": "initiated", "payment_status": "pending", "rewarded": False,
        "created_at": now().isoformat(), "updated_at": now().isoformat()})
    return {"checkout_url": checkout_url, "session_id": session_id, "free_shipping_bundle": free_shipping_bundle}


async def mark_paid(session_id: str, extra: dict):
    await db.payment_transactions.update_one({"session_id": session_id, "payment_status": {"$ne": "paid"}},
                                             {"$set": {"status": "completed", "payment_status": "paid", "updated_at": now().isoformat(), **extra}})
    tx = await db.payment_transactions.find_one_and_update({"session_id": session_id, "payment_status": "paid", "rewarded": False}, {"$set": {"rewarded": True}})
    if not tx:
        return
    u = await db.users.find_one({"id": tx["user_id"]})
    if not u:
        return
    pts = int(tx["amount"] * 10 * tier_for(u.get("points", 0))["mult"])
    wardrobe = [{"slug": i["slug"], "colorway": i["colorway"], "size": i["size"], "date": now().isoformat()} for i in tx["items"]]
    badges = sorted({i["drop"] for i in tx["items"] if i.get("drop")})
    await db.users.update_one({"id": u["id"]}, {"$inc": {"points": pts}, "$push": {"wardrobe": {"$each": wardrobe}}, "$addToSet": {"badges": {"$each": badges}}})


@api.get("/payments/status/{session_id}")
async def pay_status(session_id: str):
    rec = await db.payment_transactions.find_one({"session_id": session_id})
    if not rec:
        raise HTTPException(404, "Transaction introuvable")
    if rec.get("payment_status") != "paid":
        try:
            s = stripe.checkout.Session.retrieve(session_id)
            if s.payment_status == "paid" or s.status == "complete":
                await mark_paid(session_id, {"stripe_payment_intent_id": s.payment_intent})
                rec = await db.payment_transactions.find_one({"session_id": session_id})
        except stripe.error.StripeError:
            pass
    return {"session_id": rec["session_id"], "status": rec["status"], "payment_status": rec["payment_status"]}


@api.post("/stripe/webhook")
async def stripe_webhook(request: Request):
    payload = await request.body()
    try:
        event = stripe.Webhook.construct_event(payload, request.headers.get("stripe-signature", ""), STRIPE_WEBHOOK_SECRET)
    except (stripe.error.SignatureVerificationError, ValueError):
        raise HTTPException(400, "Invalid signature")
    obj, t = event["data"]["object"], event["type"]
    if t in ("checkout.session.completed", "checkout.session.async_payment_succeeded") and obj.get("payment_status") == "paid":
        await mark_paid(obj["id"], {"stripe_payment_intent_id": obj.get("payment_intent")})
    elif t in ("checkout.session.expired", "checkout.session.async_payment_failed"):
        await db.payment_transactions.update_one({"session_id": obj["id"], "payment_status": {"$ne": "paid"}}, {"$set": {"status": "failed", "payment_status": "failed"}})
    return {"status": "ok"}


# ---------- admin ----------
class CollectionIn(BaseModel):
    slug: str
    code: str = ""
    name: str
    tagline: str = ""
    description: str = ""
    status: str = "available"
    order: int = 0
    cover: str = ""
    accent: str = "#7a1f2b"


class ProductIn(BaseModel):
    slug: str
    name: str
    collection: str
    category: str = ""
    kind: str = "tee"
    price: float
    description: str = ""
    sizes: List[str] = []
    size_kind: str = "top"
    colorways: List[Dict[str, Any]] = []
    available: bool = True
    early_access: bool = False
    order: int = 0
    style: str = "plain"
    logo_place: str = "left"


STATUSES = {"available", "early_access", "coming_soon", "hidden"}
KINDS = {"hoodie", "crew", "tee", "jacket", "cargo", "jogger", "beanie", "cap", "mitts"}


@api.post("/admin/collections")
async def upsert_collection(body: CollectionIn, _: dict = Depends(admin_user)):
    if body.status not in STATUSES:
        raise HTTPException(400, "Statut invalide")
    await db.collections.update_one({"slug": body.slug}, {"$set": body.model_dump()}, upsert=True)
    return body.model_dump()


@api.delete("/admin/collections/{slug}")
async def delete_collection(slug: str, _: dict = Depends(admin_user)):
    if await db.products.count_documents({"collection": slug}):
        raise HTTPException(400, "Retirez d'abord les pièces de cette collection")
    await db.collections.delete_one({"slug": slug})
    return {"ok": True}


@api.post("/admin/products")
async def upsert_product(body: ProductIn, _: dict = Depends(admin_user)):
    if body.kind not in KINDS:
        raise HTTPException(400, "Type de modèle 3D invalide")
    if not await db.collections.find_one({"slug": body.collection}):
        raise HTTPException(400, "Collection inconnue")
    if not body.colorways:
        raise HTTPException(400, "Ajoutez au moins un coloris")
    await db.products.update_one({"slug": body.slug}, {"$set": body.model_dump()}, upsert=True)
    return body.model_dump()


@api.delete("/admin/products/{slug}")
async def delete_product(slug: str, _: dict = Depends(admin_user)):
    await db.products.delete_one({"slug": slug})
    return {"ok": True}


@api.post("/admin/media")
async def upload_media(file: UploadFile = File(...), _: dict = Depends(admin_user)):
    data = await file.read()
    if len(data) > 4 * 1024 * 1024:
        raise HTTPException(400, "Image trop lourde (4 Mo max)")
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(400, "Fichier image requis")
    mid = uuid.uuid4().hex
    await db.media.insert_one({"id": mid, "type": file.content_type, "data": base64.b64encode(data).decode(), "created_at": now().isoformat()})
    return {"url": f"/api/media/{mid}"}


@api.get("/media/{mid}")
async def get_media(mid: str):
    m = await db.media.find_one({"id": mid})
    if not m:
        raise HTTPException(404, "Introuvable")
    return RawResponse(base64.b64decode(m["data"]), media_type=m["type"], headers={"Cache-Control": "public, max-age=31536000"})


@api.get("/admin/stats")
async def stats(_: dict = Depends(admin_user)):
    paid = await db.payment_transactions.find({"payment_status": "paid"}, {"_id": 0, "amount": 1}).to_list(10000)
    return {"members": await db.users.count_documents({"role": "client"}), "orders": len(paid),
            "revenue": round(sum(p["amount"] for p in paid), 2)}


@api.get("/")
async def root():
    return {"ok": True}


# ---------- 3D files & AI generation ----------
files = ai3d.Files(db)
TASKS = set()


def spawn(coro):
    t = asyncio.create_task(coro)
    TASKS.add(t)
    t.add_done_callback(TASKS.discard)


@api.get("/files/{fid}")
async def get_file(fid: str):
    try:
        data, ctype = await files.get(fid)
    except Exception:
        raise HTTPException(404, "Introuvable")
    return RawResponse(data, media_type=ctype, headers={"Cache-Control": "public, max-age=31536000"})


@api.post("/admin/files")
async def upload_glb(file: UploadFile = File(...), _: dict = Depends(admin_user)):
    data = await file.read()
    if not (file.filename or "").lower().endswith(".glb") or data[:4] != b"glTF":
        raise HTTPException(400, "Fichier .glb requis")
    if len(data) > 60 * 1024 * 1024:
        raise HTTPException(400, "Fichier trop lourd (60 Mo max)")
    return {"url": await files.put(data, file.filename, "model/gltf-binary")}


class Gen3DIn(BaseModel):
    colorway: str
    origin_url: str


async def set_model3d(slug, key, value):
    await db.products.update_one({"slug": slug}, {"$set": {"colorways.$[c].model3d": value}}, array_filters=[{"c.key": key}])


async def gen_garment_task(slug, key, image_url):
    try:
        glb = await ai3d.garment_glb(image_url)
        url = await files.put(glb, f"{slug}-{key}.glb", "model/gltf-binary")
        await set_model3d(slug, key, {"status": "draft", "url": url, "at": now().isoformat()})
    except Exception as e:
        log.exception("garment 3d failed")
        await set_model3d(slug, key, {"status": "error", "error": str(e)[:200]})


@api.post("/admin/products/{slug}/generate3d")
async def generate3d(slug: str, body: Gen3DIn, _: dict = Depends(admin_user)):
    p = await db.products.find_one({"slug": slug}, {"_id": 0})
    cw = next((c for c in (p or {}).get("colorways", []) if c["key"] == body.colorway), None)
    if not cw:
        raise HTTPException(404, "Coloris introuvable")
    front = (cw.get("images") or {}).get("front")
    if not front:
        raise HTTPException(400, "Ajoutez d'abord une photo de face")
    if (cw.get("model3d") or {}).get("status") == "generating":
        raise HTTPException(409, "Génération déjà en cours")
    await set_model3d(slug, body.colorway, {"status": "generating", "at": now().isoformat()})
    spawn(gen_garment_task(slug, body.colorway, ai3d.absolute(body.origin_url, front)))
    return {"status": "generating"}


class Model3DAction(BaseModel):
    colorway: str
    action: str
    url: Optional[str] = None


@api.post("/admin/products/{slug}/model3d")
async def model3d_action(slug: str, body: Model3DAction, _: dict = Depends(admin_user)):
    p = await db.products.find_one({"slug": slug}, {"_id": 0})
    cw = next((c for c in (p or {}).get("colorways", []) if c["key"] == body.colorway), None)
    if not cw:
        raise HTTPException(404, "Coloris introuvable")
    m = cw.get("model3d") or {}
    if body.action == "publish" and m.get("url"):
        m["status"] = "published"
    elif body.action == "upload" and body.url:
        m = {"status": "published", "url": body.url, "at": now().isoformat()}
    elif body.action == "remove":
        m = None
    else:
        raise HTTPException(400, "Action invalide")
    await set_model3d(slug, body.colorway, m)
    return {"model3d": m}


class BatchIn(BaseModel):
    origin_url: str


async def batch_task(origin, uid):
    sem = asyncio.Semaphore(2)
    prods = await db.products.find({}, {"_id": 0}).to_list(1000)

    async def garment(p, cw):
        async with sem:
            front = (cw.get("images") or {}).get("front")
            await set_model3d(p["slug"], cw["key"], {"status": "generating", "at": now().isoformat()})
            await gen_garment_task(p["slug"], cw["key"], ai3d.absolute(origin, front))

    jobs = [garment(p, cw) for p in prods for cw in p["colorways"]
            if (cw.get("images") or {}).get("front") and (cw.get("model3d") or {}).get("status") not in ("draft", "published", "generating")]
    await asyncio.gather(*jobs, return_exceptions=True)



@api.post("/admin/generate-all")
async def generate_all(body: BatchIn, u: dict = Depends(admin_user)):
    spawn(batch_task(body.origin_url, u["id"]))
    return {"status": "started"}


@api.get("/admin/generation-status")
async def generation_status(_: dict = Depends(admin_user)):
    prods = await db.products.find({}, {"_id": 0, "colorways.model3d": 1}).to_list(1000)
    g = {}
    for p in prods:
        for cw in p["colorways"]:
            s = (cw.get("model3d") or {}).get("status", "none")
            g[s] = g.get(s, 0) + 1
    return {"garments": g}


app.include_router(api)
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_credentials=True, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], allow_headers=["Authorization", "Content-Type", "Stripe-Signature"])


@app.on_event("startup")
async def startup():
    jwt_secret = os.environ.get("JWT_SECRET", "")
    if len(jwt_secret.encode("utf-8")) < 32:
        raise RuntimeError("JWT_SECRET must contain at least 32 bytes. Configure a strong secret before starting YUREI.")
    if not CORS_ORIGINS:
        raise RuntimeError("CORS_ORIGINS must contain at least one trusted frontend origin.")
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.collections.create_index("slug", unique=True)
    await db.products.create_index("slug", unique=True)
    if not await db.meta.find_one({"_id": "seeded_v1"}):
        for c in COLLECTIONS:
            await db.collections.update_one({"slug": c["slug"]}, {"$setOnInsert": c}, upsert=True)
        for p in PRODUCTS:
            await db.products.update_one({"slug": p["slug"]}, {"$setOnInsert": p}, upsert=True)
        await db.meta.insert_one({"_id": "seeded_v1"})
    await migrate_phase3()
    email = os.environ["ADMIN_EMAIL"].lower()
    if not await db.users.find_one({"email": email}):
        await db.users.insert_one(new_user_doc(email, "YUREI", os.environ["ADMIN_PASSWORD"], "admin", "0000"))

    # Comptes de démonstration réservés aux tests locaux : jamais créés en production.
    if os.environ.get("YUREI_TEST_MODE") == "1":
        test_accounts = [
            ("client@yurei.fr", "Client2026!", "Client test", 500, {"color": "graphite", "finish": "mat"}),
            ("legacy@yurei.fr", "Legacy2026!", "Legacy test", 4000, {"color": "anthracite", "finish": "gaufre"}),
        ]
        for test_email, password, pseudo, points, card in test_accounts:
            user = await db.users.find_one({"email": test_email})
            if user:
                await db.users.update_one(
                    {"id": user["id"]},
                    {"$set": {"password_hash": hash_pw(password), "points": points, "card": card, "role": "client"}},
                )
            else:
                user = new_user_doc(test_email, pseudo, password, "client", await next_member_number())
                user.update({"points": points, "card": card})
                await db.users.insert_one(user)
        # Évite qu'un essai précédent bloque les connexions de test.
        await db.login_attempts.delete_many({})
    async for u in db.users.find({}, {"_id": 0, "id": 1, "card": 1}):
        if u.get("card") != norm_card(u.get("card")):
            await db.users.update_one({"id": u["id"]}, {"$set": {"card": norm_card(u.get("card"))}})


@app.on_event("shutdown")
async def shutdown():
    await db.close()
