import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api, errMsg } from "../lib/api";
import { useApp } from "../lib/store";

const TOPICS = [
  ["order", "Suivi de commande"],
  ["refund", "Remboursement"],
  ["return", "Retour ou échange"],
  ["defect", "Article défectueux / erreur de commande"],
  ["other", "Autre demande"],
];

export default function Support() {
  const { user } = useApp();
  const [form, setForm] = useState({ name: user?.pseudo || "", email: user?.email || "", order_number: "", topic: "order", message: "" });
  const [busy, setBusy] = useState(false);
  const change = (e) => setForm((v) => ({ ...v, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/support/requests", form);
      toast.success("Votre demande a bien été transmise. Référence : " + data.reference);
      setForm((v) => ({ ...v, order_number: "", message: "" }));
    } catch (error) {
      toast.error(errMsg(error));
    } finally { setBusy(false); }
  };
  return <div className="mx-auto max-w-[1100px] px-5 pb-28 pt-16 sm:px-10 lg:pt-24" data-testid="support-page">
    <p className="label text-ink-2">YUREI — SERVICE CLIENT</p>
    <div className="mt-5 grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
      <div><h1 className="font-display text-5xl font-light leading-tight sm:text-6xl">Nous sommes<br/><i>à votre écoute.</i></h1><p className="mt-7 max-w-md text-sm leading-7 text-ink-2">Une question sur une commande, un retour ou un article ? Transmettez votre demande à notre équipe depuis cet espace.</p>
        <div className="mt-12 border-t border-line pt-7"><h2 className="font-display text-2xl">Avant de demander un remboursement</h2><ul className="mt-5 space-y-4 text-sm leading-6 text-ink-2"><li><b className="text-ink">1. Identifiez votre commande.</b><br/>Ajoutez son numéro si vous l’avez, afin de faciliter les vérifications.</li><li><b className="text-ink">2. Expliquez le motif.</b><br/>Pour un article défectueux ou une erreur de préparation, joignez les éléments utiles dans votre réponse au support.</li><li><b className="text-ink">3. Attendez la confirmation de l’équipe.</b><br/>Chaque demande est examinée individuellement. L’envoi d’un formulaire ne vaut pas acceptation automatique d’un remboursement.</li></ul></div>
        <p className="mt-8 text-xs leading-6 text-ink-2">Ces modalités ne limitent pas vos droits légaux, notamment les garanties légales et, lorsque les conditions sont réunies, le droit de rétractation applicable aux achats à distance. Les délais et exceptions prévus par la loi restent applicables.</p>
      </div>
      <form onSubmit={submit} className="h-fit border border-line bg-white/50 p-6 sm:p-9" data-testid="support-form">
        <h2 className="font-display text-2xl">Envoyer une demande</h2>
        <label className="mt-7 block text-xs text-ink-2">Nom / pseudo<input required name="name" value={form.name} onChange={change} className="mt-2 w-full border-b border-line bg-transparent py-3 text-sm text-ink outline-none focus:border-ink"/></label>
        <label className="mt-6 block text-xs text-ink-2">Adresse e-mail<input required type="email" name="email" value={form.email} onChange={change} className="mt-2 w-full border-b border-line bg-transparent py-3 text-sm text-ink outline-none focus:border-ink"/></label>
        <label className="mt-6 block text-xs text-ink-2">Numéro de commande (facultatif)<input name="order_number" value={form.order_number} onChange={change} placeholder="Ex. YR-000123" className="mt-2 w-full border-b border-line bg-transparent py-3 text-sm text-ink outline-none focus:border-ink"/></label>
        <label className="mt-6 block text-xs text-ink-2">Motif<select name="topic" value={form.topic} onChange={change} className="mt-2 w-full border-b border-line bg-transparent py-3 text-sm text-ink outline-none">{TOPICS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label className="mt-6 block text-xs text-ink-2">Votre message<textarea required minLength={10} maxLength={4000} rows={6} name="message" value={form.message} onChange={change} placeholder="Décrivez votre demande avec le plus de détails possible…" className="mt-2 w-full resize-y border-b border-line bg-transparent py-3 text-sm text-ink outline-none focus:border-ink"/></label>
        <button disabled={busy} className="btn-primary mt-8 w-full disabled:opacity-50">{busy ? "Envoi…" : "Transmettre ma demande ↗"}</button>
        <p className="mt-4 text-[11px] leading-5 text-ink-2">Vos informations sont utilisées uniquement pour traiter votre demande de support.</p>
      </form>
    </div>
    <div className="mt-16 border-t border-line pt-8 text-sm text-ink-2">Besoin de retrouver vos achats ? <Link to="/profil" className="text-ink underline underline-offset-4">Consulter mon compte</Link>.</div>
  </div>;
}
