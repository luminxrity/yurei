import axios from "axios";

const BASE = process.env.REACT_APP_BACKEND_URL || "";

export const api = axios.create({ baseURL: `${BASE}/api`, withCredentials: true });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("yurei_token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

export const mediaUrl = (u) => (u && u.startsWith("/api/") ? `${BASE}${u}` : u || "");

export function errMsg(e) {
  const d = e?.response?.data?.detail;
  if (d == null) return e?.message || "Une erreur est survenue.";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x?.msg || "").join(" ");
  return String(d?.msg || d);
}

export const eur = (n) => `${Number(n ?? 0).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`;

export const SLOT = { hoodie: "top", crew: "top", tee: "top", jacket: "top", cargo: "bottom", jogger: "bottom", beanie: "head", cap: "head", mitts: "hands" };
export const SLOT_LABEL = { top: "Haut", bottom: "Bas", head: "Tête", hands: "Mains" };
const TOP_RANK = { jacket: 0, hoodie: 1, crew: 2, tee: 3 };

export const pickColorway = (p, key) => p?.colorways?.find((c) => c.key === key) || p?.colorways?.[0];

export function outfitFrom(products, colorKey, overrides = {}) {
  const o = {};
  const sorted = [...products].sort((a, b) => (TOP_RANK[a.kind] ?? 9) - (TOP_RANK[b.kind] ?? 9));
  sorted.forEach((p) => {
    const s = SLOT[p.kind];
    if (s && !o[s]) o[s] = { product: p, colorway: pickColorway(p, colorKey) };
  });
  Object.entries(overrides).forEach(([s, p]) => {
    if (p) o[s] = { product: p, colorway: pickColorway(p, colorKey) };
  });
  return o;
}

export const DEFAULT_AVATAR = { gender: "femme", skin: "#c99a7a", hair: "long", hair_color: "#1b1512" };

export const STATUS_LABEL = { available: "Disponible", early_access: "Accès anticipé", coming_soon: "Bientôt", hidden: "Masquée" };
