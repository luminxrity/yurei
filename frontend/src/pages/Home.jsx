import React from "react";
import { Link } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { Lines, Reveal, Eyebrow } from "../components/Motion";
import Card3D, { CARD_COLORS } from "../components/Card3D";
import ProductCard from "../components/ProductCard";
import { useApp } from "../lib/store";

const FEATURED = ["pull-essential", "shinobi-jacket", "kage-tee", "ronin-pant"];
const WRAP = "mx-auto max-w-[1320px] px-5 sm:px-10";
const H2 = "font-display text-4xl font-light leading-[1.05] sm:text-5xl lg:text-6xl";
const FAQ = [
  ["Paiement", "Le paiement est effectué par carte bancaire via Stripe."],
  ["Compte membre", "Votre compte conserve votre numéro de membre, vos tailles, vos commandes et votre garde-robe."],
  ["Accès anticipé", "Les collections en accès anticipé sont réservées aux rangs Spectre et Légende avant leur ouverture à tous."],
  ["Retours & livraison", "Les informations de livraison et de retour sont communiquées au moment de la commande."],
];
const TIERS = [
  {name:"Écho", points:"Dès l'inscription", perks:["Carte membre à vie","10 points par euro dépensé"]},
  {name:"Ombre", points:"500 points", perks:["3 % de remise","Personnalisation de carte"]},
  {name:"Spectre", points:"1 500 points", perks:["5 % de remise","Accès anticipé aux drops"]},
  {name:"Légende", points:"4 000 points", perks:["10 % de remise","Points multipliés par 1,5","Accès anticipé"]},
];

function Hero() {
  return <section className="relative flex min-h-[720px] h-[92svh] flex-col justify-end overflow-hidden bg-stone" data-testid="hero">
    <img src="/assets/brand/hero-pierre.webp" alt="Campagne YUREI — Édition Essential" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-[72%_top]" />
    <div className="absolute inset-0 bg-gradient-to-t from-[#eee8de]/95 via-[#eee8de]/25 to-transparent" />
    <div className="relative mx-auto w-full max-w-[1440px] px-5 pb-16 sm:px-10 sm:pb-24">
      <Reveal><Eyebrow>YUREI · Édition Essential</Eyebrow></Reveal>
      <h1 className="mt-5 max-w-4xl font-display text-6xl font-light leading-[0.94] sm:text-7xl lg:text-[8rem]" data-testid="hero-title"><Lines lines={["L'essentiel","sans compromis."]} delay={0.15}/></h1>
      <Reveal delay={0.35}><p className="mt-7 max-w-md text-sm leading-relaxed text-ink-2 sm:text-base">Des silhouettes pensées pour durer. Une identité qui ne suit pas le bruit.</p></Reveal>
      <Reveal delay={0.45}><div className="mt-9 flex flex-wrap gap-5"><Link to="/shop" className="btn-primary">Explorer le shop</Link><Link to="/collection/essential" className="link-u self-center">Découvrir l'édition</Link></div></Reveal>
    </div>
    <div className="label absolute bottom-6 right-6 hidden sm:block">01 / YUREI STUDIO</div>
  </section>;
}
function Selection() {
  const {catalog}=useApp();
  const items=FEATURED.map(s=>catalog.products.find(p=>p.slug===s)).filter(Boolean);
  return <section className={`sec ${WRAP}`} data-testid="selection-section">
    <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><Eyebrow>La sélection</Eyebrow><h2 className={`mt-4 ${H2}`}>Les pièces à porter.<br/>Les pièces à garder.</h2></div><Link to="/shop" className="link-u">Voir tout le shop</Link></div>
    <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-8 lg:grid-cols-4">{items.map(p=><ProductCard key={p.slug} product={p}/>)}</div>
  </section>;
}
function Manifesto() {
  return <section className="sec border-y border-line bg-[#e5ddd1]" data-testid="manifesto-section"><div className={`${WRAP} grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24`}>
    <Eyebrow>Notre approche</Eyebrow><div><h2 className={H2}>Moins de bruit.<br/>Plus de présence.</h2><p className="mt-8 max-w-2xl text-base leading-relaxed text-ink-2">YUREI explore un vestiaire streetwear précis et fonctionnel. Des volumes affirmés, des matières choisies et des détails discrets : chaque pièce trouve sa place sans en faire trop.</p><Link to="/shop" className="link-u mt-10">Trouver sa silhouette</Link></div>
  </div></section>;
}
function Membership() {
  const {user}=useApp();
  return <section id="club" className={`sec ${WRAP}`} data-testid="membership-section">
    <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-24"><div><Eyebrow>Le programme YUREI</Eyebrow><h2 className={`mt-5 ${H2}`}>Un peu plus qu'un compte.</h2><p className="mt-7 max-w-lg text-[15px] leading-relaxed text-ink-2">Chaque achat vous fait avancer. Votre numéro de membre reste le vôtre, vos points débloquent des avantages et votre historique rassemble les pièces qui vous accompagnent.</p><Link to={user?"/profil?tab=carte":"/connexion?mode=register"} className="link-u mt-10">{user?"Accéder à mon espace":"Rejoindre le club"}</Link></div>
    <div className="mx-auto w-full max-w-[520px]"><Card3D data={user||{pseudo:"Membre YUREI",points:0,member_number:"0001",tier:{name:"Écho"},card:{color:"albatre",finish:"mat"}}}/></div></div>
  </section>;
}
function Tiers() {
  return <section id="rangs" className="sec border-t border-line" data-testid="tiers-section"><div className={WRAP}><Eyebrow>Les avantages</Eyebrow><h2 className={`mt-5 ${H2}`}>Votre fidélité prend forme.</h2>
    <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{TIERS.map((t,i)=><Reveal key={t.name} delay={i*.06} className="rounded-md border border-line bg-[#f2ede5] p-6 sm:p-7"><div className="label text-ink-2">0{i+1} / {t.points}</div><h3 className="mt-8 font-display text-3xl">{t.name}</h3><ul className="mt-5 space-y-3 text-sm text-ink-2">{t.perks.map(x=><li key={x}>— {x}</li>)}</ul></Reveal>)}</div>
  </div></section>;
}
function Faq() {
  return <section id="faq" className="sec border-t border-line" data-testid="faq-section"><div className={`${WRAP} grid gap-12 lg:grid-cols-[0.8fr_1.2fr]`}><div><Eyebrow>Besoin d'aide ?</Eyebrow><h2 className={`mt-5 ${H2}`}>Questions<br/>fréquentes.</h2></div><Accordion type="single" collapsible className="w-full border-t border-line">{FAQ.map(([q,a])=><AccordionItem key={q} value={q} className="border-line"><AccordionTrigger className="py-6 text-left font-display text-2xl font-light hover:no-underline">{q}</AccordionTrigger><AccordionContent className="pb-6 text-sm leading-relaxed text-ink-2">{a}</AccordionContent></AccordionItem>)}</Accordion></div></section>;
}
export default function Home() {
  return <div data-testid="home-page"><Hero/><Selection/><Manifesto/><Membership/><Tiers/><Faq/><section className="sec border-t border-line px-5 text-center sm:px-10" data-testid="final-cta"><Eyebrow>YUREI STUDIO</Eyebrow><h2 className="mt-5 font-display text-5xl font-light sm:text-6xl lg:text-7xl">Votre prochaine pièce<br/>commence ici.</h2><Link to="/shop" className="btn-primary mt-10">Entrer dans le shop</Link></section></div>;
}
