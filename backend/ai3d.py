import os
import base64
import uuid
import time
import asyncio
import logging
import requests
from datetime import datetime, timezone
from urllib.parse import urlparse

log = logging.getLogger("yurei.ai3d")
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
# Fal Universal Key supports queue inference through Emergent proxy, not Platform APIs.
PROXY = os.environ.get("INTEGRATION_PROXY_URL", "https://integrations.emergentagent.com").rstrip("/")
CONTROL_BASE = f"{PROXY}/api/v1/fal"
QUEUE_BASE = f"{CONTROL_BASE}/queue"
TRELLIS = "fal-ai/trellis-2"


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
    """Store generated garment files in SQLite instead of MongoDB GridFS."""

    def __init__(self, db):
        self.collection = db.fs_files

    async def put(self, data: bytes, name: str, ctype: str) -> str:
        fid = uuid.uuid4().hex
        await self.collection.insert_one({
            "id": fid,
            "name": name,
            "data": base64.b64encode(data).decode("ascii"),
            "metadata": {"type": ctype, "at": datetime.now(timezone.utc).isoformat()},
        })
        return f"/api/files/{fid}"

    async def get(self, fid: str):
        record = await self.collection.find_one({"id": fid})
        if not record:
            raise FileNotFoundError(fid)
        return base64.b64decode(record["data"]), (record.get("metadata") or {}).get("type", "application/octet-stream")


def absolute(origin: str, path: str) -> str:
    return path if path.startswith("http") else f"{origin.rstrip('/')}{path}"


async def garment_glb(image_url: str) -> bytes:
    out = await asyncio.to_thread(run_fal, TRELLIS, {"image_url": image_url, "texture_size": 2048, "decimation_target": 120000, "resolution": 1024})
    return await asyncio.to_thread(download, out["model_glb"]["url"])
