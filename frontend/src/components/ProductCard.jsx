import React, { Suspense } from "react";
import { Link } from "react-router-dom";
import { GarmentGLB } from "../three/RealModels";
import { eur, SLOT, pickColorway, mediaUrl } from "../lib/api";
import { useApp } from "../lib/store";

export const glbOf = (product, colorKey, allowDraft = false) => {
  const m = pickColorway(product, colorKey)?.model3d;
  return m?.url && (m.status === "published" || (allowDraft && m.status === "draft")) ? m.url : null;
};

export const GarmentModel = ({ product, colorKey, allowDraft = false }) => {
  const url = glbOf(product, colorKey, allowDraft);
  if (!url) return null;
  return <Suspense fallback={null}><GarmentGLB url={url} slot={SLOT[product.kind]} /></Suspense>;
};

const IMG = "ease-slow absolute inset-0 h-full w-full object-contain p-[9%]";

export default function ProductCard({ product, col, locked }) {
  const { catalog } = useApp();
  const cw = pickColorway(product);
  const c = col || catalog.collections.find((x) => x.slug === product.collection);
  const front = cw?.images?.front;
  const back = cw?.images?.back;
  const status = !product.available ? "Bientôt" : locked ? "Accès anticipé" : null;
  const meta = [c?.code, product.colorways?.length > 1 ? `${product.colorways.length} coloris` : cw?.label, status].filter(Boolean).join(" · ");
  return (
    <Link to={`/produit/${product.slug}`} className="group block" data-testid={`product-card-${product.slug}`}>
      <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-stone">
        {front && (
          <img src={mediaUrl(front)} alt={product.name} loading="lazy"
            className={`${IMG} ${back ? "group-hover:opacity-0" : "group-hover:scale-[1.03]"}`} data-testid={`product-card-photo-${product.slug}`} />
        )}
        {back && <img src={mediaUrl(back)} alt="" loading="lazy" className={`${IMG} opacity-0 group-hover:opacity-100`} />}
      </div>
      <div className="mt-4">
        <div className="text-[13px] text-ink">{product.name}</div>
        <div className="mt-1 text-[13px] text-ink" data-testid={`product-price-${product.slug}`}>{eur(product.price)}</div>
        <div className="mt-2 text-[11px] text-ink-2" data-testid={`product-meta-${product.slug}`}>{meta}</div>
      </div>
    </Link>
  );
}
