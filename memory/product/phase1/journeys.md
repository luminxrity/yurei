# Phase 1 — Journeys (acceptance)

- id: JRN-1
  steps: Open the home page on desktop (1440px), look at the first screen.
  expected: One full-screen light stone photo (model in white YR sweatshirt + black cargo, framed head to thigh, face and both "YUREI" cuffs visible, not cropped), title "Édition Essential" in a serif font, an underlined "Découvrir" text link, no filled button, no paragraph, no 3D card. Header is transparent over the photo; logo YR+YUREI in anthracite is centred; left links exactly "Collections", "Le Club", "FAQ"; right "Compte" and "Panier (0)" as plain text, no icons, no count bubble.

- id: JRN-2
  steps: On home, click "Découvrir". Go back, scroll down past the hero.
  expected: "Découvrir" opens /collection/essential. After scrolling, the header gets the #F9F8F6 background with a hairline bottom border. No scrolling marquee exists on the page.

- id: JRN-3
  steps: Scroll the whole home page.
  expected: Sections sélection, avatar, tailles, badges, rangs, carte, FAQ and final CTA are all present with their original texts; sections fade in slowly (no slide/parallax); each section has ≥100px vertical padding; badges are square hairline tiles; sélection shows 2 products per row on desktop; rank perks read exactly as REQ-57 (no "Icônes", no "Bordeaux", no "Holographique", no "Lueur").

- id: JRN-4
  steps: On any page, inspect computed styles of buttons, cards, images, inputs, panels, body.
  expected: Page background #F9F8F6 (rgb 249,248,246); main text #1A1A1A; secondary text #6E6D6A; no rgb(0,0,0) or rgb(255,255,255) colours/backgrounds; no gradient backgrounds; no glowing or heavy box-shadow; border-radius ≤ 2px; titles in Cormorant Garamond, body/prices in Inter; uppercase labels/buttons letter-spacing ≈0.08em; no Bodoni Moda / Space Mono requested.

- id: JRN-5
  steps: Open /shop, then a collection page, then hover a product card in the collection grid.
  expected: Collection rows have no frame, no round arrow icon, no "01" index, status and code as small grey text. Collection page keeps the avatar/3D stage on a flat #F0EEE9 backdrop with text-only controls (Look Noir / Look Blanc / Partager / Rejouer). Grid shows max 3 cards per row, each = 3:4 photo (no 3D canvas, no "3D" badge), name then small price, left-aligned. Hover cross-fades to the back photo slowly (or zooms to scale 1.03 if no back photo).

- id: JRN-6
  steps: Open a product page, switch views Face/Dos/Profil (and 3D if available), pick a colour, pick a size, click "Ajouter au panier", then open the cart via "Panier (1)".
  expected: View tabs and Wishlist are text controls without icons; swatches are small flat solid squares; price in Inter; "Prix provisoire" and "Paiement sécurisé par Stripe · 10 points par euro dépensé" in small grey text. Toast confirms "<nom> ajouté au panier" with square corners and no shadow. Header now reads "Panier (1)". Cart page is restyled and checkout button still starts the Stripe flow.

- id: JRN-7
  steps: On a product page, click "Ajouter au panier" without choosing a size. Open an early-access or coming-soon piece as a guest.
  expected: Toast "Choisissez une taille" in palette (no red). Locked piece shows "Accès anticipé : rangs Spectre et Légende" or "Bientôt disponible" as grey text, no lock icon, no add-to-cart button.

- id: JRN-8
  steps: Log in as a regular client, open Profil → Carte, rotate the card by dragging, try the tints and finishes, save.
  expected: Header shows "Compte" linking to /profil and no "Atelier". Card is flat monochrome with YR monogram, no icon picker, no auto-rotation; tints Albâtre/Pierre available at Écho, Graphite/Anthracite and Satiné/Gaufré locked according to rank; saving an allowed choice persists after reload.

- id: JRN-9
  steps: A user whose stored card is legacy (e.g. color "bordeaux", finish "holo", icon "couronne") opens Profil → Carte.
  expected: The card renders as Anthracite / Gaufré with the YR monogram, no error, and saving works.

- id: JRN-10
  steps: Log in as admin, check the header, open /admin (Atelier), open a collection and a piece editor.
  expected: Header shows "Atelier". Every text, field, button and table in Atelier is legible on the alabaster palette (no white-on-light text), square corners, no crimson; editing and saving a field still works.

- id: JRN-11
  steps: Open home, /shop, a collection, a product, /panier, /connexion, /profil on a 390px mobile viewport; open the mobile menu.
  expected: No horizontal overflow; logo centred, "Panier (n)" visible; "Menu" text opens an alabaster full-width menu with Collections, Le Club, FAQ, Compte; hero photo keeps the model visible; grids are 1–2 columns.

- id: JRN-12
  steps: Log in/out flows on /connexion with a wrong password, then a correct one.
  expected: Error message shown in anthracite text (no red); fields square with hairline border, focus = anthracite border; correct login redirects as before.
