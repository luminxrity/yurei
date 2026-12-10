# Phase 3 — Journeys

- id: JRN-201
  steps: Open /shop, then the Essentiels, Shinobi and Tsuki collection pages; hover their product cards; open Shinobi Jacket.
  expected: Every D01–D03 piece shows the new HD packshot (whole garment visible down to the hem, transparent background on stone, no grey rectangle); hover cross-fades to the HD back photo; the product page Face/Dos views show the HD photos.

- id: JRN-202
  steps: Look at the Shop rows and each collection page header/stage.
  expected: Each collection's cover is its femme look on stone (D04 = look 01, D01 = look 03, D02 = look 05, D03 = look 07); no black-marble image remains as cover or fallback anywhere (home avatar section, shop, collection, profile).

- id: JRN-203
  steps: Click "Lookbook" in the header (desktop), scroll through the whole page.
  expected: Header shows exactly Collections · Lookbook · Le Club · FAQ. Looks appear in order Look 01 → Look 08, one per screen with snap; desktop = full-height portrait photo + text side, alternating sides; each look shows collection code + name (e.g. "D02 · Shinobi"), "Look 05", and its worn pieces with names and small prices.

- id: JRN-204
  steps: In the lookbook, click "Pull Essential" on Look 02, go back, click "Ronin Pant" on Look 06.
  expected: Opens /produit/pull-essential?c=noir with Noir preselected; then /produit/ronin-pant?c=noir.

- id: JRN-205
  steps: Zoom on Look 02 cuffs and Look 01 shoulder tapes (desktop, full-size image).
  expected: Each band reads "YUREI" correctly; the fix blends with the photo (no visible patch edge).

- id: JRN-206
  steps: As admin, set the Tsuki collection to "Masquée", reload /lookbook; set it back. Set Tsuki to "Accès anticipé", reload /lookbook as a guest.
  expected: Hidden → Looks 07–08 disappear (numbering of remaining looks unchanged or recomputed consistently); early access → looks visible with "Accès anticipé" small grey text; clicking a piece shows the locked product page as before.

- id: JRN-207
  steps: Open a fresh browser session on the home page.
  expected: Alabaster screen; the YR monogram emerges slowly from a soft monochrome mist; "YUREI" appears letter by letter; the logo glides to the header logo position while the overlay dissolves on the hero; total ≈4 s; no counter/percentage; no colour/glow.

- id: JRN-208
  steps: Fresh session again; click during the intro. Then navigate to /shop and reload.
  expected: Click ends the intro within ~0.4 s; afterwards navigation and reload in the same session never replay it.

- id: JRN-209
  steps: Fresh session landing directly on /lookbook; then a fresh session with prefers-reduced-motion enabled.
  expected: Intro plays then reveals the lookbook page; with reduced motion the page shows immediately with no intro.

- id: JRN-210
  steps: On a 390px mobile viewport: fresh session on home (intro), open the menu, open Lookbook, scroll two looks, tap a piece.
  expected: Intro smooth and centred; menu lists Collections, Lookbook, Le Club, FAQ, Compte; each look fills the screen with readable text, no horizontal overflow; tapping a piece opens its product page.

- id: JRN-211
  steps: Regression: add a D01 piece to the cart and open the cart; open the profile wardrobe/wishlist.
  expected: Cart and profile thumbnails use the new HD packshots; checkout flow unchanged.
