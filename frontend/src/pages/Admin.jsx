import React, { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";
import { Switch } from "../components/ui/switch";
import { GarmentModel, glbOf } from "../components/ProductCard";
import { Stage3D } from "../three/Stage3D";
import { useApp } from "../lib/store";
import { api, errMsg, eur, SLOT, STATUS_LABEL, mediaUrl, pickColorway } from "../lib/api";

const KINDS = [["hoodie", "Hoodie"], ["crew", "Pull / Crewneck"], ["tee", "T-shirt"], ["jacket", "Veste zippée"], ["cargo", "Cargo"], ["jogger", "Jogging large"], ["beanie", "Bonnet"], ["cap", "Casquette"], ["mitts", "Mitaines"]];
const STYLES = [["plain", "Uni"], ["stripes", "Bandes YUREI"], ["seams", "Surpiqûres contrastées"], ["bicolor", "Bicolore"]];
const LOGOS = [["left", "Poitrine gauche"], ["center", "Centre"], ["back", "Dos"], ["left+back", "Poitrine + dos"], ["none", "Aucun"]];
const SIZES = { top: "XS,S,M,L,XL,XXL", bottom: "28,30,32,34,36", one: "TU" };

const F = ({ label, children }) => <label className="block"><span className="label mb-2 block text-ink-2">{label}</span>{children}</label>;
const slugify = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function upload(file) {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await api.post("/admin/media", fd);
  return data.url;
}

const ImageInput = ({ value, onChange, testid }) => (
  <div className="flex items-center gap-3">
    <div className="h-16 w-14 shrink-0 overflow-hidden border border-line bg-stone">{value && <img src={mediaUrl(value)} alt="" className="h-full w-full object-contain" />}</div>
    <input className="field !py-2 text-xs" value={value || ""} placeholder="URL de l'image" onChange={(e) => onChange(e.target.value)} data-testid={`${testid}-url`} />
    <label className="chip cursor-pointer whitespace-nowrap">Importer
      <input type="file" accept="image/*" className="hidden" data-testid={`${testid}-file`} onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { onChange(await upload(f)); toast.success("Image importée"); } catch (er) { toast.error(errMsg(er)); } }} />
    </label>
  </div>
);

const useTopScroll = () => {
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: "start" }); }, []);
  return ref;
};

const EMPTY_COL = { slug: "", code: "", name: "", tagline: "", description: "", status: "coming_soon", order: 10, cover: "", accent: "#7a1f2b" };

function CollectionEditor({ initial, onDone }) {
  const [c, setC] = useState(initial);
  const isNew = !initial.slug;
  const set = (k) => (e) => setC({ ...c, [k]: e.target.value });
  const ref = useTopScroll();
  const save = async () => {
    try {
      await api.post("/admin/collections", { ...c, slug: c.slug || slugify(c.name), order: Number(c.order) || 0 });
      toast.success("Collection enregistrée");
      onDone();
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <div ref={ref} className="panel scroll-mt-28 space-y-5 p-6" data-testid="collection-editor">
      <div className="flex justify-between"><h3 className="font-display text-3xl">{isNew ? "Nouvelle collection" : c.name}</h3><button className="label text-ink-2 hover:text-ink" onClick={() => onDone(false)} data-testid="collection-editor-close">Fermer</button></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <F label="Nom"><input className="field" value={c.name} onChange={set("name")} data-testid="col-name-input" /></F>
        <F label="Code (ex. D05)"><input className="field" value={c.code} onChange={set("code")} data-testid="col-code-input" /></F>
        <F label="Ordre d'affichage"><input className="field" type="number" value={c.order} onChange={set("order")} data-testid="col-order-input" /></F>
      </div>
      <F label="Accroche"><input className="field" value={c.tagline} onChange={set("tagline")} data-testid="col-tagline-input" /></F>
      <F label="Description"><textarea className="field min-h-[90px]" value={c.description} onChange={set("description")} data-testid="col-description-input" /></F>
      <F label="Statut">
        <div className="flex flex-wrap gap-2">{Object.entries(STATUS_LABEL).map(([k, l]) => <button key={k} type="button" className="chip" data-on={c.status === k} onClick={() => setC({ ...c, status: k })} data-testid={`col-status-${k}`}>{l}</button>)}</div>
      </F>
      <F label="Visuel de couverture"><ImageInput value={c.cover} onChange={(v) => setC({ ...c, cover: v })} testid="col-cover" /></F>
      <button className="btn-primary" onClick={save} data-testid="col-save-btn">Enregistrer</button>
    </div>
  );
}

const M3D_LABEL = { generating: "Génération en cours (1 à 3 min)…", draft: "Brouillon à valider", published: "Publié sur le site", error: "Échec" };

function Model3DControls({ slug, cw, onChange, onPreview, i }) {
  const m = cw.model3d;
  useEffect(() => {
    if (m?.status !== "generating") return undefined;
    const t = setInterval(async () => {
      try {
        const { data } = await api.get(`/products/${slug}`);
        const fresh = data.product.colorways.find((x) => x.key === cw.key)?.model3d;
        if (fresh?.status !== "generating") { onChange(fresh); onPreview(); }
      } catch { /* retry */ }
    }, 6000);
    return () => clearInterval(t);
  }, [m?.status, slug, cw.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (action, url) => {
    try {
      const { data } = await api.post(`/admin/products/${slug}/model3d`, { colorway: cw.key, action, url });
      onChange(data.model3d);
      onPreview();
      toast.success("Modèle 3D mis à jour");
    } catch (e) { toast.error(errMsg(e)); }
  };
  const gen = async () => {
    try {
      await api.post(`/admin/products/${slug}/generate3d`, { colorway: cw.key, origin_url: window.location.origin });
      onChange({ status: "generating" });
    } catch (e) { toast.error(errMsg(e)); }
  };
  const upload = async (f) => {
    const fd = new FormData();
    fd.append("file", f);
    try {
      const { data } = await api.post("/admin/files", fd);
      await act("upload", data.url);
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <div className=" border border-line p-3" data-testid={`m3d-${i}`}>
      <div className="label text-ink-2">Modèle 3D réaliste : <span className="text-ink" data-testid={`m3d-status-${i}`}>{m ? M3D_LABEL[m.status] : "Aucun (modèle simplifié affiché)"}</span></div>
      {m?.error && <p className="mt-1 text-xs text-ink-2">{m.error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="chip" disabled={m?.status === "generating"} onClick={gen} data-testid={`m3d-generate-${i}`}>Générer la 3D</button>
        {m?.url && <button className="chip" onClick={onPreview} data-testid={`m3d-preview-${i}`}>Aperçu</button>}
        {m?.status === "draft" && <button className="chip" data-on="true" onClick={() => act("publish")} data-testid={`m3d-publish-${i}`}>Valider et publier</button>}
        <label className="chip cursor-pointer">Importer .glb
          <input type="file" accept=".glb" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} data-testid={`m3d-upload-${i}`} />
        </label>
        {m && m.status !== "generating" && <button className="chip" onClick={() => act("remove")} data-testid={`m3d-remove-${i}`}>Retirer</button>}
      </div>
    </div>
  );
}

function SupportInbox() {\n  const [tickets, setTickets] = useState([]);\n  const [loading, setLoading] = useState(true);\n  const load = () => api.get("/admin/support/requests").then((r) => setTickets(r.data || [])).catch((e) => toast.error(errMsg(e))).finally(() => setLoading(false));\n  useEffect(() => { load(); }, []);\n  const labels = { order: "Suivi de commande", refund: "Remboursement", return: "Retour / échange", defect: "Article défectueux / erreur", other: "Autre demande" };\n  return <section className="mt-8 space-y-4" data-testid="admin-support-inbox"><div className="flex items-center justify-between"><div><p className="label text-ink-2">SERVICE CLIENT</p><h2 className="mt-2 font-display text-3xl">Demandes reçues</h2></div><button className="chip" onClick={load}>Actualiser</button></div>{loading ? <p className="text-sm text-ink-2">Chargement…</p> : tickets.length === 0 ? <p className="border-t border-line py-6 text-sm text-ink-2">Aucune demande pour le moment.</p> : tickets.map((t) => <article key={t.reference} className="panel border border-line p-5"><div className="flex flex-wrap justify-between gap-3"><div><span className="label text-ink-2">{t.reference} · {labels[t.topic] || t.topic}</span><h3 className="mt-2 text-lg">{t.name}</h3><a className="text-sm underline" href={"mailto:" + t.email}>{t.email}</a></div><span className="label text-ink-2">{new Date(t.created_at).toLocaleString("fr-FR")}</span></div>{t.order_number && <p className="mt-3 text-xs text-ink-2">Commande : {t.order_number}</p>}<p className="mt-4 whitespace-pre-wrap text-sm leading-6">{t.message}</p><p className="mt-4 text-[11px] text-ink-2">Statut : {t.status === "received" ? "Reçue" : t.status}</p></article>)}</section>;\n}\n\nfunction GenerationPanel() {
  const [s, setS] = useState(null);
  const load = () => api.get("/admin/generation-status").then((r) => setS(r.data)).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);
  const start = async () => {
    if (!window.confirm("Lancer la génération des modèles 3D des vêtements ? Cela consomme du crédit Universal Key.")) return;
    try { await api.post("/admin/generate-all", { origin_url: window.location.origin }); toast.success("Génération des vêtements lancée"); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const g = s?.garments || {};
  return (
    <div className="panel mt-8 flex flex-wrap items-center gap-6 p-5" data-testid="admin-generation-panel">
      <div className="flex-1">
        <div className="label text-[11px] text-ink-2">Modèles 3D des vêtements</div>
        <div className="mt-2 text-sm text-ink" data-testid="admin-generation-status">
          {g.published || 0} publiés · {g.draft || 0} à valider · {g.generating || 0} en cours · {(g.none || 0) + (g.error || 0)} à faire
        </div>
      </div>
      <button className="btn-primary" onClick={start} data-testid="admin-generate-all">Générer les vêtements</button>
    </div>
  );
}

const emptyColorway = () => ({ key: "", label: "", base: "#141414", accent: "#2a2a2a", logo: "#d9d6d2", images: { front: "", back: "", side: "" } });

function ProductEditor({ initial, collections, onDone }) {
  const [p, setP] = useState(initial);
  const isNew = !initial.slug;
  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });
  const ref = useTopScroll();
  const setCw = (i, patch) => setP({ ...p, colorways: p.colorways.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const save = async () => {
    try {
      const body = {
        ...p, slug: p.slug || slugify(p.name), price: Number(p.price) || 0, order: Number(p.order) || 0,
        sizes: String(p.sizesText).split(",").map((s) => s.trim()).filter(Boolean),
        colorways: p.colorways.map((c) => ({ ...c, key: c.key || slugify(c.label) || "unique" })),
      };
      delete body.sizesText;
      await api.post("/admin/products", body);
      toast.success("Pièce enregistrée");
      onDone();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const preview = { ...p, colorways: p.colorways.length ? p.colorways : [emptyColorway()] };
  const [prevKey, setPrevKey] = useState(null);
  return (
    <div ref={ref} className="panel grid scroll-mt-28 gap-8 p-6 lg:grid-cols-[1fr_320px]" data-testid="product-editor">
      <div className="space-y-5">
        <div className="flex justify-between"><h3 className="font-display text-3xl">{isNew ? "Nouvelle pièce" : p.name}</h3><button className="label text-ink-2 hover:text-ink" onClick={() => onDone(false)} data-testid="product-editor-close">Fermer</button></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Nom"><input className="field" value={p.name} onChange={set("name")} data-testid="prod-name-input" /></F>
          <F label="Prix (€)"><input className="field" type="number" step="0.01" value={p.price} onChange={set("price")} data-testid="prod-price-input" /></F>
          <F label="Collection">
            <select className="field" value={p.collection} onChange={set("collection")} data-testid="prod-collection-select">{collections.map((c) => <option key={c.slug} value={c.slug}>{c.code} · {c.name}</option>)}</select>
          </F>
          <F label="Catégorie"><input className="field" value={p.category} onChange={set("category")} data-testid="prod-category-input" /></F>
          <F label="Modèle 3D">
            <select className="field" value={p.kind} onChange={(e) => { const k = e.target.value; const sk = SLOT[k] === "bottom" ? "bottom" : SLOT[k] === "top" ? "top" : "one"; setP({ ...p, kind: k, size_kind: sk, sizesText: SIZES[sk] }); }} data-testid="prod-kind-select">
              {KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </F>
          <F label="Détails 3D"><select className="field" value={p.style} onChange={set("style")} data-testid="prod-style-select">{STYLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></F>
          <F label="Logo XR"><select className="field" value={p.logo_place} onChange={set("logo_place")} data-testid="prod-logo-select">{LOGOS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></F>
          <F label="Tailles (séparées par des virgules)"><input className="field" value={p.sizesText} onChange={set("sizesText")} data-testid="prod-sizes-input" /></F>
          <F label="Ordre dans la collection"><input className="field" type="number" value={p.order} onChange={set("order")} data-testid="prod-order-input" /></F>
        </div>
        <F label="Description"><textarea className="field min-h-[80px]" value={p.description} onChange={set("description")} data-testid="prod-description-input" /></F>
        <div className="flex flex-wrap gap-8">
          <label className="flex items-center gap-3 text-sm"><Switch className="data-[state=checked]:bg-ink data-[state=unchecked]:bg-[rgba(26,26,26,0.18)]" checked={p.available} onCheckedChange={(v) => setP({ ...p, available: v })} data-testid="prod-available-switch" />Disponible à l'achat</label>
          <label className="flex items-center gap-3 text-sm"><Switch className="data-[state=checked]:bg-ink data-[state=unchecked]:bg-[rgba(26,26,26,0.18)]" checked={p.early_access} onCheckedChange={(v) => setP({ ...p, early_access: v })} data-testid="prod-early-switch" />Accès anticipé (Spectre & Légende)</label>
        </div>
        <div className="space-y-4 border-t border-line pt-6">
          <div className="flex items-center justify-between"><span className="label text-ink-2">Coloris</span><button className="chip" onClick={() => setP({ ...p, colorways: [...p.colorways, emptyColorway()] })} data-testid="prod-add-colorway">+ Coloris</button></div>
          {p.colorways.map((c, i) => (
            <div key={i} className="space-y-4 border border-line p-4" data-testid={`colorway-${i}`}>
              <div className="flex flex-wrap items-end gap-4">
                <F label="Nom du coloris"><input className="field" value={c.label} onChange={(e) => setCw(i, { label: e.target.value })} data-testid={`cw-label-${i}`} /></F>
                {[["base", "Tissu"], ["accent", "Détails"], ["logo", "Logo"]].map(([k, l]) => (
                  <F key={k} label={l}><input type="color" className="h-12 w-14 cursor-pointer border border-line bg-transparent" value={c[k]} onChange={(e) => setCw(i, { [k]: e.target.value })} data-testid={`cw-${k}-${i}`} /></F>
                ))}
                <button className="label ml-auto text-ink-2 underline underline-offset-4 hover:text-ink" onClick={() => setP({ ...p, colorways: p.colorways.filter((_, j) => j !== i) })} data-testid={`cw-remove-${i}`}>Supprimer</button>
              </div>
              {[["front", "Photo face"], ["back", "Photo dos"], ["side", "Photo profil"]].map(([k, l]) => (
                <F key={k} label={l}><ImageInput value={c.images?.[k]} onChange={(v) => setCw(i, { images: { ...c.images, [k]: v } })} testid={`cw-${k}-img-${i}`} /></F>
              ))}
              {!isNew && c.key && <Model3DControls slug={p.slug} cw={c} onChange={(m) => setCw(i, { model3d: m })} onPreview={() => setPrevKey(c.key)} i={i} />}
            </div>
          ))}
        </div>
        <button className="btn-primary" onClick={save} data-testid="prod-save-btn">Enregistrer la pièce</button>
      </div>
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="stage-bg relative aspect-[4/5] overflow-hidden border border-line">
          {glbOf(preview, prevKey, true) ? (
            <Stage3D focus={SLOT[p.kind]} className="absolute inset-0" testid="admin-3d-preview"><GarmentModel product={preview} colorKey={prevKey} allowDraft /></Stage3D>
          ) : (
            pickColorway(preview, prevKey)?.images?.front && <img src={mediaUrl(pickColorway(preview, prevKey).images.front)} alt="" className="absolute inset-0 h-full w-full bg-stone object-contain p-4" />
          )}
        </div>
        <p className="label mt-3 text-ink-2">{glbOf(preview, prevKey, true) ? "Aperçu du modèle 3D réaliste" : "Pas encore de 3D : photo de face"}</p>
      </div>
    </div>
  );
}

export default function Admin() {
  const { user, catalog, loadCatalog } = useApp();
  const [tab, setTab] = useState("collections");
  const [editCol, setEditCol] = useState(null);
  const [editProd, setEditProd] = useState(null);
  const [filter, setFilter] = useState("all");
  const [stats, setStats] = useState(null);
  useEffect(() => { if (user?.role === "admin") api.get("/admin/stats").then((r) => setStats(r.data)).catch(() => {}); }, [user]);
  if (user === null) return <div className="min-h-screen" />;
  if (!user || user.role !== "admin") return <Navigate to="/connexion" replace />;

  const done = (reload = true) => { setEditCol(null); setEditProd(null); if (reload) loadCatalog(); };
  const del = async (path, msg) => {
    if (!window.confirm(msg)) return;
    try { await api.delete(path); toast.success("Supprimé"); loadCatalog(); } catch (e) { toast.error(errMsg(e)); }
  };
  const newProd = () => setEditProd({ slug: "", name: "", collection: catalog.collections[0]?.slug || "", category: "", kind: "tee", price: 49, description: "", sizesText: SIZES.top, size_kind: "top", colorways: [{ ...emptyColorway(), key: "noir", label: "Noir" }], available: true, early_access: false, order: 0, style: "plain", logo_place: "left" });
  const prods = catalog.products.filter((p) => filter === "all" || p.collection === filter);

  return (
    <div className="mx-auto max-w-[1320px] px-5 pb-[100px] pt-[80px] sm:px-10 lg:pb-[140px]" data-testid="admin-page">
      <div className="label text-ink-2">Espace admin</div>
      <h1 className="mt-4 font-display text-5xl font-light sm:text-6xl">Atelier YUREI</h1>
      {stats && (
        <div className="mt-8 grid grid-cols-3 gap-3 sm:max-w-xl" data-testid="admin-stats">
          {[["Membres", stats.members], ["Commandes", stats.orders], ["Chiffre", eur(stats.revenue)]].map(([k, v]) => <div key={k} className="panel p-4"><div className="label text-ink-2">{k}</div><div className="mt-1 text-xl font-light">{v}</div></div>)}
        </div>
      )}
      <GenerationPanel />
      <div className="mt-12 flex gap-8">
        {[["collections", "Collections"], ["pieces", "Pièces"], ["support", "Support"]].map(([k, l]) => <button key={k} className="tab" data-on={tab === k} onClick={() => setTab(k)} data-testid={`admin-tab-${k}`}>{l}</button>)}
      </div>

      {tab === "support" && <SupportInbox />}\n\n      {tab === "collections" && (
        <div className="mt-8 space-y-4">
          {editCol ? <CollectionEditor initial={editCol} onDone={done} /> : <button className="btn-primary" onClick={() => setEditCol({ ...EMPTY_COL })} data-testid="admin-new-collection">Nouvelle collection</button>}
          {catalog.collections.map((c) => (
            <div key={c.slug} className="panel flex flex-wrap items-center gap-4 p-4" data-testid={`admin-col-${c.slug}`}>
              <div className="h-16 w-16 overflow-hidden bg-stone">{c.cover && <img src={mediaUrl(c.cover)} alt="" className="h-full w-full object-cover" />}</div>
              <div className="flex-1"><div className="label text-[11px] text-ink-2">{c.code} · ordre {c.order}</div><div className="font-display text-2xl">{c.name}</div></div>
              <span className="chip">{STATUS_LABEL[c.status]}</span>
              <span className="label text-ink-2">{catalog.products.filter((p) => p.collection === c.slug).length} pièces</span>
              <button className="chip" onClick={() => setEditCol(c)} data-testid={`admin-edit-col-${c.slug}`}>Modifier</button>
              <button className="label text-ink-2 underline underline-offset-4 hover:text-ink" onClick={() => del(`/admin/collections/${c.slug}`, `Supprimer ${c.name} ?`)} data-testid={`admin-del-col-${c.slug}`}>Supprimer</button>
            </div>
          ))}
        </div>
      )}

      {tab === "pieces" && (
        <div className="mt-8 space-y-4">
          {editProd ? <ProductEditor initial={editProd} collections={catalog.collections} onDone={done} /> : (
            <div className="flex flex-wrap items-center gap-2">
              <button className="btn-primary mr-4" onClick={newProd} data-testid="admin-new-product">Nouvelle pièce</button>
              {[["all", "Toutes"], ...catalog.collections.map((c) => [c.slug, c.name])].map(([k, l]) => <button key={k} className="chip" data-on={filter === k} onClick={() => setFilter(k)} data-testid={`admin-filter-${k}`}>{l}</button>)}
            </div>
          )}
          {prods.map((p) => (
            <div key={p.slug} className="panel flex flex-wrap items-center gap-4 p-3 pr-5" data-testid={`admin-prod-${p.slug}`}>
              <div className="h-16 w-14 overflow-hidden bg-stone">{p.colorways?.[0]?.images?.front && <img src={mediaUrl(p.colorways[0].images.front)} alt="" className="h-full w-full object-contain" />}</div>
              <div className="min-w-0 flex-1"><div className="label text-ink-2">{catalog.collections.find((c) => c.slug === p.collection)?.code} · {p.category} · {p.colorways.length} coloris</div><div className="truncate font-display text-xl">{p.name}</div></div>
              <span className="text-sm text-ink">{eur(p.price)}</span>
              {!p.available && <span className="chip">Indisponible</span>}
              {p.early_access && <span className="chip">Anticipé</span>}
              <button className="chip" onClick={() => setEditProd({ ...p, sizesText: (p.sizes || []).join(","), style: p.style || "plain", logo_place: p.logo_place || "left" })} data-testid={`admin-edit-prod-${p.slug}`}>Modifier</button>
              <button className="label text-ink-2 underline underline-offset-4 hover:text-ink" onClick={() => del(`/admin/products/${p.slug}`, `Supprimer ${p.name} ?`)} data-testid={`admin-del-prod-${p.slug}`}>Supprimer</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
