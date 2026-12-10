import React, { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Lines, Reveal } from "../components/Motion";
import ProductCard from "../components/ProductCard";
import { useApp } from "../lib/store";
import { SLOT, SLOT_LABEL, STATUS_LABEL, eur, pickColorway, mediaUrl } from "../lib/api";


export default function Collection() {
  const { slug } = useParams();
  const { catalog } = useApp();
  const col = catalog.collections.find((c) => c.slug === slug);
  const items = useMemo(() => catalog.products.filter((p) => p.collection === slug), [catalog.products, slug]);
  const colorKeys = useMemo(() => {
    const m = new Map();
    items.forEach((p) => (p.colorways || []).forEach((c) => !m.has(c.key) && m.set(c.key, c.label)));
    return [...m.entries()];
  }, [items]);
  const [color, setColor] = useState(null);
  const ck = color || colorKeys[0]?.[0];
  const locked = col?.status === "early_access" && !catalog.can_early;
  if (!col) {
    return <div className="mx-auto max-w-[1320px] px-5 py-32 text-ink-2 sm:px-10" data-testid="collection-loading">{catalog.collections.length ? "Collection introuvable." : "Chargement…"}</div>;
  }

  return (
    <div data-testid="collection-page">
      <section className="mx-auto max-w-[1320px] px-5 pt-16 sm:px-10 lg:pt-20">
        <Link to="/shop" className="label text-ink-2 hover:text-ink" data-testid="collection-back">Collections</Link>
        <div className="mt-12 text-[11px] text-ink-2">{col.code} · <span data-testid="collection-status">{STATUS_LABEL[col.status]}</span></div>
        <h1 className="mt-5 font-display text-6xl font-light leading-none sm:text-7xl lg:text-8xl"><Lines key={slug} lines={[col.name]} /></h1>
        <p className="mt-8 max-w-xl text-[15px] leading-relaxed text-ink">{col.tagline} <span className="text-ink-2">{col.description}</span></p>
        {locked && (
          <div className="mt-8 inline-block border border-line px-5 py-3 text-sm text-ink" data-testid="collection-early-banner">
            Accès anticipé réservé aux rangs Spectre et Légende. Vous pouvez explorer, l'achat ouvrira bientôt.
          </div>
        )}
      </section>

      <section className="mx-auto grid max-w-[1320px] gap-10 px-5 py-16 sm:px-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:py-20">
        <div className="stage-bg relative h-[560px] min-w-0 overflow-hidden rounded-md sm:h-[680px]">
          <img src={mediaUrl(col.cover)} alt={"Campagne " + col.name + " — YUREI"} className="h-full w-full object-cover" />
          <div className="absolute inset-x-5 top-5"><span className="label bg-bone px-2 py-1 text-ink">{col.code} · LOOKBOOK</span></div>
          {colorKeys.length > 1 && <div className="absolute inset-x-5 bottom-5 flex flex-wrap gap-2">
            {colorKeys.map(([k, l]) => <button key={k} className="chip bg-bone" data-on={ck === k} onClick={() => setColor(k)} data-testid={"collection-color-" + k}>{l}</button>)}
          </div>}
        </div>

        <div className="min-w-0" data-testid="collection-pieces-list">
          <div className="label mb-6 text-ink-2">{items.length} pièces · cliquez pour les détails</div>
          {items.map((p, i) => {
            const s = SLOT[p.kind];
            const worn = outfit[s]?.product?.slug === p.slug;
            const cw = pickColorway(p, ck);
            return (
              <motion.div key={p.slug} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.07, duration: 1 }}
                className={`border-t py-4 ${worn ? "border-ink" : "border-line"}`}>
                <Link to={`/produit/${p.slug}?c=${cw?.key}`} className="group flex min-w-0 items-center gap-5" data-testid={`collection-piece-${p.slug}`}>
                  <div className="h-20 w-16 shrink-0 overflow-hidden bg-stone">{cw?.images?.front && <img src={mediaUrl(cw.images.front)} alt={p.name} className="ease-slow h-full w-full object-contain group-hover:scale-[1.03]" />}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-ink-2">{SLOT_LABEL[s]} · {cw?.label}{worn ? " · dans le look" : ""}</div>
                    <div className="mt-1 truncate font-display text-xl">{p.name}</div>
                    <div className="mt-1 text-[13px] text-ink">{eur(p.price)}</div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 pb-[100px] pt-[60px] sm:px-10 lg:pb-[140px]">
        <Reveal><h2 className="mb-16 font-display text-4xl font-light sm:text-5xl">Chaque pièce, en 3D.</h2></Reveal>
        <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-8 lg:grid-cols-3 lg:gap-y-20">
          {items.map((p, i) => <Reveal key={p.slug} delay={(i % 3) * 0.08}><ProductCard product={p} col={col} locked={locked || p.early_access} /></Reveal>)}
        </div>
      </section>
    </div>
  );
}
