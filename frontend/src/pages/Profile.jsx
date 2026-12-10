import React, { useEffect, useState } from "react";
import { Navigate, useSearchParams, Link } from "react-router-dom";
import { toast } from "sonner";
import Card3D, { CARD_COLORS, CARD_FINISHES, normCard } from "../components/Card3D";
import LookStage from "../components/LookStage";
import { useApp } from "../lib/store";
import { api, errMsg, eur, pickColorway, mediaUrl } from "../lib/api";

const TABS = [["carte", "Carte"], ["avatar", "Avatar 3D"], ["tailles", "Tailles"], ["garde-robe", "Garde-robe"], ["commandes", "Commandes"]];
const SKINS = ["#f1d3bf", "#e0b394", "#c99a7a", "#9c6b4e", "#6b4532", "#3f281d"];
const HAIRS = [["court", "Court"], ["long", "Long"], ["queue", "Queue"], ["rase", "Rasé"]];
const HAIR_COLORS = ["#1b1512", "#4a2f1f", "#8a5a34", "#d8b67a", "#e9e4dc", "#7a1f2b"];

const Opt = ({ on, onClick, children, locked, testid }) => (
  <button onClick={onClick} disabled={locked} className="chip disabled:opacity-35" data-on={on} data-locked={!!locked} data-testid={testid}>
    {children}
  </button>
);

function useSave() {
  const { setUser } = useApp();
  return async (body, msg = "Enregistré") => {
    try {
      const { data } = await api.put("/me/profile", body);
      setUser(data);
      toast.success(msg);
    } catch (e) { toast.error(errMsg(e)); }
  };
}

function CardTab({ user }) {
  const save = useSave();
  const [card, setCard] = useState(normCard(user.card));
  const pts = user.role === "admin" ? 99999 : user.points;
  const group = (title, map, key) => (
    <div>
      <div className="label mb-3 text-ink-2">{title}</div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(map).map(([k, v]) => (
          <Opt key={k} on={card[key] === k} locked={v.min > pts} onClick={() => setCard({ ...card, [key]: k })} testid={`card-${key}-${k}`}>{v.label}</Opt>
        ))}
      </div>
    </div>
  );
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-[520px]"><Card3D data={{ ...user, card }} /></div>
      <div className="space-y-7">
        <div className="bg-stone p-7">
          <div className="label text-ink">Rang actuel</div>
          <div className="mt-3 font-display text-4xl font-light" data-testid="profile-tier">{user.tier?.name}</div>
          <div className="mt-2 text-sm text-ink">{user.points.toLocaleString("fr-FR")} points{user.next_tier ? ` · encore ${(user.next_tier.min - user.points).toLocaleString("fr-FR")} pour ${user.next_tier.name}` : " · rang maximum"}</div>
        </div>
        {group("Couleur", CARD_COLORS, "color")}
        {group("Finition", CARD_FINISHES, "finish")}
        <button className="btn-primary" onClick={() => save({ card }, "Carte mise à jour")} data-testid="card-save-btn">Enregistrer ma carte</button>
      </div>
    </div>
  );
}

function AvatarTab({ user }) {
  const { refreshUser } = useApp();
  const [av, setAv] = useState(user.avatar);
  const [look, setLook] = useState(null);
  const [busy, setBusy] = useState("");
  const load = async () => {
    try { const { data } = await api.get("/me/avatar/look"); setLook(data); } catch { /* none */ }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (look?.status !== "running") return undefined;
    const t = setTimeout(load, 6000);
    return () => clearTimeout(t);
  }, [look]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = (patch) => { setAv({ ...av, ...patch }); setLook(null); };
  const run = async (path, label) => {
    setBusy(label);
    try {
      const { data } = await api.post(path, { avatar: av, origin_url: window.location.origin });
      setLook(data);
      if (path.endsWith("validate")) { refreshUser(); toast.success("Création de votre avatar 3D lancée"); }
    } catch (e) { toast.error(errMsg(e)); }
    setBusy("");
  };
  const STEP = { start: "Préparation", photo: "Photo", model: "Modèle 3D réaliste", rig: "Animation" };
  return (
    <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
      <div className="stage-bg relative h-[560px] overflow-hidden sm:h-[640px]">
        <LookStage className="absolute inset-0" look={look} walkIn={false} playKey={look?.key} fallbackImg="/assets/brand/hero-pierre.webp" imgPos="object-[78%_0%]" testid="profile-avatar-3d"
          note={busy === "preview" ? "Création de l'aperçu photo (20 s)…" : look?.status === "running" ? `${STEP[look.step] || "En cours"}… (2 à 4 min)` : look?.status === "preview" ? "Aperçu photo — validez pour créer la 3D" : look?.status === "error" ? "Échec, réessayez" : !look?.image && look?.status !== "ready" ? "Exemple — lancez votre aperçu" : null} />
        {look?.status === "ready" && <span className="label pointer-events-none absolute bottom-5 left-5 bg-bone px-2 py-1 text-ink">Glissez pour pivoter</span>}
      </div>
      <div className="space-y-7">
        <p className="text-[15px] leading-relaxed text-ink-2">Votre avatar est photo-réaliste et porte l'Édition Essential. Choisissez vos réglages, regardez l'aperçu photo, puis validez pour créer sa version 3D. Ensuite, il défile avec chaque collection.</p>
        <div>
          <div className="label mb-3 text-ink-2">Morphologie</div>
          <div className="flex gap-2">{[["femme", "Femme"], ["homme", "Homme"]].map(([k, l]) => <Opt key={k} on={av.gender === k} onClick={() => change({ gender: k })} testid={`avatar-gender-${k}`}>{l}</Opt>)}</div>
        </div>
        <div>
          <div className="label mb-3 text-ink-2">Teint</div>
          <div className="flex flex-wrap gap-3">{SKINS.map((c) => <button key={c} onClick={() => change({ skin: c })} className={`h-8 w-8 border border-line ${av.skin === c ? "outline outline-1 outline-offset-[3px] outline-ink" : ""}`} style={{ background: c }} data-testid={`avatar-skin-${c.slice(1)}`} />)}</div>
        </div>
        <div>
          <div className="label mb-3 text-ink-2">Coiffure</div>
          <div className="flex flex-wrap gap-2">{HAIRS.map(([k, l]) => <Opt key={k} on={av.hair === k} onClick={() => change({ hair: k })} testid={`avatar-hair-${k}`}>{l}</Opt>)}</div>
        </div>
        <div>
          <div className="label mb-3 text-ink-2">Couleur de cheveux</div>
          <div className="flex flex-wrap gap-3">{HAIR_COLORS.map((c) => <button key={c} onClick={() => change({ hair_color: c })} className={`h-8 w-8 border border-line ${av.hair_color === c ? "outline outline-1 outline-offset-[3px] outline-ink" : ""}`} style={{ background: c }} data-testid={`avatar-haircolor-${c.slice(1)}`} />)}</div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn-ghost" disabled={!!busy || look?.status === "running"} onClick={() => run("/me/avatar/preview", "preview")} data-testid="avatar-preview-btn">{busy === "preview" ? "Aperçu en cours…" : "Voir l'aperçu photo"}</button>
          <button className="btn-primary" disabled={!!busy || !look?.image || look?.status === "running" || look?.status === "ready"} onClick={() => run("/me/avatar/validate", "validate")} data-testid="avatar-validate-btn">Valider et créer en 3D</button>
        </div>
      </div>
    </div>
  );
}

function SizesTab({ user }) {
  const save = useSave();
  const [s, setS] = useState(user.sizes || {});
  const chips = (k, list) => <div className="flex flex-wrap gap-2">{list.map((v) => <Opt key={v} on={s[k] === v} onClick={() => setS({ ...s, [k]: v })} testid={`size-${k}-${v}`}>{v}</Opt>)}</div>;
  return (
    <div className="max-w-2xl space-y-8">
      <div><div className="label mb-3 text-ink-2">Haut</div>{chips("top", ["XS", "S", "M", "L", "XL", "XXL"])}</div>
      <div><div className="label mb-3 text-ink-2">Pantalon</div>{chips("bottom", ["28", "30", "32", "34", "36"])}</div>
      <label className="block max-w-xs"><span className="label mb-3 block text-ink-2">Tour de poitrine</span><input className="field" value={s.chest || ""} placeholder="98 cm" onChange={(e) => setS({ ...s, chest: e.target.value })} data-testid="size-chest-input" /></label>
      <div><div className="label mb-3 text-ink-2">Coupe préférée</div>{chips("fit", ["Ajustée", "Regular", "Oversize"])}</div>
      <button className="btn-primary" onClick={() => save({ sizes: s }, "Tailles enregistrées")} data-testid="sizes-save-btn">Enregistrer mes tailles</button>
    </div>
  );
}

function WardrobeTab({ user }) {
  const { catalog } = useApp();
  const row = (title, slugs, tag) => (
    <div>
      <div className="label mb-4 text-ink-2">{title}</div>
      {slugs.length === 0 ? <p className="text-sm text-ink-2">Rien pour l'instant. <Link to="/shop" className="text-ink underline underline-offset-4">Explorer les collections</Link></p> : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {slugs.map((sl, i) => {
            const p = catalog.products.find((x) => x.slug === sl.slug || x.slug === sl);
            if (!p) return null;
            const cw = pickColorway(p, sl.colorway);
            return (
              <Link key={`${p.slug}-${i}`} to={`/produit/${p.slug}?c=${cw?.key}`} className="group block" data-testid={`wardrobe-${tag}-${p.slug}`}>
                <div className="aspect-[3/4] overflow-hidden bg-stone">{cw?.images?.front && <img src={mediaUrl(cw.images.front)} alt={p.name} className="ease-slow h-full w-full object-contain p-[8%] group-hover:scale-[1.03]" />}</div>
                <div className="pt-3"><div className="text-[11px] text-ink-2">{tag === "owned" ? `Acheté · ${sl.size}` : "Wishlist"}</div><div className="truncate text-sm">{p.name}</div></div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
  return (
    <div className="space-y-12">
      {row("Pièces achetées", user.wardrobe || [], "owned")}
      {row("Wishlist", user.wishlist || [], "wish")}
      <div>
        <div className="label mb-4 text-ink-2">Badges</div>
        <div className="flex flex-wrap gap-3">{(user.badges || []).length ? user.badges.map((b) => <span key={b} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.08em] text-ink">{b}</span>) : <span className="text-sm text-ink-2">Votre premier achat gravera votre premier badge.</span>}</div>
      </div>
    </div>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api.get("/me/orders").then((r) => setOrders(Array.isArray(r.data) ? r.data : [])).catch(() => setOrders([])); }, []);
  if (!orders) return null;
  if (!orders.length) return <p className="text-ink-2" data-testid="orders-empty">Aucune commande pour le moment.</p>;
  return (
    <div className="space-y-4">
      {orders.map((o) => (
        <div key={o.session_id} className="border-t border-line py-6" data-testid="order-row">
          <div className="flex justify-between"><span className="label text-ink-2">{new Date(o.created_at).toLocaleDateString("fr-FR")}</span><span className="text-lg text-ink">{eur(o.amount)}</span></div>
          <div className="mt-3 text-sm text-ink">{o.items.map((i) => `${i.name} · ${i.colorway_label} · ${i.size} ×${i.qty}`).join(" — ")}</div>
        </div>
      ))}
    </div>
  );
}

export default function Profile() {
  const { user, logout } = useApp();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") || "carte";
  if (user === null) return <div className="min-h-screen" />;
  if (!user) return <Navigate to="/connexion" replace />;
  const C = { carte: CardTab, avatar: AvatarTab, tailles: SizesTab, "garde-robe": WardrobeTab, commandes: OrdersTab }[tab] || CardTab;
  return (
    <div className="mx-auto max-w-[1320px] px-5 pb-[100px] pt-[80px] sm:px-10 lg:pb-[140px] lg:pt-[100px]" data-testid="profile-page">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="label text-ink-2">Membre N° {user.member_number}</div>
          <h1 className="mt-4 font-display text-5xl font-light sm:text-6xl">{user.pseudo}</h1>
        </div>
        <button className="btn-ghost" onClick={logout} data-testid="logout-btn">Déconnexion</button>
      </div>
      <div className="mt-14 flex gap-8 overflow-x-auto border-b border-line">
        {TABS.map(([k, l]) => <button key={k} className="tab -mb-px pb-4" data-on={tab === k} onClick={() => setSp({ tab: k })} data-testid={`profile-tab-${k}`}>{l}</button>)}
      </div>
      <div className="mt-16"><C user={user} /></div>
    </div>
  );
}
