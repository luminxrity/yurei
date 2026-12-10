import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../lib/store";
import { usePaymentPoll, useSessionId } from "./Cart";

export default function PaymentResult({ ok }) {
  const sid = useSessionId();
  const status = usePaymentPoll(ok ? sid : null);
  const { setCart, refreshUser } = useApp();
  useEffect(() => {
    if (status === "paid") { setCart([]); refreshUser(); }
  }, [status, setCart, refreshUser]);
  const msg = !ok ? ["Paiement annulé.", "Votre panier vous attend."]
    : status === "paid" ? ["Merci.", "Vos pièces rejoignent votre garde-robe, vos points sont crédités."]
    : status === "pending" ? ["Vérification…", "Nous confirmons votre paiement."]
    : ["Paiement non confirmé.", "Si vous avez été débité, contactez-nous."];
  return (
    <div className="mx-auto max-w-[900px] px-5 py-[140px] text-center sm:px-10" data-testid="payment-result">
      <h1 className="font-display text-6xl font-light sm:text-7xl" data-testid="payment-status-title">{msg[0]}</h1>
      <p className="mt-8 text-ink-2">{msg[1]}</p>
      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <Link to={ok ? "/profil?tab=garde-robe" : "/panier"} className="btn-primary" data-testid="payment-next-btn">{ok ? "Ma garde-robe" : "Retour au panier"}</Link>
        <Link to="/shop" className="btn-ghost" data-testid="payment-shop-btn">Collections</Link>
      </div>
    </div>
  );
}
