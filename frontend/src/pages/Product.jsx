import React, { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Lines } from "../components/Motion";
import { GarmentModel, glbOf } from "../components/ProductCard";
import { Stage3D } from "../three/Stage3D";
import { useApp } from "../lib/store";
import { api, errMsg, eur, SLOT, pickColorway, mediaUrl } from "../lib/api";

const VIEWS = [["3d", "3D"], ["front", "Face"], ["back", "Dos"], ["side", "Profil"]];

function Related({ others, ck }) {
  if (!others.length) return null;
  return (
    <div className="mt-16 border-t border-line pt-10">
      <div className="label mb-6 text-ink-2">Compléter le look</div>
      <div className="grid grid-cols-3 gap-x-3 gap-y-8 sm:gap-x-5">
        {others.slice(0, 6).map((o) => {
          const oc = pickColorway(o, ck);
          return (
            <Link key={o.slug} to={`/produit/${o.slug}?c=${oc?.key}`} className="group block" data-testid={`product-related-${o.slug}`}>
              <div className="aspect-[3/4] overflow-hidden bg-stone">{oc?.images?.front && <img src={mediaUrl(oc.images.front)} alt={o.name} className="ease-slow h-full w-full object-contain p-[8%] group-hover:scale-[1.03]" />}</div>
              <div className="mt-3 truncate text-xs text-ink">{o.name}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function Product() {
  const { slug } = useParams();
  const [sp, setSp] = useSearchParams();
  const { user, setUser, catalog, addToCart } = useApp();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [view, setView] = useState("3d");
  const [size, setSize] = useState("");

  useEffect(() => {
    let live = true;
    setData(null);
    api.get(`/products/${slug}`).then((r) => live && setData(r.data)).catch((e) => live && setErr(errMsg(e)));
    return () => { live = false; };
  }, [slug]);

  const p = data?.product;
  const col = data?.collection;
  const cw = pickColorway(p, sp.get("c"));

  useEffect(() => {
    if (!p) return;
    const saved = p.size_kind === "bottom" ? user?.sizes?.bottom : user?.sizes?.top;
    setSize(p.sizes?.includes(saved) ? saved : p.sizes?.length === 1 ? p.sizes[0] : "");
  }, [p, user]);

  if (err) return <div className="mx-auto max-w-[1320px] px-5 py-32 text-ink-2 sm:px-10" data-testid="product-error">{err}</div>;
  if (!p) return <div className="min-h-screen" data-testid="product-loading" />;

  const slot = SLOT[p.kind];
  const early = p.early_access || col?.status === "early_access";
  const locked = early && !catalog.can_early;
  const soon = !p.available || col?.status === "coming_soon";
  const discount = user?.tier?.discount || 0;
  const wished = user?.wishlist?.includes(p.slug);
  const others = catalog.products.filter((x) => x.collection === p.collection && x.slug !== p.slug);
  const has3d = !!glbOf(p, cw?.key);
  const v = view === "3d" && !has3d ? "front" : view;
  const photo = cw?.images?.[v];
  const views = VIEWS.filter(([k]) => (k === "3d" ? has3d : cw?.images?.[k]));

  const add = () => {
    if (!size) return toast.error("Choisissez une taille");
    addToCart({ slug: p.slug, colorway: cw.key, size });
    toast.success(`${p.name} ajouté au panier`);
  };
  const wish = async () => {
    if (!user) return toast("Connectez-vous pour utiliser la wishlist");
    try {
      const { data: d } = await api.post(`/me/wishlist/${p.slug}`);
      setUser({ ...user, wishlist: d.wishlist });
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="mx-auto grid max-w-[1320px] gap-14 px-5 pb-[100px] pt-10 sm:px-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:pb-[140px] lg:pt-16" data-testid="product-page">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="stage-bg relative aspect-[4/5] overflow-hidden">
          {v === "3d" && <Stage3D focus={slot} className="absolute inset-0" testid="product-3d-viewer"><GarmentModel product={p} colorKey={cw?.key} /></Stage3D>}
          {photo && v !== "3d" && (
            <motion.img key={photo} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} src={mediaUrl(photo)} alt={`${p.name} ${v}`} className="absolute inset-0 h-full w-full object-contain p-[8%]" data-testid="product-photo" />
          )}
          <span className="pointer-events-none absolute left-5 top-5 bg-bone px-2 py-1 text-[11px] text-ink">{col?.code} · {col?.name}</span>
          {v === "3d" && <span className="label pointer-events-none absolute bottom-5 left-5 bg-bone px-2 py-1 text-ink">Glissez pour pivoter à 360°</span>}
        </div>
        <div className="mt-6 flex flex-wrap gap-7" data-testid="product-view-tabs">
          {views.map(([k, l]) => <button key={k} className="tab" data-on={v === k} onClick={() => setView(k)} data-testid={`product-view-${k}`}>{l}</button>)}
        </div>
      </div>

      <div className="lg:pt-4">
        <Link to={`/collection/${p.collection}`} className="label text-ink-2 hover:text-ink" data-testid="product-back">{col?.name}</Link>
        <div className="mt-10 text-[11px] text-ink-2">{col?.code} · {p.category}</div>
        <h1 className="mt-4 font-display text-5xl font-light leading-none sm:text-6xl"><Lines key={p.slug} lines={[p.name]} /></h1>
        <div className="mt-8 flex flex-wrap items-baseline gap-4">
          <span className="text-lg text-ink" data-testid="product-price">{eur(discount ? p.price * (100 - discount) / 100 : p.price)}</span>
          {discount > 0 && <span className="text-sm text-ink-2 line-through" data-testid="product-price-original">{eur(p.price)}</span>}
          <span className="text-[11px] text-ink-2" data-testid="product-price-note">{discount > 0 ? `-${discount} % ${user.tier.name}` : "Prix provisoire"}</span>
        </div>
        <p className="mt-8 max-w-md text-[15px] leading-relaxed text-ink-2">{p.description}</p>

        <div className="mt-12">
          <div className="label mb-4 text-ink-2">Coloris : {cw?.label}</div>
          <div className="flex gap-4">
            {p.colorways.map((c) => (
              <button key={c.key} onClick={() => setSp({ c: c.key }, { replace: true })} title={c.label} data-testid={`product-color-${c.key}`}
                className={`h-7 w-7 border ${c.key === cw?.key ? "border-line outline outline-1 outline-offset-[3px] outline-ink" : "border-line"}`}
                style={{ background: c.base }} />
            ))}
          </div>
        </div>

        <div className="mt-10">
          <div className="label mb-4 text-ink-2">Taille</div>
          <div className="flex flex-wrap gap-2">
            {p.sizes.map((s) => <button key={s} className="chip min-w-[3.2rem]" data-on={size === s} onClick={() => setSize(s)} data-testid={`product-size-${s}`}>{s}</button>)}
          </div>
          {!user && <p className="mt-4 text-sm text-ink-2"><Link to="/connexion" className="text-ink underline underline-offset-4">Connectez-vous</Link> pour retrouver votre taille.</p>}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-3">
          {locked || soon ? (
            <p className="text-sm text-ink-2" data-testid="product-locked">{soon ? "Bientôt disponible" : "Accès anticipé : rangs Spectre et Légende"}</p>
          ) : (
            <button className="btn-primary min-w-[220px]" onClick={add} data-testid="product-add-to-cart">Ajouter au panier</button>
          )}
          <button className="btn-ghost" data-on={!!wished} onClick={wish} data-testid="product-wishlist-btn">{wished ? "Dans la wishlist" : "Wishlist"}</button>
        </div>
        <p className="mt-6 text-[11px] text-ink-2">Paiement sécurisé par Stripe · 10 points par euro dépensé</p>

        <Related others={others} ck={cw?.key} />
      </div>
    </div>
  );
}
