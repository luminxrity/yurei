# Phase 3 — Photos HD, Lookbook, animation de lancement

Version: phase-3
Goal: make every collection fully light and editorial (HD packshots for D01–D03, 8 stone looks, covers = looks), add a magazine-style Lookbook page, and open the site with the "Apparition" brand animation. Context: ../overview.md (F-19…F-22). Asset list + mandatory text fixes: ./assets.md. Visual rules: Phase 1 (unchanged).

## Functional requirements

### Packshots D01–D03 (F-19)
- REQ-201 [always] The system shall show the 18 validated HD packshots (assets.md) as the front/back photos of the 9 D01–D03 pieces everywhere those photos appear (grids, product page, collection list, cart, profile, admin).
- REQ-202 [always] The system shall serve these packshots with a transparent background so they sit on #F0EEE9 exactly like the D04 packshots.
- REQ-203 [always] The system shall keep the product data otherwise unchanged (slugs, colourways, prices, statuses).
- REQ-204 [unwanted] If the admin has already replaced a D01–D03 photo with an uploaded file, then the system shall keep the admin's upload (only seed paths /assets/legacy/... are switched) (interpreted).

### Looks & covers (F-20)
- REQ-205 [always] The system shall store the 8 validated looks with their collection, model (femme/homme), order and worn pieces (product slug + colourway) as listed in assets.md.
- REQ-206 [always] The system shall show "YUREI" spelled correctly on every visible brand band of the looks (cuffs of look 02, tee tapes of look 01), using the real motif from the packshots.
- REQ-207 [always] The system shall use the femme look of each collection as that collection's cover (Shop rows, collection page, anywhere `cover` is shown).
- REQ-208 [unwanted] If the admin has already set a custom uploaded cover, then the system shall keep it (only seed covers are switched) (interpreted).
- REQ-209 [always] The system shall replace every dark black-marble look fallback (look-pull.webp, look-tee.webp, edition.webp used as fallback/cover) with the stone equivalents (hero photo for the pull look, look 01 for the tee look) (interpreted).

### Lookbook page (F-21)
- REQ-210 [always] The system shall serve a Lookbook page at /lookbook.
- REQ-211 [always] The system shall show "Lookbook" as the 2nd header link, giving exactly four links: "Collections", "Lookbook", "Le Club", "FAQ" (desktop and mobile menu).
- REQ-212 [always] The system shall show the looks in order Look 01 → Look 08 (collection order, femme then homme), one look per full viewport height.
- REQ-213 [always] The system shall snap the vertical scroll so one look fills the screen at a time (interpreted).
- REQ-214 [always] The system shall show on desktop each look as a full-height portrait photo on one side with the text on the other side, alternating sides from one look to the next, like a magazine spread (interpreted).
- REQ-215 [always] The system shall show for each look the collection code + name, the look number ("Look 01"), and the list of worn pieces (name + price in small Inter).
- REQ-216 [event] When a worn piece is clicked, the system shall open its product page with the look's colourway preselected (/produit/{slug}?c={colourway}).
- REQ-217 [state] While a look's collection is hidden, the system shall leave that look out of the lookbook.
- REQ-218 [state] While a look's collection is in early access or coming soon, the system shall still show the look with the status as small grey text (purchase blocking stays on the product page).
- REQ-219 [always] The system shall reveal each look with the slow fade of Phase 1 (no slide, no parallax).
- REQ-220 [always] The system shall show on mobile (390px) each look as a full-screen photo with its text readable below or over a calm area of the photo, no horizontal overflow (interpreted).

### Launch animation "Apparition" (F-22)
- REQ-221 [event] When a visitor opens the site for the first time in a browser session (any landing URL), the system shall play the "Apparition" intro over an #F9F8F6 screen (interpreted).
- REQ-222 [always] The system shall show the real YR monogram (from the logo artwork) emerging slowly from a soft monochrome mist (opacity + blur dissolving), no colour, no glow.
- REQ-223 [always] The system shall then write "YUREI" letter by letter under the monogram, using the real wordmark artwork (no font substitute) (interpreted).
- REQ-224 [always] The system shall then glide the logo to its exact header position and size while the overlay dissolves, revealing the page (on home: the hero photo).
- REQ-225 [always] The system shall complete the whole intro in about 4 s (≤ 4.5 s).
- REQ-226 [event] When the visitor clicks, taps or presses a key during the intro, the system shall end it immediately with a short fade (≤ 400 ms).
- REQ-227 [state] While the same browser session continues (sessionStorage flag), the system shall not replay the intro on navigation or reload.
- REQ-228 [state] While the OS setting "reduce motion" is on, the system shall skip the intro entirely.
- REQ-229 [always] The system shall show no loading counter, percentage or progress bar during the intro.
- REQ-230 [unwanted] If the logo artwork fails to load, then the system shall skip the intro and show the page normally.

## Quality requirements
```
Q-201 Tag: Image.Weight
      Scale: KB per packshot / per look (webp)
      Meter: file size
      Must: ≤ 250 KB packshot, ≤ 350 KB look
      Plan: ≤ 120 KB packshot, ≤ 220 KB look
Q-202 Tag: Image.Cutout
      Scale: visible halo/leftover background or bitten garment edges at 100% zoom on #F0EEE9
      Meter: screenshots of the 18 packshots on stone
      Must: no obvious halo; garment edges intact
      Plan: indistinguishable from D04 packshots
Q-203 Tag: Brand.Text
      Scale: visible brand bands on looks that do not read "YUREI" exactly
      Meter: zoomed crops (/app/memory/product/phase3/fixes/) + human
      Must: 0
      Plan: 0, fixes invisible
Q-204 Tag: Intro.Duration
      Scale: s from first paint to page interactive behind the intro
      Meter: performance marks, 3 trials
      Must: ≤ 4.5 s; skip ≤ 0.4 s
      Plan: ≈ 4 s; skip ≤ 0.25 s
Q-205 Tag: Intro.Smoothness
      Scale: dropped frames / jank during mist + glide on a mid-range laptop and a 390px mobile
      Meter: devtools performance
      Must: ≥ 45 fps, no layout shift when overlay leaves (CLS ≤ 0.02)
      Plan: 60 fps
Q-206 Tag: Intro.Style
      Scale: user verdict ("vraiment stylé", on-brand, calm luxe)
      Meter: human
      Must: accepted
      Plan: loved
Q-207 Tag: Lookbook.Load
      Scale: s to first look visible
      Meter: e2e, desktop, 3 trials
      Must: ≤ 2.5 s
      Plan: ≤ 1.2 s (lazy-load looks after the first two)
```
