# POC v3 — load & freeze measurements

Environment: this headless box (Chromium + SwiftShader, CPU-only WebGL, ~10 fps). Same script, same viewport (1440×900), 5 cold loads each.

| Metric | v2 (before) | v3 (after) | Target |
|---|---|---|---|
| Load → dressed avatar (`__protoMetrics.ready`) | 4.77 – 4.99 s (testing agent: 5.5 s) | **2.89 – 3.37 s** (median 2.96 s) | ≤ 2.5 s plan · ≤ 5 s must |
| Assets fetched + avatar built (`loaded`) | 1.3 – 1.5 s | 1.14 – 1.33 s | — |
| First dressed frame (GPU/JIT) | ≈ 3.5 s | ≈ 1.7 s | — |
| Background Homme preparation — longest frame | 1.1 – 1.5 s freeze | **0.37 – 0.64 s** (spread over several frames) | no ~1 s freeze |
| Click « Homme » — longest frame | ≈ 1 s (first time) | **0.11 – 0.17 s** | — |
| Click « Homme » right at first frame (before background prep) | ≈ 1 s single freeze | swap after ≈ 2.6–2.9 s behind « Chargement… », longest frames 0.40–0.63 s | — |
| Dress switch (click → rendered) | median ≈ 95 ms, max ≈ 190 ms | median ≈ 95 ms, max 154 ms | ≤ 150 ms plan · ≤ 500 ms must |
| Shader programs on first frame | 11 | 5 | — |
| Download before first frame (raw, gzip lowers it) | ≈ 2.6 MB | ≈ 2.2 MB (Blanc photos deferred); 7.45 MB for every option | ≤ 8 MB plan |

What changed for performance
- Profiling showed texture upload (~50 ms) and shader compile/link (~100 ms) are cheap; the cost is the GPU's first draw of each distinct shader/state (≈ 250–600 ms each under SwiftShader). Distinct programs were cut 11 → 5: removed the transparent cornea and the depth-pass contact shadow (now a CSS ellipse that follows the avatar), one shared material for brows/lashes/all hair, one shared material for eyes/shoes, identical morph layouts on the small meshes.
- Blanc garment photos load right after the first frame (Noir is the default).
- Homme: body + garments are built in the background, then warmed one mesh per frame (overdrawn in the same rAF, invisible), so the click only swaps already-uploaded meshes.
- Load timing is now stamped after the frame is actually rendered (stricter than before).

Not reached: the 2.5 s plan target on this CPU-only box (≈ 1.2 s network/parse + ≈ 1.7 s first GPU draw). On a desktop GPU the first-draw part is typically a few hundred ms.
