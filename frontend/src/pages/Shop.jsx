import React from "react";
import { Link } from "react-router-dom";
import { Lines, Reveal } from "../components/Motion";
import { useApp } from "../lib/store";
import { STATUS_LABEL, mediaUrl, eur } from "../lib/api";

function CollectionRow({ c, products }) {
  const items = products.filter((p) => p.collection === c.slug);
  const minPrice = items.length ? Math.min(...items.map((p) => p.price)) : 0;
  const cover = items[0]?.colorways?.[0]?.images?.front;

  return (
    <Reveal>
      <Link to={`/collection/${c.slug}`} className="group grid gap-8 border-t border-line py-14 lg:grid-cols-[1.1fr_0.9fr_0.8fr] lg:gap-10 lg:py-20" data-testid={`collection-row-${c.slug}`}>
        <div className="flex flex-col justify-between gap-10">
          <div className="text-[11px] text-ink-2">{c.code} · <span data-testid={`collection-row-status-${c.slug}`}>{STATUS_LABEL[c.status]}</span></div>
          <div>
            <h2 className="font-display text-5xl font-light leading-none sm:text-6xl">{c.name}</h2>
            <p className="mt-6 text-[15px] text-ink">{c.tagline}</p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-2">{c.description}</p>
          </div>
          <div>
            <span className="text-[11px] text-ink-2">{items.length} pièces · dès {eur(minPrice)}</span>
          </div>
        </div>
        <div className="relative h-80 overflow-hidden bg-stone lg:h-auto">
          {c.cover && <img src={mediaUrl(c.cover)} alt={c.name} className="ease-slow absolute inset-0 h-full w-full object-cover group-hover:scale-[1.03]" />}
        </div>
        <div className="stage-bg relative h-96 lg:h-[480px] overflow-hidden">
          {cover ? (
            <img
              src={mediaUrl(cover)}
              alt={items[0]?.name || c.name}
              loading="lazy"
              className="ease-slow absolute inset-0 h-full w-full object-contain p-[8%] group-hover:scale-[1.03]"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-[11px] tracking-[0.2em] text-ink-2">
              YUREI · {c.code}
            </div>
          )}
          {c.status === "early_access" && <span className="pointer-events-none absolute bottom-4 left-4 bg-bone px-2 py-1 text-[11px] text-ink">Spectre & Légende</span>}
        </div>
      </Link>
    </Reveal>
  );
}

export default function Shop() {
  const { catalog } = useApp();
  const cols = catalog.collections.filter((c) => c.status !== "hidden");
  return (
    <div className="mx-auto max-w-[1320px] px-5 pb-[100px] pt-[100px] sm:px-10 lg:pb-[140px] lg:pt-[120px]" data-testid="shop-page">
      <h1 className="font-display text-6xl font-light leading-none sm:text-7xl">
        <Lines lines={["Les collections."]} />
      </h1>
      <p className="mt-8 text-[11px] text-ink-2">{cols.length} collections · {catalog.products.length} pièces · Prix provisoires</p>
      <div className="mt-20 border-b border-line">
        {cols.map((c) => <CollectionRow key={c.slug} c={c} products={catalog.products} />)}
        {cols.length === 0 && <div className="border-t border-line py-14 text-ink-2" data-testid="shop-empty">Les collections arrivent.</div>}
      </div>
    </div>
  );
}
