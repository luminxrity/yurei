# Phase 3: packshot background removal (rembg, isnet) + looks to webp
import glob, os
import numpy as np
from PIL import Image
from rembg import new_session, remove

RAW = "/root/p3/raw"
HD = "/app/frontend/public/assets/legacy-hd"
LOOKS = "/app/frontend/public/assets/looks"
sess = new_session("isnet-general-use")
for f in sorted(glob.glob(f"{RAW}/*-front.jpg") + glob.glob(f"{RAW}/*-back.jpg")):
    name = os.path.basename(f)[:-4]
    im = Image.open(f).convert("RGB")
    rgb = np.asarray(im).astype(np.float32) / 255
    bg = np.median(np.concatenate([rgb[:20, :20].reshape(-1, 3), rgb[:20, -20:].reshape(-1, 3), rgb[-20:, :20].reshape(-1, 3), rgb[-20:, -20:].reshape(-1, 3)]), 0)
    a = np.asarray(remove(im, session=sess, only_mask=True)).astype(np.float32) / 255
    a = np.clip((a - 0.08) / 0.84, 0, 1)
    # de-halo: un-mix the stone background from semi-transparent edge pixels
    k = np.maximum(a, 0.05)[..., None]
    rgb = np.where(a[..., None] < 0.98, np.clip((rgb - (1 - k) * bg) / k, 0, 1), rgb)
    out = Image.fromarray(np.dstack([rgb, a]).__mul__(255).astype(np.uint8), "RGBA")
    out = out.crop(out.getbbox())
    out.thumbnail((1200, 1500))
    out.save(f"{HD}/{name}.webp", "WEBP", quality=88)
    print(name, out.size)
for f in glob.glob(f"{RAW}/look-*.jpg"):
    name = os.path.basename(f)[5:-4]
    Image.open(f).convert("RGB").save(f"{LOOKS}/{name}.webp", "WEBP", quality=88)
    print(name)
