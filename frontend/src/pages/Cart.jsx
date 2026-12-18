import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useApp } from "../lib/store";
import { api, errMsg, eur, pickColorway, mediaUrl } from "../lib/api";

export default function Cart() {
  const { cart, setCart, catalog, user } = useApp();
  const [busy, setBusy] = useState(false);
  const lines = cart.map((l) => ({ ...l, p: catalog.products.find((p) => p.slug === l.slug) })).filter((l) => l.p);
  const discount = user?.tier?.discount || 0;
  const sub = lines.reduce((a, l) => a + l.p.price * l.qty, 0);
  const total = sub * (100 - discount) / 100;\n  const freeShippingBundle = lines.some((l) => l.p.kind === "tee") && lines.some((l) => l.p.kind === "cap");
  const qty = (i, d) => setCart((c) => c.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Math.min(10, x.qty + d)) } : x)));
  const pay = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/checkout", { items: cart, origin_url: window.location.origin });
      window.location.href = data.checkout_url;
    } catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-[100px] pt-[80px] sm:px-10 lg:pb-[140px] lg:pt-[100px]" data-testid="cart-page">
      <h1 className="font-display text-5xl font-light sm:text-6xl">Panier</h1>
      {lines.length === 0 ? (
        <div className="mt-14 border-t border-line pt-10"><p className="text-ink-2">Votre panier est vide.</p><Link to="/shop" className="btn-primary mt-8" data-testid="cart-shop-btn">Voir les collections</Link></div>
      ) : (
        <div className="mt-14 grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
          <div className="border-b border-line">
            {lines.map((l, i) => {
              const cw = pickColorway(l.p, l.colorway);
              return (
                <div key={`${l.slug}-${l.colorway}-${l.size}`} className="flex items-center gap-5 border-t border-line py-6" data-testid={`cart-line-${l.slug}`}>
                  <div className="aspect-[3/4] w-20 shrink-0 overflow-hidden bg-stone">{cw?.images?.front && <img src={mediaUrl(cw.images.front)} alt="" className="h-full w-full object-contain p-1" />}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-xl">{l.p.name}</div>
                    <div className="mt-1 text-[11px] text-ink-2">{cw?.label} · {l.size}</div>
                    <div className="mt-4 flex items-center">
                      <button className="grid h-8 w-8 place-items-center border border-line text-sm hover:border-ink" onClick={() => qty(i, -1)} data-testid={`cart-minus-${l.slug}`}>−</button>
                      <span className="w-9 text-center text-sm" data-testid={`cart-qty-${l.slug}`}>{l.qty}</span>
                      <button className="grid h-8 w-8 place-items-center border border-line text-sm hover:border-ink" onClick={() => qty(i, 1)} data-testid={`cart-plus-${l.slug}`}>+</button>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-ink">{eur(l.p.price * l.qty)}</div>
                    <button className="mt-4 text-[11px] text-ink-2 underline underline-offset-4 hover:text-ink" onClick={() => setCart((c) => c.filter((_, j) => j !== i))} data-testid={`cart-remove-${l.slug}`}>Retirer</button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="h-fit bg-stone p-8" data-testid="cart-summary">\n            <div className={`mb-6 border px-4 py-4 text-sm ${freeShippingBundle ? "border-ink bg-ink text-bone" : "border-line text-ink"}`} data-testid="cart-shipping-offer"><b>{freeShippingBundle ? "LIVRAISON OFFERTE" : "LIVRAISON OFFERTE AVEC VOTRE DUO"}</b><p className="mt-1 text-xs opacity-80">{freeShippingBundle ? "Votre panier contient une casquette et un T-shirt : vous bénéficiez de la livraison gratuite." : "Ajoutez au moins une casquette et un T-shirt pour bénéficier de la livraison gratuite."}</p></div>
            <div className="flex justify-between text-sm text-ink"><span>Sous-total</span><span>{eur(sub)}</span></div>
            {discount > 0 && <div className="mt-3 flex justify-between text-sm text-ink"><span>Remise {user.tier.name}</span><span>-{discount} %</span></div>}
            <div className="mt-6 flex items-baseline justify-between border-t border-line pt-6"><span className="label">Total</span><span className="text-2xl font-light" data-testid="cart-total">{eur(total)}</span></div>
            <p className="mt-3 text-sm text-ink">+ {Math.round(total * 10 * (user?.tier?.mult || 1))} points à la clé</p>
            {user ? (
              <button className="btn-primary mt-8 w-full" onClick={pay} disabled={busy} data-testid="cart-checkout-btn">{busy ? "Redirection…" : "Payer avec Stripe"}</button>
            ) : (
              <Link to="/connexion" className="btn-primary mt-8 w-full" data-testid="cart-login-btn">Se connecter pour payer</Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function usePaymentPoll(sessionId) {
  const [status, setStatus] = useState(sessionId ? "pending" : "none");
  useEffect(() => {
    if (!sessionId) return undefined;
    let n = 0;
    let t;
    const tick = async () => {
      try {
        const { data } = await api.get(`/payments/status/${sessionId}`);
        if (data?.payment_status === "paid") return setStatus("paid");
        if (data?.status === "failed") return setStatus("failed");
      } catch { /* retry */ }
      if (++n < 15) t = setTimeout(tick, 2000); else setStatus("timeout");
      return undefined;
    };
    tick();
    return () => clearTimeout(t);
  }, [sessionId]);
  return status;
}

export function useSessionId() {
  const [sp] = useSearchParams();
  return sp.get("session_id");
}
