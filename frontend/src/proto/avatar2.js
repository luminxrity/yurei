import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { loadGLB, loadManifest, loadTexSafe } from "./loaders";
import { makeRig, attrArray, smooth } from "./rig";
import { buildShell } from "./garment";
import { pullUVs, cargoUVs, applyUVs } from "./projection";
import { skinMaterial, garmentMaterial, tintMaterial, plainMaterial } from "./materials";
import { Avatar, OPTIONS, PIECE_BASE } from "./avatar";

const B2 = "/assets/avatar2";
const VIEWS = { front: "face", back: "dos", side: "profil" };
export const HAIR2 = {
  f: [["long01", "Longs"], ["bob01", "Carré long"], ["bob02", "Carré"], ["ponytail01", "Queue de cheval"], ["braid01", "Tresse"], ["short04", "Court"]],
  m: [["rase", "Rasé"], ["short02", "Court"], ["short04", "Plaqué"], ["afro01", "Afro"], ["bob02", "Mi-long"], ["ponytail01", "Queue de cheval"]],
};
const FACE = {
  ovale: {},
  anguleux: { face_jaw_width_incr: 1.5, face_chin_incr: 0.9, face_cheekbones_incr: 1.2 },
  rond: { face_jaw_width_incr: 1.0, face_chin_decr: 1.3, face_cheekbones_decr: 1.2 },
  allonge: { face_chin_incr: 1.8, face_jaw_width_decr: 1.2 },
};
const BUILD = { mince: { weight_min: 0.55 }, moyenne: {}, forte: { weight_max: 0.55 } };
const BEARD = { aucune: [0, 0], courte: [0.38, 0], pleine: [0.66, 0], bouc: [0.7, 1] };
const MORPHS = ["weight_min", "weight_max"];

const setMorphs = (mesh, w) => {
  if (!mesh.morphTargetInfluences) return;
  mesh.morphTargetInfluences.fill(0);
  Object.entries(w).forEach(([k, v]) => { const i = mesh.morphTargetDictionary?.[k]; if (i !== undefined) mesh.morphTargetInfluences[i] = v; });
};

const _warm = new THREE.Color("#E0765A"), _c = new THREE.Color();
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _v0 = new THREE.Vector3(), _v1 = new THREE.Vector3(), _m = new THREE.Matrix4(), _z = new THREE.Vector3(0, 0, 1);

export class Avatar2 extends Avatar {
  init() {
    this.initP = this.initP || this.load();
    return this.initP;
  }

  async load() {
    ["body-f.glb", "shoes-f.glb", "hair-f-ponytail01.glb"].forEach((f) => loadGLB(f, B2).catch(() => {}));
    const manifest = await loadManifest(B2);
    this.src = { manifest };
    this.tex = {};
    const loadSet = (c) => Promise.all(["pull", "cargo"].flatMap((p) => Object.entries(VIEWS).map(async ([k, v]) => {
      this.tex[`${p}-${c}-${k}`] = await loadTexSafe(`${p}-${c}-${v}`, B2);
    })));
    await Promise.all([loadSet("noir"), loadGLB("body-f.glb", B2)]);
    // Blanc photos are not needed for the first dressed frame: fetch them right after
    this.blancP = loadSet("blanc");
    this.blancP.then(() => { this.blancReady = true; if (this.opts && (this.opts.pull === "blanc" || this.opts.cargo === "blanc")) this.apply(this.opts); });
    await this.prepare("f", "ponytail01");
  }

  async ensureHair(g, k) {
    const G = this.g[g];
    if (k === "rase" || G.hairs[k]) return;
    G.hairP = G.hairP || {};
    G.hairP[k] = G.hairP[k] || loadGLB(`hair-${g}-${k}.glb`, B2).then((gl) => {
      G.hairs[k] = this.attach(G, gl, (m) => Object.assign(tintMaterial(m), { alphaTest: 0.04 }));
      if (this.opts && this.opts.gender === g) this.apply(this.opts);
    });
    await G.hairP[k];
  }

  prefetch(g) {
    HAIR2[g].forEach(([k]) => { this.ensureHair(g, k).catch(() => {}); });
  }

  async prepare(g, hair) {
    this.prepP = this.prepP || {};
    this.prepP[g] = this.prepP[g] || Promise.all([`body-${g}.glb`, `shoes-${g}.glb`].map((f) => loadGLB(f, B2))).then(([body, shoes]) => { this.build(g, body, shoes); if (this.cur) this.queueWarm(this.g[g]); });
    await this.prepP[g];
    if (hair) await this.ensureHair(g, hair);
  }

  attach(G, gltf, mat) {
    const byName = Object.fromEntries(G.rig.sk.bones.map((b) => [b.name, b]));
    const out = [];
    cloneSkinned(gltf.scene).traverse((o) => { if (o.isSkinnedMesh) out.push(o); });
    return out.map((m) => {
      m.frustumCulled = false;
      m.material = mat(m.material);
      G.body.parent.add(m);
      m.bind(new THREE.Skeleton(m.skeleton.bones.map((b) => byName[b.name]), m.skeleton.boneInverses), G.body.bindMatrix);
      return m;
    });
  }

  build(key, gl, shoesGl, hairGls) {
    this._t0 = performance.now();
    const scene = gl.scene;
    const meshes = [];
    let body;
    scene.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; meshes.push(o); if (o.name === "Body") body = o; } });
    const rig = makeRig(body);
    rig.loose = true;
    const G = { key, scene, body, rig, meshes, garments: {} };
    body.material = skinMaterial(body.material, true);
    G.body.geometry.computeBoundingBox();
    G.stature = G.body.geometry.boundingBox.max.y;
    // same morph feature set on every small mesh so they share shader programs
    meshes.forEach((m) => { if (m !== body) delete m.geometry.morphAttributes.normal; });
    G.brows = meshes.filter((m) => /Eyebrow|Eyelash/.test(m.name));
    G.brows.forEach((m) => {
      m.material = tintMaterial(m.material);
      Object.assign(m.material, /Eyelash/.test(m.name) ? { opacity: 0.55, alphaTest: 0.2 } : { opacity: 0.72, alphaTest: 0.08 });
    });
    meshes.filter((m) => /^Eyes/.test(m.name)).forEach((m) => {
      if (m.material.transparent) m.visible = false;
      else { const n = m.material.name; m.material = plainMaterial(m.material.map, "#FFFFFF", 0.55); m.material.name = n; }
    });
    G.shoes = this.attach(G, shoesGl, () => plainMaterial(null, "#F2F0EB", 0.85));
    // shoes01 ships with socks (their own UV island, top-right of the atlas): drop them -> low sneaker
    G.shoes.forEach((m) => {
      const g = m.geometry, uv = g.attributes.uv, idx = g.index.array, keep = [];
      const sock = (i) => uv.getX(i) > 0.78 && uv.getY(i) < 0.3;
      for (let t = 0; t < idx.length; t += 3) if (!(sock(idx[t]) && sock(idx[t + 1]) && sock(idx[t + 2]))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
      g.setIndex(keep);
    });
    G.hairs = {};
    const P = attrArray(body.geometry.attributes.position);
    const foot = new Float32Array(rig.n), beard = new Float32Array(rig.n), bouc = new Float32Array(rig.n);
    const eb = new THREE.Box3();
    meshes.filter((m) => /^Eyes/.test(m.name)).forEach((m) => { m.geometry.computeBoundingBox(); eb.union(m.geometry.boundingBox); });
    const eyeY = eb.getCenter(new THREE.Vector3()).y, eyeZ = eb.max.z;
    let chinY = Infinity;
    for (let i = 0; i < rig.n; i++) if (rig.W.head[i] > 0.5 && P[i * 3 + 2] > eyeZ - 0.04) chinY = Math.min(chinY, P[i * 3 + 1]);
    G.face = { eyeY, chinY };
    for (let i = 0; i < rig.n; i++) {
      foot[i] = rig.W.foot[i] > 0.5 && P[i * 3 + 1] < rig.J.foot_l.y + 0.04 ? 1 : 0;
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (key === "m" && rig.W.head[i] > 0.4 && z > eyeZ - 0.075) {
        const k = smooth(eyeY - 0.04, eyeY - 0.085, y) * smooth(chinY - 0.014, chinY + 0.006, y) * smooth(eyeZ - 0.085, eyeZ - 0.045, z);
        beard[i] = k;
        bouc[i] = smooth(0.05, 0.02, Math.abs(x));
      }
    }
    // underwear paint (shown only where no garment covers): briefs for both, bandeau for Femme
    const under = new Float32Array(rig.n);
    const pel = rig.J.pelvis.y;
    let bustY = rig.J.spine_03.y, bz = -Infinity;
    for (let i = 0; i < rig.n; i++) {
      const y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (rig.W.arm[i] < 0.2 && Math.abs(P[i * 3]) < 0.14 && y > rig.J.spine_02.y && y < rig.J.neck_01.y - 0.08 && z > bz) { bz = z; bustY = y; }
    }
    for (let i = 0; i < rig.n; i++) under[i] = rig.W.arm[i] > 0.3 ? 0 : 1;
    Object.assign(body.material.userData.u, { uPel: { value: pel }, uBust: { value: bustY }, uFem: { value: key === "f" ? 1 : 0 } });
    const ga = body.geometry;
    ga.setAttribute("aUnder", new THREE.BufferAttribute(under, 1));
    ga.setAttribute("aShoe", new THREE.BufferAttribute(foot, 1));
    ga.setAttribute("aBeard", new THREE.BufferAttribute(beard, 1));
    ga.setAttribute("aBouc", new THREE.BufferAttribute(bouc, 1));
    const perf = (window.__protoPerf = window.__protoPerf || {});
    perf[`${key}-body`] = performance.now() - (this._t0 || performance.now());
    ["pull", "cargo"].forEach((kind) => { const t = performance.now(); this.garment(G, kind); perf[`${key}-${kind}`] = performance.now() - t; });
    this.animSetup(G, gl.animations);
    this.g[key] = G;
  }

  gender(key) { return this.g[key]; }

  garment(G, kind) {
    const { rig, body } = G;
    let t = performance.now();
    const shell = buildShell(kind, rig, body, true);
    window.__protoPerf[`${G.key}-${kind}-shell`] = performance.now() - t;
    const base = shell.geo;
    const dict = body.morphTargetDictionary, ma = body.geometry.morphAttributes.position;
    base.morphAttributes.position = MORPHS.map((name) => {
      const src = ma[dict[name]];
      const arr = new Float32Array(shell.count * 3);
      for (let i = 0; i < shell.count; i++) for (let c = 0; c < 3; c++) arr[i * 3 + c] = src.getComponent(shell.src[i], c);
      return new THREE.Float32BufferAttribute(arr, 3);
    });
    base.morphTargetsRelative = true;
    const geos = {};
    ["noir", "blanc"].forEach((c) => {
      const g = base.clone();
      const photos = Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, this.src.manifest[`${kind}-${c}-${v}`]]));
      applyUVs(g, (kind === "pull" ? pullUVs : cargoUVs)(rig, g, shell.src, photos));
      // inner band = plain garment colour (clean rib / hem band, no photo interior)
      if (shell.rimOf && g.attributes.wts) shell.rimOf.forEach((o, i) => g.attributes.wts.array.fill(0, (shell.shellCount + i) * 3, (shell.shellCount + i) * 3 + 3));
      geos[c] = g;
    });
    const mat = garmentMaterial();
    mat.roughness = 0.97;
    const mesh = new THREE.SkinnedMesh(geos.noir, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    body.parent.add(mesh);
    mesh.bind(body.skeleton, body.bindMatrix);
    mesh.updateMorphTargets();
    body.geometry.setAttribute(kind === "pull" ? "aPull" : "aCargo", new THREE.BufferAttribute(shell.cover, 1));
    G.garments[kind] = { mesh, geos, mat };
  }

  animSetup(G, clips) {
    G.mixer = new THREE.AnimationMixer(G.scene);
    const get = (n) => clips.find((c) => c.name === n);
    G.idle = G.mixer.clipAction(get("idle"));
    G.walk = G.mixer.clipAction(get("walk"));
    G.idle.play();
    G.legScale = G.rig.J.pelvis.y / 0.9167;
  }

  // relaxed rest pose: rotate the upper arms (in the body's frontal plane) so they hang ~10° off vertical
  update(dt) {
    super.update(dt);
    const G = this.cur;
    if (!G) return;
    const w = G.idle.isRunning() ? G.idle.getEffectiveWeight() : 0;
    if (w <= 0.001) return;
    const sk = G.body.skeleton;
    G.arms = G.arms || ["l", "r"].map((s) => [sk.getBoneByName(`upperarm_${s}`), sk.getBoneByName(`hand_${s}`), s === "l" ? 1 : -1]);
    this.root.updateMatrixWorld(true);
    const inv = this.root.getWorldQuaternion(_q0).invert();
    const invM = _m.copy(this.root.matrixWorld).invert();
    G.arms.forEach(([up, hand, side]) => {
      const a = up.getWorldPosition(_v0).applyMatrix4(invM), b = hand.getWorldPosition(_v1).applyMatrix4(invM);
      const cur = Math.atan2(side * (b.x - a.x), a.y - b.y);
      const delta = (cur - 0.17) * w;
      const qp = up.parent.getWorldQuaternion(_q1).premultiply(inv);
      _q2.setFromAxisAngle(_z, -side * delta);
      up.quaternion.premultiply(_q3.copy(qp).invert().multiply(_q2).multiply(qp));
      up.updateMatrixWorld(true);
    });
  }

  // background warm-up of a not-yet-shown gender: one mesh per frame (uploads + first draw), overdrawn in the same rAF
  queueWarm(G) {
    const ms = [];
    G.scene.traverse((m) => { if (m.isMesh && m.visible) ms.push(m); });
    Object.values(G.garments).forEach((g) => ms.push(g.mesh));
    this.warmQueue = (this.warmQueue || []).concat(ms.map((m) => [G, m]));
  }

  isWarming(g) { return (this.warmQueue || []).some(([G]) => G === this.g[g]); }

  // resolves once the gender's meshes have been warmed (so the switch itself is a cheap swap)
  whenWarm(g) {
    return new Promise((res) => { const tick = () => (this.isWarming(g) ? requestAnimationFrame(tick) : res()); tick(); });
  }

  warmStep(gl, scene, cam) {
    const [G, m] = this.warmQueue.shift();
    if (G === this.cur) return;
    const all = [];
    G.scene.traverse((o) => { if (o.isMesh) all.push([o, o.visible]); });
    all.forEach(([o]) => { o.visible = o === m; });
    const rootVis = this.root.visible;
    this.root.visible = false;
    scene.add(G.scene);
    G.scene.updateMatrixWorld(true);
    gl.render(scene, cam);
    scene.remove(G.scene);
    this.root.visible = rootVis;
    all.forEach(([o, v]) => { o.visible = v; });
  }

  // draw one hidden frame with garments off so the first "Aucun" does not pay the GPU warm-up (overdrawn in the same rAF)
  warm(gl, scene, cam) {
    const G = this.cur;
    if (!G) return;
    const u = G.body.material.userData.u;
    const saved = [G.garments.pull.mesh.visible, G.garments.cargo.mesh.visible, u.uPull.value, u.uCargo.value];
    G.garments.pull.mesh.visible = G.garments.cargo.mesh.visible = false;
    u.uPull.value = u.uCargo.value = 0;
    gl.render(scene, cam);
    [G.garments.pull.mesh.visible, G.garments.cargo.mesh.visible, u.uPull.value, u.uCargo.value] = saved;
  }

  apply(o) {
    const G = this.g[o.gender];
    if (G !== this.cur && this.cur) this.warmPending = true;
    if (!G) throw new Error("gender not ready");
    if (this.cur !== G) {
      if (this.cur) this.root.remove(this.cur.scene);
      this.root.add(G.scene);
      this.cur = G;
    }
    const { body, garments } = G;
    const skin = OPTIONS.skin.find((x) => x[0] === o.skin) || OPTIONS.skin[1];
    const hairC = (OPTIONS.hairColor.find((x) => x[0] === o.hairColor) || OPTIONS.hairColor[0])[2];
    body.material.color.set(skin[2]);
    // soft subsurface-like warmth lifting the shadows (no specular)
    body.material.emissive.set(skin[2]).lerp(_warm, 0.4).multiplyScalar(0.07);
    const u = body.material.userData.u;
    const bd = BEARD[o.gender === "m" ? o.beard : "aucune"] || BEARD.aucune;
    u.uBeard.value = bd[0];
    u.uBouc.value = bd[1];
    u.uBeardCol.value.set(hairC).multiplyScalar(0.7);
    const w = { ...BUILD[o.build], ...FACE[o.face] };
    G.meshes.forEach((m) => setMorphs(m, w));
    const eye = (OPTIONS.eyes.find((x) => x[0] === o.eyes) || OPTIONS.eyes[0])[2];
    G.meshes.forEach((m) => { if (m.material?.name === "Iris") m.material.color.set("#FFFFFF").lerp(_c.set(eye), 0.85).multiplyScalar(1.5); });
    G.brows.forEach((m) => (/Eyelash/.test(m.name) ? m.material.color.set("#2a2522") : m.material.color.set(hairC).lerp(_c.set(skin[2]), 0.12)));
    Object.entries(G.hairs).forEach(([k, ms]) => ms.forEach((m) => { m.visible = k === o.hair; m.material.color.set(hairC); setMorphs(m, w); }));
    G.shoes.forEach((m) => setMorphs(m, w));
    Object.values(garments).forEach((gm) => setMorphs(gm.mesh, { weight_min: w.weight_min || 0, weight_max: w.weight_max || 0 }));
    garments.pull.mesh.morphTargetInfluences[0] = w.weight_min || 0;
    garments.cargo.mesh.morphTargetInfluences[0] = w.weight_min || 0;
    garments.pull.mesh.morphTargetInfluences[1] = w.weight_max || 0;
    garments.cargo.mesh.morphTargetInfluences[1] = w.weight_max || 0;
    const norm = (o.gender === "m" ? 1.87 : 1.78) / this.g[o.gender].stature;
    this.root.scale.setScalar(norm * ((OPTIONS.height.find((h) => h[0] === o.height) || OPTIONS.height[1])[2] + 0.02));
    ["pull", "cargo"].forEach((kind) => {
      const gm = garments[kind];
      const c = o[kind];
      gm.mesh.visible = c === "noir" || c === "blanc";
      u[kind === "pull" ? "uPull" : "uCargo"].value = gm.mesh.visible ? 1 : 0;
      if (!gm.mesh.visible) return;
      gm.mesh.geometry = gm.geos[c];
      const gu = gm.mat.userData.u;
      ["front", "back", "side"].forEach((v, i) => {
        const t = this.tex[`${kind}-${c}-${v}`];
        gu[["tF", "tB", "tS"][i]].value = t;
        gu.uHas.value.setComponent(i, t ? 1 : 0);
      });
      gu.uBase.value.set(PIECE_BASE[kind][c]);
    });
    this.opts = o;
  }
}
