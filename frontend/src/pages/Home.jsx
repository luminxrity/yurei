import React from "react";
import { Link } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { Lines, Reveal, Eyebrow } from "../components/Motion";
import Card3D from "../components/Card3D";
import ProductCard from "../components/ProductCard";
import { useApp } from "../lib/store";

const FEATURED = ["pull-essential", "shinobi-jacket", "kage-tee", "ronin-pant"];
const WRAP = "mx-auto max-w-[1320px] px-5 sm:px-10";
const H2 = "font-display text-3xl leading-tight sm:text-4xl lg:text-5xl";
const FAQ = [
  ["Paiement", "Le paiement est effectué par carte bancaire via Stripe."],
  ["Compte membre", "Votre compte conserve votre numéro de membre, vos tailles, vos commandes et votre garde-robe."],
  ["Accès anticipé", "Les collections en accès anticipé sont réservées aux rangs Spectre et Légende avant leur ouverture à tous."],
  ["Retours et livraison", "Les conditions de livraison et de retour sont précisées avant la validation de votre commande."],
];

function Hero() {
  return (
    <section className="relative flex min-h-[620px] h-[82svh] flex-col justify-end overflow-hidden bg-stone" data-testid="hero">
      <img src="/assets/brand/hero-pierre.webp" alt="Collection YUREI" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-[72%_top]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#f4f2ed]/95 via-[#f4f2ed]/25 to-transparent" />
      <div className="relative mx-auto w-full max-w-[1440px] px-5 pb-14 sm:px-10 sm:pb-20">
        <Eyebrow>YUREI · Collection</Eyebrow>
        <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] sm:text-6xl lg:text-7xl" data-testid="hero-title">
          <Lines lines={["Des essentiels,", "faits pour durer."]} />
        </h1>
        <p className="mt-6 max-w-md text-sm leading-relaxed text-ink-2 sm:text-base">
          Un vestiaire contemporain, des coupes précises et des détails maîtrisés.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link to="/shop" className="btn-primary">Voir les collections</Link>
          <Link to="/collection/essential" className="link-u self-center">Découvrir Essential</Link>
        </div>
      </div>
    </section>
  );
}

function Selection() {
  const { catalog } = useApp();
  const items = FEATURED.map((slug) => catalog.products.find((product) => product.slug === slug)).filter(Boolean);
  return (
    <section className={`sec ${WRAP}`} data-testid="selection-section">
      <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div><Eyebrow>À découvrir</Eyebrow><h2 className={`mt-3 ${H2}`}>Sélection YUREI</h2></div>
        <Link to="/shop" className="link-u">Toutes les pièces</Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-7 lg:grid-cols-4">
        {items.map((product) => <ProductCard key={product.slug} product={product} />)}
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
          <h2 className={H2}>Un vestiaire simple et fonctionnel.</h2>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-ink-2 sm:text-base">
            YUREI développe des vêtements aux lignes sobres et aux volumes équilibrés. Chaque pièce est pensée pour être portée facilement, seule ou au quotidien.
          </p>
          <Link to="/shop" className="link-u mt-8">Explorer les collections</Link>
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
          <h2 className={`mt-3 ${H2}`}>Des avantages à chaque commande.</h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-ink-2 sm:text-base">
            Retrouvez vos commandes, vos tailles et vos points dans un espace personnel. Votre fidélité vous donne accès à des avantages et à certaines collections en avant-première.
          </p>
          <Link to={user ? "/profil?tab=carte" : "/connexion?mode=register"} className="link-u mt-8">
            {user ? "Voir mon compte" : "Créer un compte"}
          </Link>
        </div>
        <div className="mx-auto w-full max-w-[480px]">
          <Card3D data={preview} />
        </div>
      </div>
    </section>
  );
}

function Tiers() {
  const tiers = [
    { name: "Écho", threshold: "À l'inscription", benefits: ["Carte membre", "Points sur les achats"] },
    { name: "Ombre", threshold: "500 points", benefits: ["3 % de remise", "Personnalisation de carte"] },
    { name: "Spectre", threshold: "1 500 points", benefits: ["5 % de remise", "Accès anticipé"] },
    { name: "Légende", threshold: "4 000 points", benefits: ["10 % de remise", "Points multipliés par 1,5", "Accès anticipé"] },
  ];
  return (
    <section id="rangs" className="sec border-t border-line" data-testid="tiers-section">
      <div className={WRAP}>
        <Eyebrow>Programme membre</Eyebrow>
        <h2 className={`mt-3 ${H2}`}>Les niveaux de fidélité</h2>
        <div className="mt-10 grid gap-0 border-y border-line sm:grid-cols-2 lg:grid-cols-4">
          {tiers.map((tier, index) => (
            <div key={tier.name} className="border-b border-line p-5 sm:border-r lg:border-b-0">
              <div className="text-xs text-ink-2">{tier.threshold}</div>
              <h3 className="mt-4 text-lg font-semibold">{tier.name}</h3>
              <ul className="mt-4 space-y-2 text-sm text-ink-2">
                {tier.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="sec border-t border-line" data-testid="faq-section">
      <div className={`${WRAP} grid gap-10 lg:grid-cols-[0.7fr_1.3fr]`}>
        <div><Eyebrow>Assistance</Eyebrow><h2 className={`mt-3 ${H2}`}>Questions fréquentes</h2></div>
        <Accordion type="single" collapsible className="w-full border-t border-line">
          {FAQ.map(([question, answer]) => (
            <AccordionItem key={question} value={question} className="border-line">
              <AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline">{question}</AccordionTrigger>
              <AccordionContent className="pb-5 text-sm leading-relaxed text-ink-2">{answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div data-testid="home-page">
      <Hero />
      <Selection />
      <Manifesto />
      <Membership />
      <Tiers />
      <Faq />
      <section className="border-t border-line px-5 py-20 text-center sm:px-10" data-testid="final-cta">
        <Eyebrow>YUREI</Eyebrow>
        <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-5xl">Découvrez les collections.</h2>
        <Link to="/shop" className="btn-primary mt-8">Voir les collections</Link>
      </section>
    </div>
  );
}
