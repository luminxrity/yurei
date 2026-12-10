# Phase 1 — Refonte direction artistique "Maison"

Version: phase-1
Goal: rewrite the entire UI of YUREI into a calm, editorial, quasi-monochrome luxury look, on every page, without changing routes, APIs, data or copy (except hero + rank perks). Context and decisions: ../overview.md.

## Functional requirements

### Palette & effects (F-1)
- REQ-1 [always] The system shall use #F9F8F6 as the main page background on every page.
- REQ-2 [always] The system shall use #F0EEE9 as the secondary background (alternate sections, image/stage backdrops, panels).
- REQ-3 [always] The system shall render main text in #1A1A1A.
- REQ-4 [always] The system shall render secondary text in #6E6D6A.
- REQ-5 [always] The system shall render no #000000 colour in the UI.
- REQ-6 [always] The system shall render no #FFFFFF colour in the UI.
- REQ-7 [always] The system shall render no vivid accent colour (the crimson/red family is removed everywhere, including errors and selection highlight).
- REQ-8 [always] The system shall render no CSS gradient on UI surfaces.
- REQ-9 [always] The system shall render no glow effect (no coloured text-shadow, no glowing box-shadow, no "lueur" animation).
- REQ-10 [always] The system shall render no grain/noise overlay.

### Cleanup (F-2)
- REQ-11 [always] The system shall render no heavy box-shadow on buttons, cards, panels, images or popovers.
- REQ-12 [always] The system shall render buttons, cards, images, inputs, chips and panels with a border-radius of 0px (2px max).
- REQ-13 [always] The system shall show no marketing badge, no star rating and no decorative icon (lucide icons removed from the visible UI).
- REQ-14 [always] The system shall show no numeric bubble on the cart (count only in the "Panier (n)" text).
- REQ-15 [always] The system shall show no decorative index counters ("01", "02"…) on collection rows.
- REQ-16 [always] The system shall show no "3D" badge on product cards.

### Header & footer (F-3)
- REQ-17 [always] The system shall show the YR+YUREI logo recoloured in #1A1A1A, centred in the header.
- REQ-18 [always] The system shall show exactly three navigation links in the header: "Collections" (/shop), "Le Club" (home club section, first of avatar/rangs/carte), "FAQ" (home FAQ).
- REQ-19 [always] The system shall show "Panier (n)" as plain text where n is the total quantity in the cart, "Panier (0)" when empty.
- REQ-20 [always] The system shall show "Compte" as plain text linking to /connexion when logged out.
- REQ-21 [state] While a user is logged in, the system shall link "Compte" to /profil.
- REQ-22 [state] While an admin is logged in, the system shall show an "Atelier" text link to /admin.
- REQ-23 [unwanted] If the visitor is not an admin, then the system shall not show "Atelier".
- REQ-24 [event] When the mobile menu toggle ("Menu" text) is pressed, the system shall open a full-width alabaster menu listing Collections, Le Club, FAQ, Compte (interpreted).
- REQ-25 [always] The system shall render a clean footer (hairline top border, small grey text, links Collections / Profil / FAQ, existing tagline) without the giant background "yurei" word.

### Typography (F-4)
- REQ-26 [always] The system shall render main titles and the brand name in Cormorant Garamond at weight 300 or 400.
- REQ-27 [always] The system shall render body text, prices, labels and buttons in Inter at weight 300 or 400 (500 max for small labels).
- REQ-28 [always] The system shall apply letter-spacing 0.08em to uppercase titles, labels, navigation links and buttons.
- REQ-29 [always] The system shall load no Bodoni Moda and no Space Mono font.

### Spacing (F-5)
- REQ-30 [always] The system shall give every major section a padding-top and padding-bottom between 100px and 140px (≥100px on mobile, ~140px on desktop).

### Hero (F-6)
- REQ-31 [always] The system shall show on the home page one single full-screen image (100vh) using the new stone-background editorial photo, stored locally under /assets/brand/.
- REQ-32 [always] The system shall show the hero title "Édition Essential" in Cormorant Garamond.
- REQ-33 [always] The system shall show under the title an underlined text link "Découvrir" with no filled button.
- REQ-34 [event] When "Découvrir" is clicked, the system shall open /collection/essential (interpreted).
- REQ-35 [always] The system shall show no paragraph, no secondary button and no 3D card inside the hero.
- REQ-36 [state] While the home page is scrolled less than ~40px, the system shall render the header transparent over the hero (interpreted).
- REQ-37 [state] While the home page is scrolled further, the system shall render the header with the alabaster background and a hairline bottom border (interpreted).

### Product grids (F-7)
- REQ-38 [always] The system shall show at most 3 product cards per row on any grid (home sélection: 2 per row; collection grid: 3; "Compléter le look": 3) (interpreted).
- REQ-39 [always] The system shall render product cards without frame or border: photo in 3:4 portrait ratio on #F0EEE9, name below, price below in small Inter, all left-aligned.
- REQ-40 [always] The system shall show only photos in grid cards (no 3D canvas inside cards).
- REQ-41 [event] When a product card with a back photo is hovered, the system shall cross-fade softly to the back photo.
- REQ-42 [event] When a product card without a back photo is hovered, the system shall scale the photo slowly to 1.03.
- REQ-43 [unwanted] If a product has no photo, then the system shall show an empty #F0EEE9 block with no broken image.
- REQ-44 [always] The system shall keep the 3D viewer on the product page and the 3D/realistic avatar stage on the collection page, on flat #F0EEE9 backdrops.

### Micro-interactions (F-8)
- REQ-45 [always] The system shall use `transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1)` for interactive state changes (image zoom/crossfade may use the same curve up to 1.2s) (interpreted).
- REQ-46 [always] The system shall reveal sections and titles with slow simple opacity fades only (no slide-up masks, no parallax).
- REQ-47 [always] The system shall run no automatic rotation on the loyalty card (drag-to-rotate stays).
- REQ-48 [always] The system shall have no bouncing, rotating or lifting hover effects (no translateY, no rotate on hover).

### Loyalty card & ranks (F-9)
- REQ-49 [always] The system shall offer card tints Albâtre and Pierre from rank Écho (0 pts), Graphite from Ombre (500), Anthracite from Spectre (1500), each rendered as a flat solid colour.
- REQ-50 [always] The system shall offer finishes Mat (all ranks), Satiné (Spectre, 1500), Gaufré (Légende, 4000).
- REQ-51 [always] The system shall render Satiné as a faint static colourless sheen (≤6% opacity), never a coloured gradient or animation.
- REQ-52 [always] The system shall render Gaufré as tone-on-tone relief on the monogram and member number.
- REQ-53 [always] The system shall show the YR monogram on the card instead of any icon.
- REQ-54 [always] The system shall show no icon choice in the profile card customisation.
- REQ-55 [unwanted] If a user picks a tint or finish above their rank, then the system shall reject it server-side as today.
- REQ-56 [unwanted] If a stored card uses a legacy value (nuit, violet, glace, encre, bordeaux, lueur, holo, any icon), then the system shall display and save it as its mapped new value (nuit→albâtre, violet→pierre, glace→graphite, encre→anthracite, bordeaux→anthracite, lueur→satiné, holo→gaufré, icon ignored).
- REQ-57 [always] The system shall show these rank perks on the home "rangs" section — Écho: "Carte membre et numéro à vie", "10 points par euro dépensé", "Teintes de carte Albâtre et Pierre"; Ombre: "-3 % sur toute la boutique", "Teinte de carte Graphite"; Spectre: "-5 % sur toute la boutique", "Accès anticipé aux drops", "Teinte de carte Anthracite", "Finition de carte Satinée"; Légende: "-10 % sur toute la boutique", "Accès anticipé aux drops", "Points x1,5 sur chaque achat", "Finition de carte Gaufrée".

### Functional info (F-10)
- REQ-58 [always] The system shall show the statuses "Accès anticipé" and "Bientôt" as small grey text without pill and without lock icon.
- REQ-59 [always] The system shall show collection codes (D01…) as small grey text.
- REQ-60 [state] While a user has a rank discount, the system shall show the discounted price with the original price struck through in grey and the "-x % Rang" mention in small grey text.
- REQ-61 [always] The system shall keep "Prix provisoire" and "Paiement sécurisé par Stripe · 10 points par euro dépensé" as small grey text.
- REQ-62 [always] The system shall keep purchase blocking for early-access / coming-soon pieces exactly as today.

### Copy & sections (F-11, F-12)
- REQ-63 [always] The system shall keep every on-screen text word for word, except the hero (REQ-32/33) and rank perks (REQ-57).
- REQ-64 [always] The system shall keep every home section (sélection, avatar, tailles, badges, rangs, carte, FAQ, final CTA) restyled.
- REQ-65 [always] The system shall show no scrolling marquee on the home page.
- REQ-66 [always] The system shall render home badges as square hairline tiles without rotation (interpreted).

### Coverage (F-13)
- REQ-67 [always] The system shall apply the new style to Home, Shop, Collection, Product, Cart, Auth, Profile, Payment success/cancel pages.
- REQ-68 [always] The system shall render the Admin "Atelier" fully legible on the new palette with shared buttons/fields/panels (no layout redesign).
- REQ-69 [always] The system shall style toasts with the alabaster/anthracite palette, square corners, no shadow.
- REQ-70 [always] The system shall render the shared look image (Partager, 1080×1920) with the new palette and typography (interpreted).
- REQ-71 [always] The system shall render product page view tabs (3D / Face / Dos / Profil) and wishlist as text controls without icons.
- REQ-72 [always] The system shall render colour swatches as small flat solid squares with an anthracite outline on the selected one.

## Quality requirements
```
Q-1  Tag: Regression.Functional
     Scale: core flows broken (browse → product → size → cart → checkout start; login; profile card save; admin edit)
     Meter: e2e browser run, 1 pass
     Must: 0
     Plan: 0
Q-2  Tag: Visual.Legibility
     Scale: visible text elements with contrast < 4.5:1 against their background (incl. Admin)
     Meter: e2e DOM scan + screenshots on all routes
     Must: 0 on body text
     Plan: 0
Q-3  Tag: Visual.Purity
     Scale: occurrences of #000/#fff, gradients, glow shadows, radius > 2px on buttons/cards/images/inputs
     Meter: computed-style scan on all routes
     Must: 0 (3D canvas internals excluded)
     Plan: 0
Q-4  Tag: Image.Quality
     Scale: product/hero images stretched, cropped mid-garment or pixelated
     Meter: human + screenshots desktop 1440 & mobile 390
     Must: 0 stretched; hero model fully visible on desktop and mobile
     Plan: 0
Q-5  Tag: Responsive.Mobile
     Scale: horizontal overflow or overlapping header items at 390px width
     Meter: e2e mobile viewport on all routes
     Must: 0
     Plan: 0
Q-6  Tag: Performance.Hero
     Scale: hero image weight
     Meter: network panel
     Must: ≤ 600 KB
     Plan: ≤ 350 KB (webp)
```
