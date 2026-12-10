# Prepare garment photo textures (edge-dilated) + silhouette row tables for the prototype avatar.
# Run: python3 /app/tools/avatar/photos.py
import json
import sys
import numpy as np
from PIL import Image, ImageFilter

SRC = "/app/frontend/public/assets/essential"
V2 = "--v2" in sys.argv
OUT = "/app/frontend/public/assets/avatar2/tex" if V2 else "/app/frontend/public/assets/avatar/tex"
PIECES = {"pull": ["face", "dos", "profil"], "cargo": ["face", "dos", "profil"]}
COLORS = ["noir", "blanc"]
ROWS = 160


def push_pull(rgb, a):
    levels = []
    c, w = rgb * a[..., None], a.copy()
    while min(w.shape) > 4:
        levels.append((c, w))
        h2, w2 = w.shape[0] // 2, w.shape[1] // 2
        c = c[: h2 * 2, : w2 * 2].reshape(h2, 2, w2, 2, 3).sum((1, 3))
        w = w[: h2 * 2, : w2 * 2].reshape(h2, 2, w2, 2).sum((1, 3))
    col = c / np.maximum(w, 1e-6)[..., None]
    for c, w in reversed(levels):
        up = np.repeat(np.repeat(col, 2, 0), 2, 1)
        up = np.pad(up, ((0, w.shape[0] - up.shape[0]), (0, w.shape[1] - up.shape[1]), (0, 0)), mode="edge")
        own = c / np.maximum(w, 1e-6)[..., None]
        k = np.clip(w, 0, 1)[..., None]
        col = own * k + up * (1 - k)
    return col


def flatten(rgb, mask, keep, side=False, k=1.0):
    # compress baked low/mid-frequency shading (folds) while keeping seams, pockets and logos
    img = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    x = np.asarray(img).astype(np.float32) / 255
    lum = x @ np.array([0.299, 0.587, 0.114], np.float32)
    L = Image.fromarray((lum * 255).astype(np.uint8))
    base = np.asarray(L.filter(ImageFilter.GaussianBlur(14))).astype(np.float32) / 255
    fine = np.asarray(L.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    mean = np.median(lum[mask]) if mask.any() else lum.mean()
    detail = fine - base
    thr = ((0.035 if side else 0.08) if mean > 0.5 else 0.035) * k
    t = np.clip((np.abs(detail) - thr) / (thr * 1.5), 0, 1) if keep < 0.5 else np.ones_like(detail)
    t = t * t * (3 - 2 * t)
    t = np.asarray(Image.fromarray((t * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32) / 255
    new = mean + keep * (base - mean) + 0.9 * detail * t
    ratio = (new + 0.02) / (lum + 0.02)
    return np.clip(x * ratio[..., None], 0, 1)


def runs(row, thr=0.5, min_len=0.01):
    m = row > thr
    out, start = [], None
    for i, v in enumerate(np.append(m, False)):
        if v and start is None:
            start = i
        if not v and start is not None:
            if (i - start) / len(row) >= min_len:
                out.append([round(start / len(row), 4), round(i / len(row), 4)])
            start = None
    return out


KEEP_BOX = {
    "cargo-blanc-face": [(0.64, 0.78, 0.22, 0.32), (0.42, 0.6, 0.0, 0.24)],
    "cargo-blanc-dos": [(0.52, 0.7, 0.128, 0.165)],
    "cargo-noir-face": [(0.7, 0.82, 0.19, 0.29), (0.42, 0.6, 0.0, 0.22)],
    "cargo-noir-dos": [(0.52, 0.7, 0.115, 0.15)],
}


def box_blur(x, r):
    for axis in (0, 1):
        pad = [(r + 1, r), (0, 0)] if axis == 0 else [(0, 0), (r + 1, r)]
        c = np.cumsum(np.pad(x, pad, mode="edge"), axis=axis)
        x = (np.take(c, range(2 * r + 1, c.shape[axis]), axis=axis) - np.take(c, range(0, c.shape[axis] - 2 * r - 1), axis=axis)) / (2 * r + 1)
    return x


def clean_strokes(rgb, alpha, name):
    # v3: inpaint zips / pocket outlines / hem marks; keep the logo (and drawstrings) boxes; leave a 25% ghost as a subtle seam
    L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    base = box_blur(box_blur(box_blur(L, 4), 4), 4)
    d = L - base
    lim = 0.045 if L[alpha > 0.5].mean() > 0.5 else 0.075
    H, W = L.shape
    lim = np.where(np.arange(H)[:, None] > 0.84 * H, lim * 0.55, lim)
    S = (np.abs(d) > lim).astype(np.uint8) * 255
    S = np.asarray(Image.fromarray(S).filter(ImageFilter.MaxFilter(7))) > 0
    for x0, x1, y0, y1 in KEEP_BOX.get(name, []):
        S[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = False
    S &= alpha > 0.5
    filled = push_pull(rgb, ((alpha > 0.5) & ~S).astype(np.float32))
    filled = np.stack([box_blur(box_blur(filled[..., c], 6), 6) for c in range(3)], -1)
    ghost = np.clip(d, -0.1, 0)[..., None] * 0.2
    return np.where(S[..., None], filled + ghost, rgb)


def main():
    manifest = {}
    for piece, views in PIECES.items():
        for color in COLORS:
            for view in views:
                name = f"{piece}-{color}-{view}"
                im = Image.open(f"{SRC}/{name}.webp").convert("RGBA")
                s = 1024 / max(im.size)
                if s < 1:
                    im = im.resize((round(im.size[0] * s), round(im.size[1] * s)), Image.LANCZOS)
                arr = np.asarray(im).astype(np.float32) / 255
                a = arr[..., 3]
                rgb = push_pull(arr[..., :3], (a > 0.5).astype(np.float32))
                if V2:
                    rgb = flatten(rgb, a > 0.5, 0.0 if piece == "cargo" else 0.3, view == "profil", 1.0)
                    if piece == "cargo":
                        rgb = clean_strokes(rgb, a, name)
                Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(f"{OUT}/{name}.webp", "WEBP", quality=86)
                H = a.shape[0]
                ys = np.where(a.max(1) > 0.5)[0]
                table = [runs(a[min(H - 1, int((r + 0.5) / ROWS * H))]) for r in range(ROWS)]
                manifest[name] = {"w": im.size[0], "h": im.size[1], "top": round(ys[0] / H, 4), "bottom": round(ys[-1] / H, 4), "rows": table}
                print(name, im.size, manifest[name]["top"], manifest[name]["bottom"])
    json.dump(manifest, open(f"{OUT}/manifest.json", "w"), separators=(",", ":"))


if __name__ == "__main__":
    import os
    os.makedirs(OUT, exist_ok=True)
    main()
