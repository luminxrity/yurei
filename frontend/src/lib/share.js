import { mediaUrl } from "./api";

const loadImg = (src) => new Promise((res, rej) => {
  const i = new Image();
  i.crossOrigin = "anonymous";
  i.onload = () => res(i);
  i.onerror = rej;
  i.src = src;
});

export async function shareLook(stageEl, { title, code, pieces, pseudo }) {
  const gl = document.querySelector("canvas");
  if (!gl || !stageEl) throw new Error("Vue 3D introuvable");
  const r = stageEl.getBoundingClientRect();
  const sx = gl.width / gl.clientWidth;
  const W = 1080;
  const H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#F9F8F6";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#F0EEE9";
  g.fillRect(60, 220, W - 120, 1270);
  const crop = { x: r.left * sx, y: r.top * sx, w: r.width * sx, h: r.height * sx };
  const scale = Math.min((W - 120) / crop.w, 1270 / crop.h);
  const dw = crop.w * scale;
  const dh = crop.h * scale;
  g.drawImage(gl, crop.x, crop.y, crop.w, crop.h, (W - dw) / 2, 220 + (1270 - dh) / 2, dw, dh);
  const logo = await loadImg("/assets/brand/logo-yurei-anthracite.png");
  g.drawImage(logo, W / 2 - 110, 64, 220, 105);
  g.textAlign = "center";
  if ("letterSpacing" in g) g.letterSpacing = "4px";
  g.fillStyle = "#6E6D6A";
  g.font = "400 26px 'Inter', sans-serif";
  g.fillText(`${code} · LOOK`, W / 2, 1580);
  if ("letterSpacing" in g) g.letterSpacing = "0px";
  g.fillStyle = "#1A1A1A";
  g.font = "300 100px 'Cormorant Garamond', serif";
  g.fillText(title, W / 2, 1690);
  g.fillStyle = "#6E6D6A";
  g.font = "300 28px 'Inter', sans-serif";
  g.fillText(pieces.join("  ·  ").slice(0, 70), W / 2, 1760);
  if ("letterSpacing" in g) g.letterSpacing = "4px";
  g.fillStyle = "#1A1A1A";
  g.font = "400 24px 'Inter', sans-serif";
  g.fillText(pseudo ? `PORTÉ PAR ${pseudo.toUpperCase()}` : "YUREI", W / 2, 1850);
  const blob = await new Promise((res) => c.toBlob(res, "image/png"));
  const file = new File([blob], `yurei-look-${code}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: `YUREI · ${title}` });
    return "shared";
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}

export const fileUrl = mediaUrl;
