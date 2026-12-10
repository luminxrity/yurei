# Phase 2 — Journeys (POC)

- id: JRN-101
  steps: Open /prototype-avatar as a guest on desktop.
  expected: A sculptural mannequin (realistic body, serene simplified face) appears on a flat stone stage within ~5 s, wearing Pull Essential Noir + Cargo Essential Noir by default (interpreted); controls are text-only in the Phase 1 style; the page is not linked from the header/footer.

- id: JRN-102
  steps: Switch Femme → Homme → Femme; cycle the 6 skin tones, 6 hairstyles, 5 hair colours, face shapes, eye colours; as Homme try each beard.
  expected: Each change updates the avatar on screen without reload; every option visibly differs; beard options only appear for Homme.

- id: JRN-103
  steps: Change height (3 levels) and build (3 levels), with pull + cargo worn; look front and back.
  expected: Body changes visibly; the garments stay fitted for all 9 combinations, no body visibly poking through the torso or legs at rest.

- id: JRN-104
  steps: Select Pull Blanc, then Cargo Blanc, then remove the pull, then remove the cargo, then wear both Noir again.
  expected: Each change appears in under ~0.5 s; the pull shows the real YR chest monogram and "YUREI" cuffs from the product photos; the cargo shows its pockets and YR logo; wearing one piece alone works.

- id: JRN-105
  steps: Drag horizontally on the stage.
  expected: The avatar rotates 360° around its vertical axis; the back of the garments shows the back product photos.

- id: JRN-106
  steps: Click "Défilé"; click it again mid-way.
  expected: The avatar walks toward the camera ~3–5 s, does a half-turn showing the back, turns front; garments follow legs and arms during the walk; the second click restarts the runway from the beginning.

- id: JRN-107
  steps: Open /prototype-avatar on a 390px mobile viewport, change a few options, drag the stage.
  expected: Stage and options usable, no horizontal overflow, drag rotates the avatar.

- id: JRN-108
  steps: Block one avatar asset request (or simulate a load error).
  expected: The stage shows "Avatar indisponible pour le moment" instead of a blank or broken canvas.

- id: JRN-110
  steps: Open /prototype-avatar (v2) and /prototype-avatar-v1 side by side, Femme and Homme, pull + cargo Blanc then Noir, front, back and mid-walk.
  expected: v2 body is slim fashion-model proportioned with a realistic serene face; pull visibly oversized (dropped shoulders, ease, no bust/muscle showing); cargo wide-leg with clean texture, pockets + YR readable from front; white sneakers; soft light. All v1 options still present.

- id: JRN-109
  steps: Check the site outside the prototype: profile avatar tab, collection page stage, product page.
  expected: Unchanged from Phase 1 (this POC touches nothing else); network panel shows no fal.ai / AI call from /prototype-avatar.
