# YUREI — PRD

## Original problem statement (user, FR)
"https://maison-minimale--2shfo1lc.preview.emergentagent.com/ tiens le site sur lequel je boss actuellement. Alors nous allons passer à l'étape supérieur, voici quelques modifications majeurs à apporter au site :
- pour l'avatar, je ne suis toujours pas satisfait on a à faire à un modèle 2D tout moche alors que je me dirigeait plus dans l'optique d'un modèle 3D tel un Bitmoji tu comprends ? Qu'on puisse l'habiller de manière plus fidèle à nos vêtements et le faire pivoter pour voir les habilles sous toutes les formes donc par la même occasion fais des modèles 3D plus fidèles aux vêtements que je te montre stp.
- On va faire step up la boutique et le site de manière plus générale en faisant en sorte que la 3D soit omniprésente dans les articles qu'on propose (carte de fidélité, vêtements, accesoires etc...). Le client doit pouvoir faire pivoter tous ces éléments du site pour qu'il ai vraiment cette impression de High Quality partout.
- Enfin, j'aimerais qu'on répertorie mieux les vêtements/accessoires dans la boutiques en passant d'une simple interface où tous les vêtements sont séparés à quelque chose de + complexe avec un affichage par collection et lorsque le client clique sur la collection il voit une petite animation qui habille son avatar de tous les éléments de la collection (avatar qu'il pourra aussi faire pivoter car il sera en 3D) puis il pourra directement cliquer sur la pièce de collection qui l'intéresse pour voir ses détails (prix, affichage avant/arrière, affichage 3D etc...)
- je t'ai joint des éléments et des pièces de collection à rajouter aussi."

Answers: rebuild whole site here; 3D garments modelled in-site from photos; realistic mannequin; avatar customization (homme/femme, peau, cheveux); prices estimated + admin account to set up collections (nom, éléments, prix, disponible/accès anticipé…); email+password login; keep the 9 existing pieces (D01–D03).

## Architecture
- Backend FastAPI (server.py, seed_data.py), MongoDB: users, collections, products, payment_transactions, media, counters, login_attempts, meta
- Auth JWT (cookies + Bearer), admin seeded from .env
- Stripe claimable sandbox (Flow A), dynamic price_data from DB prices, tier discount server-side, automatic tax (calc only), webhook /api/stripe/webhook + status polling
- Frontend React + react-three-fiber/drei (single global Canvas + drei View per element), Lenis, framer-motion
- 3D: procedural mannequin (rig.js/Figure.jsx), garments (Garments.jsx: hoodie, crew, tee, jacket, cargo, jogger, beanie, cap, mitts; styles plain/stripes/seams/bicolor; XR logo decals from user logo)
- Loyalty card: CSS 3D drag-rotate (front/back, thickness, holo/lueur finishes)

## Implemented (2026-12-03)
- Home (hero masked reveal + 3D card, marquee, sélection 3D, avatar section, tailles, badges, rangs, carte, FAQ)
- Shop by collections (cover + mini 3D avatar per collection)
- Collection page: dressing animation piece by piece, rotate, click piece → product, Look Noir/Blanc, "Essayer" swaps
- Product page: 3D ghost garment, worn on avatar, Face/Dos/Profil photos, coloris, tailles (saved size preselected), wishlist, cart, early-access lock
- Profile: carte (customisation gated by rank), avatar 3D, tailles, garde-robe/wishlist/badges, commandes
- Cart + Stripe checkout + success polling (points x10/€, x1.5 Légende, wardrobe + badges, idempotent)
- Admin "Atelier": CRUD collections (statut disponible/accès anticipé/bientôt/masquée, ordre, couverture) & pièces (prix, modèle 3D, détails, logo, tailles, coloris + photos upload, disponible, accès anticipé) with live 3D preview
- New collection D04 Édition Essential (pull, tee, cargo, bonnet, casquette, mitaines, noir/blanc) + D01/D02/D03 kept

## Iteration 2 (2026-12-03)
User asked: .glb upload in admin, runway poses + slow walk, share look image, "100% réaliste" avatar & garments.
Choices: realistic avatar per client; collection opening = runway of already-dressed mannequin; admin "Générer la 3D" button with validation; share = 9:16 story.
- ai3d.py: fal.ai via Universal Key (fal-ai/trellis-2 image→3D, fal-ai/meshy/rigging mixamo + action 117 Red_Carpet_Walk + basic walking), Gemini Nano Banana (gemini-3.1-flash-image-preview) look photo from piece photos + avatar config; GridFS file storage (/api/files/{id})
- Admin: per colorway Générer la 3D → draft → Valider et publier / Importer .glb / Retirer, live preview
- Looks: /api/looks/lookup, /api/looks/generate (login, 1 running, 6/day per client, admin unlimited), cached per avatar config+look
- Collection page: realistic avatar panel, RunwayAvatar (walk-in 5s then turns front/3-4/back), Partager (1080x1920 PNG, native share or download)
- Verified: garment GLB generation (Tee Essential Noir = draft), look photo generation. NOT verified: look 3D + rigging (Universal Key balance insufficient, 402)

## Iteration 3 (2026-12-03)
User: avatar + outfits must be 100% realistic, no simplified versions. Choices: default realistic YUREI mannequins (homme/femme) for guests/clients without avatar; profile = photo preview then 3D on validation; generate all pieces now; only complete looks (no Essayer / Porté).
- Removed procedural avatar/garments entirely (Figure/Garments/rig/textures deleted). Fallbacks = real photos.
- Backend: server-side look slots, /looks/lookup returns {own, default}, /me/avatar/preview, /me/avatar/validate, /me/avatar/look, /admin/generate-all (all garments + default mannequins), /admin/generation-status
- Admin panel "Tout générer en réaliste" with progress
- BLOCKED: Universal Key balance insufficient (402 on fal) → no garment/mannequin 3D generated yet; Nano Banana photos work

## Backlog
- P1: forgot/reset password; higher-fidelity scanned/AI .glb garment models (optional upload in admin); D03 Tsuki status set to early access by default (admin can change)
- P2: avatar facial detail presets, animated pose, shipping/returns policy, reviews

## Itération 4 — Refonte DA "Maison" (Phase 1, déc. 2026)
- Full UI restyle on all pages: palette alabaster/stone/anthracite, Cormorant Garamond + Inter, radius 0, no gradients/glow/grain/lucide icons, opacity-only reveals, hairline layouts.
- Header: centred anthracite logo (/assets/brand/logo-yurei-anthracite.png), Collections · Le Club (/#club) · FAQ, text "Compte", "Panier (n)", "Atelier" (admin). Mobile "Menu"/"Fermer".
- Hero: /assets/brand/hero-pierre.webp, "Édition Essential" + "Découvrir" → /collection/essential. Marquee removed.
- Loyalty card: tints albatre/pierre/graphite/anthracite, finishes mat/satine/gaufre, YR monogram, no icons; backend CARD_RULES + legacy mapping (norm_card on read/save + startup migration).
- OpenAPI at /api/openapi.json.
- Backlog: lighter collection covers / avatar fallback images (current content assets are dark), higher-res legacy packshots (416px wide, grey photo backgrounds).

## Itération 5 — Phase 2 POC avatar prédéfini (déc. 2026)
- Hidden public page /prototype-avatar (not linked, nothing saved). Self-contained R3F canvas.
- Assets: Quaternius Universal Base Characters + Universal Animation Library (CC0) → /assets/avatar/*.glb (~2.6 MB total). Licences: /app/memory/product/phase2/assets-licences.md. Pipeline: /app/tools/avatar/prep.mjs + photos.py.
- Runtime (src/proto/): garment templates (pull, cargo) generated from the body surface (smoothed offset shell, rim band, copied skin weights), real photos projected per region (torso/sleeves, legs) with front/back/side blending; girth morphs shared body+garments; face morphs (body, hair, beard); hair variants; mannequin stance + formal walk runway.
- Not touched: profile avatar tab, collection stage, product 3D, ai3d.py, admin.

## Itération 6 — Phase 2 POC v2 avatar réaliste (déc. 2026)
- `/prototype-avatar` = v2 (MakeHuman CC0 via kblood/CharacterCreator output data; GPL code excluded), `/prototype-avatar-v1` = v1 Quaternius (both unlinked, public, no persistence, no AI/runtime service).
- Offline pipeline `tools/avatar/prep2.mjs` bakes gender per body, relocates joints, prunes morphs (weight/muscle + jaw/chin/cheekbones); `photos.py --v2` flattens baked folds on garment photos.
- Runtime `proto/avatar2.js`: lazy hair per style + background prefetch, oversized pull (drape + Taubin relax + normal relax), wide straight cargo, orthographic photo projection, white MH shoes01 sneakers, shader beard (courte/pleine/bouc), neutral anthracite underwear when garments are off, soft lights + blob contact shadow, warm-up frame.
- Measured (headless SwiftShader, CPU): ready ≈ 4.7–5.1 s (v1 4.1–4.3 s), dress switch median ≈ 95 ms, assets 7.5 MB total / ≈ 2.3 MB initial.
- Screenshots + sheets: `/app/test_reports/proto2/`; licences: `/app/memory/product/phase2/assets-licences.md`.
- Known limits: Homme cargo Blanc front shows the photo's zips/pocket outlines as dark marks; collar rim slightly jagged; MH shoes include white socks; build variants subtle; walk clip procedural.
- Next: user verdict v1 vs v2 → choose base; possibly per-size garment templates, photo-cleaned cargo texture, real sneaker model.

## Itération 7 — Phase 2 POC v3 (final targeted round, déc. 2026)
- Faces refined (offline-baked MH CC0 face targets, soft lids, natural eyes, warmer matte skin, softer brows), stronger 4 face shapes; Homme default hair short04.
- Cargo Blanc/Noir photos cleaned (zips/pocket outlines/hem marks inpainted, logo kept), aspect-true cargo projection (no stretched logo on Homme).
- Pull neckline: smoothed crew loop, no trapezius peaks, inward bevelled rib in plain colour.
- Rest pose: arms relaxed along the body (runtime upper-arm correction during idle, incl. end of runway).
- Sneakers: socks removed from MH shoes01.
- Perf: programs 11→5, CSS contact shadow, Blanc photos deferred, Homme warmed in background one mesh/frame; ready 2.9–3.4 s (was 4.8–5.0), Homme freeze 1.1–1.5 s → ≤0.64 s background / ≤0.17 s on click.
- Deliverables: /app/test_reports/proto3/ (+ timings.md).
