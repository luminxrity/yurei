import os
import io
import time
import base64
import hashlib
import asyncio
import logging
import requests
from datetime import datetime, timezone
from urllib.parse import urlparse
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorGridFSBucket
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

log = logging.getLogger("yurei.ai3d")
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
# Fal Universal Key supports queue inference through Emergent proxy, not Platform APIs.
PROXY = os.environ.get("INTEGRATION_PROXY_URL", "https://integrations.emergentagent.com").rstrip("/")
CONTROL_BASE = f"{PROXY}/api/v1/fal"
QUEUE_BASE = f"{CONTROL_BASE}/queue"
TRELLIS = "fal-ai/trellis-2"
RIGGING = "fal-ai/meshy/rigging"
RUNWAY_ACTION = 117  # Meshy "Red_Carpet_Walk"
IMAGE_MODEL = "gemini-3.1-flash-image-preview"


class AIError(Exception):
    pass


def _headers(extra=None):
    h = {"Authorization": f"Bearer {EMERGENT_LLM_KEY}", "Content-Type": "application/json"}
    jid = os.environ.get("job_id")
    if jid:
        h["X-App-ID"] = jid
        h["X-Job-ID"] = jid
    if os.environ.get("run_id"):
        h["X-Environment-ID"] = os.environ["run_id"]
    if extra:
        h.update(extra)
    return h


def _trusted(url):
    c, q = urlparse(url), urlparse(QUEUE_BASE)
    if c.scheme != q.scheme or c.netloc != q.netloc or not c.path.startswith(q.path.rstrip("/") + "/"):
        raise AIError("URL de file non fiable")
    return url


def _get(url, deadline, timeout=30):
    delay = 1
    for i in range(5):
        try:
            return requests.get(url, headers=_headers(), timeout=min(timeout, max(1, deadline - time.monotonic())))
        except (requests.ConnectTimeout, requests.ReadTimeout, requests.ConnectionError):
            if i == 4 or time.monotonic() + delay > deadline:
                raise AIError("Réseau indisponible pendant la génération")
            time.sleep(delay)
            delay *= 2


def run_fal(endpoint, payload, timeout_s=900):
    r = requests.post(f"{CONTROL_BASE}/proxy", headers=_headers({"X-Fal-Target-Url": f"https://queue.fal.run/{endpoint}"}), json=payload, timeout=60)
    if r.status_code == 402:
        raise AIError("Crédits Universal Key insuffisants")
    if r.status_code >= 400:
        raise AIError(f"Génération refusée ({r.status_code}) : {r.text[:200]}")
    sub = r.json()
    status_url, response_url = _trusted(sub["status_url"]), _trusted(sub["response_url"])
    deadline = time.monotonic() + timeout_s
    while time.monotonic() < deadline:
        s = _get(status_url, deadline)
        s.raise_for_status()
        st = (s.json().get("status") or "").upper()
        if st in ("COMPLETED", "OK"):
            res = _get(response_url, deadline, 60)
            if res.status_code >= 400:
                raise AIError(f"Échec de génération : {res.text[:200]}")
            return res.json()
        if st in ("FAILED", "CANCELLED", "CANCELED", "ERROR"):
            raise AIError(f"Échec de génération : {st}")
        time.sleep(3)
    raise AIError("Délai de génération dépassé")


def download(url, limit=80 * 1024 * 1024):
    r = requests.get(url, timeout=120)
    r.raise_for_status()
    if len(r.content) > limit:
        raise AIError("Fichier généré trop lourd")
    return r.content


class Files:
    def __init__(self, db):
        self.fs = AsyncIOMotorGridFSBucket(db, bucket_name="files")

    async def put(self, data: bytes, name: str, ctype: str) -> str:
        fid = await self.fs.upload_from_stream(name, io.BytesIO(data), metadata={"type": ctype, "at": datetime.now(timezone.utc).isoformat()})
        return f"/api/files/{fid}"

    async def get(self, fid: str):
        stream = await self.fs.open_download_stream(ObjectId(fid))
        return await stream.read(), (stream.metadata or {}).get("type", "application/octet-stream")


def absolute(origin: str, path: str) -> str:
    return path if path.startswith("http") else f"{origin.rstrip('/')}{path}"


async def garment_glb(image_url: str) -> bytes:
    out = await asyncio.to_thread(run_fal, TRELLIS, {"image_url": image_url, "texture_size": 2048, "decimation_target": 120000, "resolution": 1024})
    return await asyncio.to_thread(download, out["model_glb"]["url"])


SKIN_WORDS = {"#f1d3bf": "very fair", "#e0b394": "fair", "#c99a7a": "light tan", "#9c6b4e": "medium brown", "#6b4532": "brown", "#3f281d": "deep dark"}
HAIR_WORDS = {"court": "short", "long": "long straight", "queue": "long hair tied in a ponytail", "rase": "buzz-cut shaved"}
HAIR_COLORS = {"#1b1512": "black", "#4a2f1f": "dark brown", "#8a5a34": "chestnut", "#d8b67a": "blond", "#e9e4dc": "platinum white", "#7a1f2b": "dark red"}


def avatar_prompt(avatar: dict, pieces: list) -> str:
    who = "man" if avatar.get("gender") == "homme" else "woman"
    desc = "; ".join(f"{p['name']} in {p['color']} ({p['description']})" for p in pieces)
    shoes = "" if any(p["slot"] == "bottom" for p in pieces) else " plain charcoal trousers,"
    return (
        f"Photorealistic full-body fashion studio photo of a {who} model with {SKIN_WORDS.get(avatar.get('skin'), 'natural')} skin and "
        f"{HAIR_COLORS.get(avatar.get('hair_color'), 'dark')} {HAIR_WORDS.get(avatar.get('hair'), 'short')} hair. "
        f"The model wears EXACTLY the garments shown in the reference images, reproducing their cut, colour, logos and details faithfully: {desc}.{shoes} white sneakers. "
        "Pose: standing straight, facing the camera, neutral A-pose with arms slightly away from the body, legs slightly apart, whole body visible from head to shoes, centered. "
        "Plain light grey seamless background, soft even lighting, no shadows on the background, no text, no other people, sharp details."
    )


async def look_image(avatar: dict, pieces: list, refs: list) -> bytes:
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"look-{time.time()}", system_message="You create photorealistic fashion photos.")
    chat.with_model("gemini", IMAGE_MODEL).with_params(modalities=["image", "text"])
    msg = UserMessage(text=avatar_prompt(avatar, pieces), file_contents=[ImageContent(base64.b64encode(b).decode()) for b in refs])
    _, images = await chat.send_message_multimodal_response(msg)
    if not images:
        raise AIError("Aucune image générée")
    return base64.b64decode(images[0]["data"])


async def rig_look(model_url: str, female: bool) -> dict:
    out = await asyncio.to_thread(run_fal, RIGGING, {
        "model_url": model_url, "enable_animation": True, "animation_action_id": RUNWAY_ACTION,
        "skeleton_template": "mixamo", "height_meters": 1.68 if female else 1.8,
    })
    walk = (out.get("basic_animations") or {}).get("walking_glb") or {}
    anim = out.get("animation_glb") or out.get("rigged_character_glb") or {}
    if not anim.get("url"):
        raise AIError("Riggage impossible")
    return {"anim": await asyncio.to_thread(download, anim["url"]), "walk": await asyncio.to_thread(download, walk["url"]) if walk.get("url") else None}


def look_key(avatar: dict, collection: str, colorway: str, slugs: list) -> str:
    raw = "|".join([collection, colorway, avatar.get("gender", ""), avatar.get("skin", ""), avatar.get("hair", ""), avatar.get("hair_color", ""), *sorted(slugs)])
    return hashlib.sha1(raw.encode()).hexdigest()
