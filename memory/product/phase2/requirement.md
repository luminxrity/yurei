# Phase 2 — POC "Avatar prédéfini + habillage instantané"

Version: phase-2 (proof of concept, validated visually by the user before Phase 4 generalises it)
Goal: prove, on one hidden page, that a sculptural fashion-mannequin avatar built from predefined 3D parts can be fully customised and dressed instantly in the real Pull Essential and Cargo Essential (noir / blanc), rotate, and walk a short runway — fast, light and beautiful enough to replace the old AI pipeline. Context: ../overview.md (F-14, F-15, F-16). Visual language: Phase 1 rules (alabaster/stone/anthracite, Cormorant + Inter, square, no icons).

The existing site (profile avatar tab, collection runway, old AI pipeline, product 3D) is NOT modified in this phase.

## Functional requirements

### Page
- REQ-101 [always] The system shall serve a prototype page at /prototype-avatar, not linked from the header, footer or any page.
- REQ-102 [always] The system shall render the prototype page with the Phase 1 visual rules (flat #F0EEE9 stage, text-only controls, no icons).
- REQ-103 [always] The system shall let any visitor open /prototype-avatar without logging in (interpreted).
- REQ-104 [always] The system shall store nothing server-side from the prototype page (choices live in the page only) (interpreted).

### Avatar
- REQ-105 [always] The system shall render a 3D "sculptural fashion mannequin" avatar: realistic adult body proportions, serene simplified sculpted face, matte skin material.
- REQ-106 [always] The system shall offer a "Femme" / "Homme" choice.
- REQ-107 [always] The system shall offer 6 skin tones.
- REQ-108 [always] The system shall offer 6 hairstyles per gender (bald/very short counts as one for "Homme") (interpreted).
- REQ-109 [always] The system shall offer 5 hair colours.
- REQ-110 [always] The system shall offer at least 3 face shapes.
- REQ-111 [always] The system shall offer at least 4 eye colours rendered on visible, softly sculpted eyes.
- REQ-112 [always] The system shall offer beard options ("Aucune" + at least 2 styles) for "Homme".
- REQ-113 [always] The system shall offer height in 3 levels.
- REQ-114 [always] The system shall offer build (corpulence) in 3 levels.
- REQ-115 [event] When any option is changed, the system shall update the visible avatar without reloading the page.
- REQ-116 [unwanted] If a 3D asset fails to load, then the system shall show the text "Avatar indisponible pour le moment" on the stage instead of a blank or broken canvas.

### Instant dressing
- REQ-117 [always] The system shall offer the outfit pieces Pull Essential and Cargo Essential, each in "Noir" and "Blanc".
- REQ-118 [always] The system shall render each piece as a 3D garment template (crew/pull template, cargo template) fitted to the avatar.
- REQ-119 [always] The system shall cover each template with that piece's real product photos (front photo on the front, back photo on the back, side photo on the sides where available) so the YR monogram, the "YUREI" cuffs and the cargo pockets/logo are recognisable.
- REQ-120 [event] When a piece or colour is selected, the system shall show it on the avatar.
- REQ-121 [always] The system shall let the user wear the pull alone, the cargo alone, or both.
- REQ-122 [event] When gender, height or build changes, the system shall keep the worn garments fitted to the new body (no gaps, no body visibly poking through on the torso and legs at rest).
- REQ-123 [unwanted] If a product photo is missing, then the system shall fall back to the colourway's flat base colour on that panel.

### Rotate & runway
- REQ-124 [event] When the user drags on the stage, the system shall rotate the avatar around its vertical axis, 360°.
- REQ-125 [event] When the user clicks "Défilé", the system shall play a runway: the avatar walks toward the camera for about 3–5 s, then does a half-turn showing the back, then turns to face front.
- REQ-126 [always] The system shall keep the worn garments deforming with the body during the walk (they follow legs and arms; no rigid floating garment).
- REQ-127 [event] When "Défilé" is clicked again, the system shall replay the runway from the start.

### Assets
- REQ-128 [always] The system shall use only 3D assets whose licence allows commercial use on a public shop (CC0 preferred, CC-BY acceptable with credits recorded in /app/memory/product/phase2/assets-licences.md).
- REQ-129 [always] The system shall serve all avatar and garment assets from the app itself (no runtime call to an external avatar service and no AI generation call).

### POC v2 (user feedback on v1, Dec 2026)
User verdict on v1 (Quaternius): not luxe enough. Body too muscular (superhero shoulders), face game-like, garments skin-tight like body paint, cargo blanc looks blotchy, barefoot, bust shows through the pull. User chose: change base for a more realistic body + face (free library), AND fix garments in the same pass. Stop rule: if v2 is still not luxe → one last round of targeted adjustments, then decide.
- REQ-130 [always] The system shall build the avatar on a realistic CC0 human base (MakeHuman / MPFB2 system assets or equivalent CC0), replacing the Quaternius bodies.
- REQ-131 [always] The system shall give both genders fashion-model proportions: slim, long-limbed, natural shoulders (no superhero/muscular build at "Moyenne").
- REQ-132 [always] The system shall render a realistic, serene face with matte skin and no make-up look (interpreted).
- REQ-133 [always] The system shall give the pull an ample oversized cut: dropped shoulders, visible ease around torso and arms, no bust or muscles reading through.
- REQ-134 [always] The system shall give the cargo a wide relaxed straight leg with visible ease.
- REQ-135 [always] The system shall render the cargo photo projection clean: no blotchy baked-fold patches; pockets and the YR logo recognisable from the front.
- REQ-136 [always] The system shall put plain white minimal sneakers on both genders (not a product, not clickable).
- REQ-137 [always] The system shall light the stage softly (soft key + fill, gentle contact shadow, no harsh specular).
- REQ-138 [always] The system shall keep every v1 option (REQ-106…114), interaction (REQ-124…127) and budget (Q-101…103).
- REQ-139 [always] The system shall keep v1 reachable at /prototype-avatar-v1 for side-by-side comparison until the user decides (interpreted).

## Quality requirements
```
Q-101 Tag: Dressing.Speed
      Scale: ms from clicking a piece/colour to it being rendered on the avatar (assets already loaded)
      Meter: performance.now() around the change, 10 trials, desktop Chrome
      Must: ≤ 500 ms
      Plan: ≤ 150 ms
Q-102 Tag: Load.Speed
      Scale: s from page open to the dressed avatar visible
      Meter: e2e / Lighthouse-like run, desktop, 3 trials
      Must: ≤ 5 s
      Plan: ≤ 2.5 s
Q-103 Tag: Load.Weight
      Scale: total MB of 3D assets + textures downloaded by /prototype-avatar
      Meter: network panel
      Must: ≤ 20 MB (estimate)
      Plan: ≤ 8 MB
Q-104 Tag: Visual.Fidelity
      Scale: user verdict that the pull and cargo are recognisable as the real YUREI pieces (logo, cuffs, pockets, colour)
      Meter: human (the user)
      Must: "recognisable"
      Plan: "convincing"
Q-105 Tag: Visual.Clipping
      Scale: visible body-through-garment spots on torso/legs, front + back, at rest, across the 3×3 height/build grid
      Meter: screenshots
      Must: 0 at rest; minor at extreme walk poses tolerated
      Plan: 0
Q-106 Tag: Visual.Style
      Scale: user verdict on the mannequin (sculptural, luxe, not "video-game", not uncanny)
      Meter: human (the user)
      Must: accepted
      Plan: loved
Q-107 Tag: Runtime.Smoothness
      Scale: fps during runway on a mid-range laptop
      Meter: devtools fps meter
      Must: ≥ 30
      Plan: ≥ 55
Q-108 Tag: Device.Mobile
      Scale: prototype usable at 390px (stage visible, options reachable, drag rotates)
      Meter: e2e mobile viewport
      Must: usable
      Plan: smooth
```
