# Requirements: YUREI — Refonte direction artistique "Maison" (itération 4)

Existing app (see /app/memory/PRD.md for the full functional history: shop by collections, 3D product viewer, realistic avatar runway, loyalty card + ranks, Stripe checkout, admin "Atelier").
This iteration is a **visual / UI rewrite only**. Functional structure, routes, APIs, data and copy stay as they are, except where listed below.

## Core Value
A calm, editorial, ultra-premium fashion-house look (Acne Studios / Jacquemus / Toteme / Saint Laurent references) that removes every "generic / AI" trait — the clothes breathe, nothing shouts.

## Personas & Roles
- Visitor / client (FR-speaking, fashion-literate): browses collections, product pages, cart, profile (avatar, card, sizes).
- Admin: uses the "Atelier" back-office (must stay fully usable and legible on the new palette).

## Features
| id | feature | persona | phase |
|---|---|---|---|
| F-1 | Palette: background alabaster #F9F8F6, secondary stone #F0EEE9, text anthracite #1A1A1A, secondary text warm grey #6E6D6A. No #000000 / #FFFFFF anywhere. No vivid accent (crimson removed), no gradients, no glow, no grain. Quasi-monochrome. | all | 1 |
| F-2 | Cleanup: no heavy box-shadow; buttons, cards, images, inputs, panels at border-radius 0 (2px max); remove marketing badges, decorative icons, aggressive pop-ups, counters (cart count bubble, "01/02" indexes, "3D" badges, marquee ✦) | all | 1 |
| F-3 | Header: YR+YUREI logo recoloured anthracite, centred; left: Collections · Le Club · FAQ; right, plain text: "Compte", "Panier (n)", "Atelier" (admin only). No icons. | all | 1 |
| F-4 | Typography: Cormorant Garamond (titles, brand) + Inter (body, prices, labels, buttons); weights 300/400; letter-spacing 0.08em on uppercase titles/labels and buttons. Bodoni Moda + Space Mono removed. | all | 1 |
| F-5 | Spacing: section padding-top/bottom ≥100px (mobile) to 140px (desktop); generous whitespace | all | 1 |
| F-6 | Hero: one full-screen HD image (new light editorial photo: same model + real YR garments on stone background), title "Édition Essential", discreet underlined link "Découvrir". No filled button, no paragraph, no 3D card in hero. | visitor | 1 |
| F-7 | Product grids: max 2–3 per row, wide gaps, no frames; photo only (portrait 3:4), name below, small price, left-aligned. Hover: back photo crossfade (or scale 1.03 if no back photo). 3D removed from grid cards; 3D stays on product page and collection page. | visitor | 1 |
| F-8 | Micro-interactions: slow silent transitions `all 0.5s cubic-bezier(0.16, 1, 0.3, 1)`; scroll reveals become slow simple fades; no parallax, no masked slide-up titles, no auto-rotation, no bouncy/rotating hovers | all | 1 |
| F-9 | Loyalty card monochrome: tints Albâtre, Pierre (Écho), Graphite (Ombre), Anthracite (Spectre); finishes Mat (all), Satiné (Spectre), Gaufré (Légende); YR monogram replaces icons (icon choice removed). Same rank gating. Existing saved cards mapped to new tints. Home "rangs" perks text updated accordingly. | client | 1 |
| F-10 | Functional info kept as small discreet grey text, no pill, no icon: Accès anticipé / Bientôt status, collection codes (D01…), rank discount strike-through, "Prix provisoire", "10 points par euro". | visitor | 1 |
| F-11 | Copy: all texts kept word for word, except the hero (F-6) and the rank perks (F-9) | all | 1 |
| F-12 | Home: all sections kept and restyled; only the scrolling marquee is removed | visitor | 1 |
| F-13 | Applied on every page: Home, Shop, Collection, Product, Cart, Auth, Profile, Payment result, Admin (legibility pass with new palette/components, no layout redesign), footer, mobile menu, toasts, share-look image | all | 1 |

### Iteration 5 (confirmed Dec 2026)
| id | feature | persona | phase |
|---|---|---|---|
| F-14 | Predefined-parts 3D avatar ("mannequin de mode sculptural": realistic body, serene simplified sculpted face). Options: homme/femme, 6 skin tones, 6 hairstyles, 5 hair colours, face shape, eyes, beard, morphology (height + build, 3 levels each) | client | 2 (POC) → 4 |
| F-15 | Instant dressing: one 3D garment template per kind (crew/pull, tee, hoodie, jacket, cargo, jogger, beanie, cap, mitts) skinned to the avatar rig, covered with the real photos of each piece (front/back/side); follows the walk; same cut per kind | client | 2 (pull + cargo) → 4 (all) |
| F-16 | Rotate (drag) + short runway (walk in, half-turn) with predefined animation | client | 2 → 4 |
| F-17 | Remove the whole old AI pipeline (fal.ai look 3D + rigging, Nano Banana avatar photo, "Tout générer en réaliste", "Générer la 3D" in Atelier, look generation endpoints/limits); migrate stored avatar configs | admin/client | 4 |
| F-18 | Product page 3D = the piece worn by the client's avatar (or default YUREI mannequin homme/femme for guests), rotatable | visitor | 4 |
| F-19 | Recreate the 18 D01–D03 packshots (9 pieces × front/back) in HD on stone background from the small cropped originals; each planche validated by the user before integration | visitor | 3 |
| F-20 | 8 looks on stone background, 2 per collection (1 femme = hero model, 1 homme); the D04 femme look = existing tee look retouched; first look of each collection becomes its cover; dark look fallbacks replaced | visitor | 3 |
| F-21 | Lookbook page: vertical scroll, one full-screen look at a time, collection name, look number, clickable worn pieces → product pages; 4th header link "Lookbook" (Collections · Lookbook · Le Club · FAQ) | visitor | 3 |
| F-22 | Launch animation "Apparition": YR monogram emerges slowly from a soft mist, YUREI writes letter by letter, then the logo glides into the header while the hero photo is revealed; once per session, ~4s, click to skip, disabled with prefers-reduced-motion | visitor | 3 |
Not in scope (offered, not chosen): legal pages, forgot password, order email, composition/size guide, card "icône" copy fix, SEO/OG.

## Phases
- Phase 1 → full art-direction rewrite across the site → F-1…F-13. Docs: [phase1/requirement.md](phase1/requirement.md), [phase1/journeys.md](phase1/journeys.md) — DONE, e2e 10/10.
- Phase 2 (POC, user-validated) → hidden prototype page: avatar with all options + pull & cargo Essential dressed instantly + rotate + runway → F-14, F-15 (2 pieces), F-16. Docs: [phase2/requirement.md](phase2/requirement.md), [phase2/journeys.md](phase2/journeys.md)
- Phase 3 → packshots D01–D03, 8 looks + covers, Lookbook page, launch animation → F-19…F-22
- Phase 4 → avatar everywhere: all templates, profile builder, collection runway, product 3D worn, remove old AI system, migration → F-14…F-18

## UI/UX Rules
- Tokens: --bg #F9F8F6 · --bg-2 #F0EEE9 · --ink #1A1A1A · --ink-2 #6E6D6A · hairline rgba(26,26,26,0.12)
- Transactional actions (Ajouter au panier, Payer, Se connecter, Enregistrer) = flat anthracite fill, alabaster text, square. Editorial/marketing CTAs on Home = underlined text links (interpreted).
- Selected state (sizes, tints, tabs) = anthracite border/underline or fill — never colour.
- Errors shown in anthracite text (no red) (interpreted).
- Header transparent over the home hero, becomes alabaster once scrolled; solid alabaster on other pages (interpreted).
- Home "badges" become square hairline tiles (no circles, no rotation) (interpreted).
- Colour swatches on product page = small flat solid squares (no gradient).

## Integrations
None new. Hero image already generated and approved (Nano Banana; same model, white YR sweatshirt with legible "— YUREI —" cuffs, black cargo, stone room, framed head to thigh, model on the right third, empty wall on the left): https://static.prod-images.emergentagent.com/jobs/1e0fd436-2a05-4ebd-b470-ec213afa2055/images/c2898592c6c5a71d6945fcf4b029f21072c59d22f1b33aea64577587b9dbf4e9.jpeg (1264×848). Title/link go on the empty left side.
Existing integrations (Stripe, fal.ai, Nano Banana, JWT auth) untouched.

## Edge Cases
- Product without back photo → hover = slow scale 1.03.
- Product without any photo → stone block, no broken image.
- Users with legacy card values (nuit/violet/glace/encre/bordeaux, lueur/holo, icons) must still render and save.
- Admin must remain fully legible (no white-on-alabaster text left).

## Seed Data
Unchanged (collections D01–D04, existing products, admin from backend .env).
