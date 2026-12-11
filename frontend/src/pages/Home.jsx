import React from "react";
import { Link } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { Lines, Eyebrow } from "../components/Motion";
import Card3D from "../components/Card3D";
import { useApp } from "../lib/store";

const ROOT = "/assets/collections/premiere-collection/produits";
const WRAP = "mx-auto max-w-[1320px] px-5 sm:px-10";
const H2 = "font-display text-3xl leading-tight sm:text-4xl lg:text-5xl";
const PRODUCTS = [
  { id:"tee-black", name:"T-shirt YR", color:"Noir", front:"tshirt_face.png", back:"tshirt_dos.png", note:"Logo brodé · étoiles sur les manches" },
  { id:"tee-white", name:"T-shirt YR", color:"Blanc", front:"tshirt_face_blanc.png", back:"tshirt_dos_blanc.png", note:"Logo contrasté · signature au dos" },
  { id:"cap-black", name:"Casquette YR", color:"Noir", front:"casquette_face.png", back:"casquette_cote.png", note:"Logo brodé · signature latérale" },
  { id:"cap-white", name:"Casquette YR", color:"Blanc", front:"casquette_face_blanche.png", back:"casquette_cote_blanche.png", note:"Logo brodé · signature latérale" },
];
const FAQ = [
  ["Paiement", "Le paiement est effectué par carte bancaire via Stripe."],
  ["Compte membre", "Votre compte conserve votre numéro de membre, vos tailles, vos commandes et votre garde-robe."],
  ["Accès anticipé", "Les collections en accès anticipé sont réservées aux rangs Spectre et Légende avant leur ouverture à tous."],
  ["Retours et livraison", "Les conditions de livraison et de retour sont précisées avant la validation de votre commande."],
];

function ProductTile({ product, index }) {
  return (
    <Link to="/shop" className="y-piece group block" aria-label={product.name+" "+product.color}>
      <div className="y-piece__visual">
        <img src={ROOT+"/"+product.front} alt={product.name+" "+product.color} loading="lazy" className="y-piece__front" />
        <img src={ROOT+"/"+product.back} alt="" aria-hidden="true" loading="lazy" className="y-piece__back" />
        <span className="y-piece__index">0{index+1} / 04</span>
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div><h3 className="text-sm font-medium">{product.name}</h3><p className="mt-1 text-xs text-ink-2">{product.color}</p></div>
        <span className="text-lg text-ink-2 transition-transform group-hover:translate-x-1">↗</span>
      </div>
      <p className="mt-3 text-xs text-ink-2">{product.note}</p>
    </Link>
  );
}

function Hero() {
  return (
    <section className="y-original-hero" data-testid="hero">
      <div className="y-original-hero__copy">
        <Eyebrow>YUREI · Première collection</Eyebrow>
        <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] sm:text-6xl lg:text-7xl" data-testid="hero-title">
          <Lines lines={["L’allure,", "sans compromis."]} />
        </h1>
        <p className="mt-6 max-w-md text-sm leading-relaxed text-ink-2 sm:text-base">
          Des essentiels dessinés autour d’une signature. Des volumes justes, des détails précis, rien de superflu.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <Link to="/shop" className="btn-primary">Voir les pièces</Link>
          <span className="text-xs text-ink-2">Collection 001 · Noir / Blanc</span>
        </div>
      </div>
      <div className="y-original-hero__image">
        <img src={ROOT+"/tshirt_face.png"} alt="T-shirt YUREI noir, vue de face" fetchPriority="high" />
        <span>01 — YR ESSENTIAL</span>
      </div>
      <div className="y-original-hero__foot"><span>YUREI / 001</span><span>LE VÊTEMENT, DANS SA FORME ESSENTIELLE.</span></div>
    </section>
  );
}

function Selection() {
  return (
    <section id="collection" className={`sec ${WRAP}`} data-testid="selection-section">
      <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div><Eyebrow>La sélection</Eyebrow><h2 className={`mt-3 ${H2}`}>La première collection.</h2></div>
        <Link to="/shop" className="link-u">Tout le vestiaire</Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-7 lg:grid-cols-4">
        {PRODUCTS.map((product,index)=><ProductTile key={product.id} product={product} index={index}/>)}
      </div>
    </section>
  );
}

function Manifesto() {
  return (
    <section className="sec border-y border-line bg-[#ebe8e1]" data-testid="manifesto-section">
      <div className={`${WRAP} grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20`}>
        <Eyebrow>La marque</Eyebrow>
        <div>
          <h2 className={H2}>La simplicité comme signature.</h2>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-ink-2 sm:text-base">
            Une identité qui se reconnaît dans la coupe, la proportion et le détail. Des pièces pensées pour durer, sans suivre le bruit des tendances.
          </p>
          <Link to="/shop" className="link-u mt-8">Explorer la collection</Link>
        </div>
      </div>
    </section>
  );
}

function Membership() {
  const { user } = useApp();
  const preview = user || { pseudo: "Carte membre", points: 0, member_number: "—", tier: { name: "Membre" }, card: { color: "albatre", finish: "mat" } };
  return (
    <section id="club" className={`sec ${WRAP}`} data-testid="membership-section">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div>
          <Eyebrow>Programme membre</Eyebrow>
          <h2 className={`mt-3 ${H2}`}>Le privilège de rester fidèle.</h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-ink-2 sm:text-base">Un espace qui rassemble vos pièces, vos commandes et vos points. À mesure que vous avancez, de nouveaux accès et attentions s’ouvrent à vous.</p>
          <Link to={user ? "/profil?tab=carte" : "/connexion?mode=register"} className="link-u mt-8">{user ? "Voir mon compte" : "Créer un compte"}</Link>
        </div>
        <div className="mx-auto w-full max-w-[480px]"><Card3D data={preview} /></div>
      </div>
    </section>
  );
}

function Tiers() {
  const tiers = [
    { name:"Écho", threshold:"À l'inscription", benefits:["Carte membre","Points sur les achats"] },
    { name:"Ombre", threshold:"500 points", benefits:["3 % de remise","Personnalisation de carte"] },
    { name:"Spectre", threshold:"1 500 points", benefits:["5 % de remise","Accès anticipé"] },
    { name:"Légende", threshold:"4 000 points", benefits:["10 % de remise","Points multipliés par 1,5","Accès anticipé"] },
  ];
  return <section id="rangs" className="sec border-t border-line" data-testid="tiers-section"><div className={WRAP}><Eyebrow>Programme membre</Eyebrow><h2 className={`mt-3 ${H2}`}>Votre place dans le Club</h2><div className="mt-10 grid gap-0 border-y border-line sm:grid-cols-2 lg:grid-cols-4">{tiers.map(tier=><div key={tier.name} className="border-b border-line p-5 sm:border-r lg:border-b-0"><div className="text-xs text-ink-2">{tier.threshold}</div><h3 className="mt-4 text-lg font-semibold">{tier.name}</h3><ul className="mt-4 space-y-2 text-sm text-ink-2">{tier.benefits.map(b=><li key={b}>{b}</li>)}</ul></div>)}</div></div></section>;
}

function Faq() {
  return <section id="faq" className="sec border-t border-line" data-testid="faq-section"><div className={`${WRAP} grid gap-10 lg:grid-cols-[0.7fr_1.3fr]`}><div><Eyebrow>Assistance</Eyebrow><h2 className={`mt-3 ${H2}`}>Questions fréquentes</h2></div><Accordion type="single" collapsible className="w-full border-t border-line">{FAQ.map(([q,a])=><AccordionItem key={q} value={q} className="border-line"><AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline">{q}</AccordionTrigger><AccordionContent className="pb-5 text-sm leading-relaxed text-ink-2">{a}</AccordionContent></AccordionItem>)}</Accordion></div></section>;
}

export default function Home() {
  return <div data-testid="home-page"><Hero/><Selection/><Manifesto/><Membership/><Tiers/><Faq/><section className="border-t border-line px-5 py-20 text-center sm:px-10" data-testid="final-cta"><Eyebrow>YUREI</Eyebrow><h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-5xl">Trouvez votre prochaine pièce.</h2><Link to="/shop" className="btn-primary mt-8">Voir la collection</Link></section></div>;
}
