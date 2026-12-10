import React from "react";
import { Link } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { Lines, Reveal, Eyebrow } from "../components/Motion";
import Card3D, { CARD_COLORS } from "../components/Card3D";
import ProductCard from "../components/ProductCard";
import LookStage from "../components/LookStage";
import { useLook } from "../lib/useLook";
import { useApp } from "../lib/store";

const FEATURED = ["pull-essential", "shinobi-jacket", "kage-tee", "ronin-pant"];
const WRAP = "mx-auto max-w-[1320px] px-5 sm:px-10";
const H2 = "font-display text-4xl font-light leading-[1.05] sm:text-5xl lg:text-6xl";

const TIER_UI = [
  { name: "Écho", pts: "0 pts", color: "albatre", perks: ["Carte membre et numéro à vie", "10 points par euro dépensé", "Teintes de carte Albâtre et Pierre"] },
  { name: "Ombre", pts: "500 pts", color: "graphite", perks: ["-3 % sur toute la boutique", "Teinte de carte Graphite"] },
  { name: "Spectre", pts: "1 500 pts", color: "anthracite", perks: ["-5 % sur toute la boutique", "Accès anticipé aux drops", "Teinte de carte Anthracite", "Finition de carte Satinée"] },
  { name: "Légende", pts: "4 000 pts", color: "anthracite", perks: ["-10 % sur toute la boutique", "Accès anticipé aux drops", "Points x1,5 sur chaque achat", "Finition de carte Gaufrée"] },
];

const FAQ = [
  ["Paiement", "Par carte bancaire, via Stripe. Le paiement est entièrement sécurisé."],
  ["Compte", "Un email et un mot de passe suffisent. Votre profil est créé tout de suite."],
  ["Avatar 3D", "Choisissez morphologie, teint et coiffure dans votre profil : votre avatar photo-réaliste est créé en 3D, puis défile avec chaque collection et pivote à 360°."],
  ["Accès anticipé", "Les collections en accès anticipé sont réservées aux rangs Spectre et Légende avant leur ouverture à tous."],
  ["Retours & livraison", "Nous finalisons nos conditions. Elles seront précisées ici très bientôt."],
];

function Hero() {
  return (
    <section className="relative flex h-[100svh] min-h-[600px] flex-col overflow-hidden bg-stone pt-20 sm:block sm:pt-0" data-testid="hero">
      <div className="relative min-h-0 flex-1 sm:absolute sm:inset-0">
        <img src="/assets/brand/hero-pierre.webp" alt="Édition Essential YUREI" fetchpriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[84%_0%] sm:object-[70%_0%]" data-testid="hero-image" />
      </div>
      <div className="relative px-5 pb-12 pt-8 sm:mx-auto sm:flex sm:h-full sm:max-w-[1440px] sm:items-end sm:px-10 sm:pb-[16vh] sm:pt-0">
        <div>
          <h1 className="font-display text-5xl font-light leading-none text-ink sm:text-6xl lg:text-[5.5rem]" data-testid="hero-title">
            <Lines lines={["Édition Essential"]} delay={0.2} />
          </h1>
          <Reveal delay={0.6}>
            <Link to="/collection/essential" className="link-u mt-8" data-testid="hero-discover-link">Découvrir</Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Selection() {
  const { catalog } = useApp();
  const items = FEATURED.map((s) => catalog.products.find((p) => p.slug === s)).filter(Boolean);
  return (
    <section className={`sec ${WRAP}`} data-testid="selection-section">
      <div className="mb-16 flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <Reveal><h2 className={H2}>La sélection du moment.</h2></Reveal>
        <Reveal delay={0.1}><Link to="/shop" className="link-u" data-testid="selection-all-btn">Toutes les collections</Link></Reveal>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-10 sm:gap-y-20">
        {items.map((p, i) => <Reveal key={p.slug} delay={(i % 2) * 0.1}><ProductCard product={p} /></Reveal>)}
      </div>
    </section>
  );
}

function AvatarSection() {
  const { user } = useApp();
  const { shown } = useLook("essential", "noir", user);
  return (
    <section id="club" className="sec border-t border-line" data-testid="avatar-section">
      <span id="membres" />
      <div className={`${WRAP} grid items-center gap-14 lg:grid-cols-2 lg:gap-24`}>
        <div className="stage-bg relative h-[520px] overflow-hidden sm:h-[640px]">
          <LookStage className="absolute inset-0" look={shown?.status === "ready" ? shown : null} playKey={shown?.key} fallbackImg="/assets/brand/hero-pierre.webp" imgPos="object-[78%_0%]" testid="home-avatar-3d" />
          <div className="label pointer-events-none absolute bottom-5 left-5 bg-bone px-2 py-1 text-ink">Glissez pour pivoter</div>
        </div>
        <div>
          <Reveal><Eyebrow>Votre avatar 3D</Eyebrow></Reveal>
          <Reveal delay={0.05}><h2 className={`mt-6 ${H2}`}>Votre garde-robe, toujours sous la main.</h2></Reveal>
          <Reveal delay={0.1}>
            <p className="mt-8 max-w-lg text-[15px] leading-relaxed text-ink-2">Créez un avatar photo-réaliste à votre image : morphologie, teint, coiffure. Il défile avec chaque collection, vêtu des vraies pièces, et vous le faites pivoter à 360°.</p>
          </Reveal>
          <Reveal delay={0.15} className="mt-12 flex flex-wrap gap-10">
            <Link to="/profil?tab=avatar" className="link-u" data-testid="avatar-customize-btn">Créer mon avatar</Link>
            <Link to="/collection/essential" className="link-u" data-testid="avatar-collection-btn">Voir l'Édition Essential</Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Sizes() {
  return (
    <section className="sec border-t border-line" data-testid="sizes-section">
      <div className={`${WRAP} grid gap-16 lg:grid-cols-2 lg:gap-24`}>
        <div>
          <Reveal><h2 className={H2}>Mesuré une fois. Juste à chaque fois.</h2></Reveal>
          <Reveal delay={0.1}><p className="mt-8 max-w-md text-[15px] leading-relaxed text-ink-2">Enregistrez vos tailles une fois, on s'en souvient sur chaque fiche produit.</p></Reveal>
          <Reveal delay={0.15}><Link to="/profil?tab=tailles" className="link-u mt-12" data-testid="sizes-cta">Enregistrer mes tailles</Link></Reveal>
        </div>
        <Reveal delay={0.1} className="grid grid-cols-2 border-l border-t border-line">
          {[["Haut", "M"], ["Pantalon", "30"], ["Tour de poitrine", "98 cm"], ["Coupe préférée", "Oversize"]].map(([k, v]) => (
            <div key={k} className="border-b border-r border-line p-6 sm:p-10">
              <div className="label text-ink-2">{k}</div>
              <div className="mt-4 font-display text-3xl font-light sm:text-4xl">{v}</div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Badges() {
  const { catalog } = useApp();
  return (
    <section className="sec border-t border-line" data-testid="badges-section">
      <div className={WRAP}>
        <Reveal><h2 className={H2}>Vous y étiez. C'est gravé.</h2></Reveal>
        <Reveal delay={0.05}><p className="mt-8 max-w-lg text-[15px] leading-relaxed text-ink-2">Chaque collection achetée grave un badge sur votre profil, pour toujours.</p></Reveal>
        <div className="mt-14 flex flex-wrap gap-4">
          {[...catalog.collections].sort((a, b) => a.code.localeCompare(b.code)).map((c, i) => (
            <Reveal key={c.slug} delay={i * 0.06}>
              <div className="flex h-32 w-32 flex-col justify-between border border-line p-4 hover:border-ink" data-testid={`badge-${c.slug}`}>
                <div className="text-[11px] text-ink-2">{c.code}</div>
                <div className="font-display text-xl leading-tight">{c.name}</div>
              </div>
            </Reveal>
          ))}
          <div className="flex h-32 w-32 items-end border border-dashed border-line p-4 label text-ink-2">Bientôt</div>
        </div>
      </div>
    </section>
  );
}

function Tiers() {
  return (
    <section id="rangs" className="sec border-t border-line" data-testid="tiers-section">
      <div className={WRAP}>
        <Reveal><h2 className={`max-w-2xl ${H2}`}>Quatre rangs, une ascension.</h2></Reveal>
        <div className="mt-16 grid gap-x-10 gap-y-14 md:grid-cols-2 lg:grid-cols-4">
          {TIER_UI.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08} className="border-t border-ink pt-8" >
              <div className="h-8 w-14 border border-line" style={{ background: CARD_COLORS[t.color].bg }} data-testid={`tier-swatch-${i}`} />
              <div className="mt-8 flex items-baseline justify-between"><span className="font-display text-3xl font-light">{t.name}</span><span className="label text-ink-2">{t.pts}</span></div>
              <ul className="mt-6 space-y-3 text-sm text-ink-2" data-testid={`tier-perks-${i}`}>{t.perks.map((p) => <li key={p}>{p}</li>)}</ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CardSection() {
  const { user } = useApp();
  return (
    <section id="carte" className="sec bg-stone" data-testid="card-section">
      <div className={`${WRAP} grid items-center gap-16 lg:grid-cols-2 lg:gap-24`}>
        <div>
          <Reveal><h2 className={H2}>Votre numéro, à vie.</h2></Reveal>
          <Reveal delay={0.1}><p className="mt-8 max-w-md text-[15px] leading-relaxed text-ink">Il vous est attribué à l'inscription et ne change plus jamais. Le reste de la carte, vous le personnalisez : couleur, finition, icône.</p></Reveal>
          <Reveal delay={0.15}>
            <Link to={user ? "/profil?tab=carte" : "/connexion?mode=register"} className="link-u mt-12" data-testid="card-cta">{user ? "Personnaliser ma carte" : "Créer mon compte"}</Link>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="mx-auto w-full max-w-[520px]">
          <Card3D data={user || { pseudo: "Membre", points: 4200, member_number: "0007", tier: { name: "Légende" }, card: { color: "anthracite", finish: "gaufre" } }} />
        </Reveal>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="sec" data-testid="faq-section">
      <div className={`${WRAP} grid gap-16 lg:grid-cols-[1fr_1.3fr] lg:gap-24`}>
        <div>
          <Reveal><h2 className={H2}>Questions fréquentes</h2></Reveal>
          <Reveal delay={0.05}>
            <div className="mt-12 border-t border-line pt-8">
              <div className="label text-ink-2">Ce qu'en disent nos membres</div>
              <p className="mt-4 font-display text-2xl font-light">Les premiers avis arriveront avec le drop 01.</p>
            </div>
          </Reveal>
        </div>
        <Accordion type="single" collapsible className="w-full border-t border-line">
          {FAQ.map(([q, a], i) => (
            <AccordionItem key={q} value={q} className="border-line" data-testid={`faq-item-${i}`}>
              <AccordionTrigger className="py-7 text-left font-display text-2xl font-light hover:no-underline">{q}</AccordionTrigger>
              <AccordionContent className="pb-7 text-[15px] leading-relaxed text-ink-2">{a}</AccordionContent>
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
      <AvatarSection />
      <Sizes />
      <Badges />
      <Tiers />
      <CardSection />
      <Faq />
      <section className="sec border-t border-line px-5 text-center sm:px-10" data-testid="final-cta">
        <Reveal><h2 className="font-display text-5xl font-light sm:text-6xl lg:text-7xl">Votre place vous attend.</h2></Reveal>
        <Reveal delay={0.1}><Link to="/shop" className="link-u mt-12" data-testid="final-cta-btn">Découvrir les collections</Link></Reveal>
      </section>
    </div>
  );
}
