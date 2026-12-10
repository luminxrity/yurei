import * as THREE from "three";
import { loadGLB, loadManifest, loadTexSafe } from "./loaders";
import { makeRig, attrArray, faceDelta, FACE_KEYS } from "./rig";
import { buildShell, girthMorphs } from "./garment";
import { pullUVs, cargoUVs, applyUVs } from "./projection";
import { skinMaterial, eyeMaterial, hairMaterial, garmentMaterial } from "./materials";
import { hairVariants } from "./hair";

export const OPTIONS = {
  skin: [["porcelaine", "Porcelaine", "#EBD8C6"], ["albatre", "Albâtre", "#DDBFA4"], ["sable", "Sable", "#C99E7B"], ["ambre", "Ambre", "#A87653"], ["cannelle", "Cannelle", "#7C5137"], ["ebene", "Ébène", "#4E3326"]],
  hairColor: [["noir", "Noir", "#1E1B19"], ["brun", "Brun", "#3E2B20"], ["chatain", "Châtain", "#6E4E35"], ["blond", "Blond", "#B8976A"], ["gris", "Gris", "#9C978F"]],
  eyes: [["brun", "Brun", "#4A3224"], ["noisette", "Noisette", "#7A5A32"], ["vert", "Vert", "#56684A"], ["bleu", "Bleu", "#56708A"], ["gris", "Gris", "#7D8286"]],
  face: [["ovale", "Ovale"], ["anguleux", "Anguleux"], ["rond", "Rond"], ["allonge", "Allongé"]],
  beard: [["aucune", "Aucune"], ["courte", "Courte"], ["pleine", "Pleine"], ["bouc", "Bouc"]],
  height: [["petite", "Petite", 0.93], ["moyenne", "Moyenne", 0.98], ["grande", "Grande", 1.03]],
  build: [["mince", "Mince"], ["moyenne", "Moyenne"], ["forte", "Forte"]],
  pieces: { pull: "Pull Essential", cargo: "Cargo Essential" },
};
export const PIECE_BASE = { pull: { noir: "#151515", blanc: "#ECEAE6" }, cargo: { noir: "#141414", blanc: "#E4E1DA" } };
const VIEWS = { front: "face", back: "dos", side: "profil" };
const SPEED = 1.3 / 1.3333;
const T_WALK = 4.2;

const colorOf = (list, key) => (list.find((x) => x[0] === key) || list[0])[2];

export class Avatar {
  constructor() {
    this.root = new THREE.Group();
    this.yaw = 0;
    this.g = {};
    this.run = null;
    this.opts = null;
  }

  async init() {
    const [bf, bm, hair, anims, manifest] = await Promise.all([loadGLB("body-f.glb"), loadGLB("body-m.glb"), loadGLB("hair.glb"), loadGLB("anims.glb"), loadManifest()]);
    this.src = { f: bf, m: bm, hair, anims, manifest };
    this.tex = {};
    await Promise.all(["pull", "cargo"].flatMap((p) => ["noir", "blanc"].flatMap((c) => Object.entries(VIEWS).map(async ([k, v]) => {
      this.tex[`${p}-${c}-${k}`] = await loadTexSafe(`${p}-${c}-${v}`);
    }))));
  }

  gender(key) {
    if (this.g[key]) return this.g[key];
    const scene = this.src[key].scene;
    let body, eyes, brows;
    scene.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      o.frustumCulled = false;
      if (o.name === "Body") body = o;
      else if (o.name === "Eyes") eyes = o;
      else if (o.name === "Eyebrows") brows = o;
    });
    const rig = makeRig(body);
    const G = { key, scene, body, eyes, brows, rig, garments: {} };
    body.material = skinMaterial(body.material);
    body.material.userData.u.uLowY.value = rig.J.pelvis.y + 0.12;
    eyes.material = eyeMaterial(eyes.material);
    G.hairMats = {};
    this.src.hair.scene.traverse((o) => { if (o.isMesh && !G.hairMats[o.material.name]) G.hairMats[o.material.name] = hairMaterial(o.material); });
    brows.material = hairMaterial(brows.material);
    this.faceAnchors(G);
    const bg = body.geometry;
    bg.morphAttributes.position = [...girthMorphs(rig, bg, null), ...this.faceMorphs(G, bg, null)];
    bg.morphTargetsRelative = true;
    body.updateMorphTargets();
    ["pull", "cargo"].forEach((kind) => this.garment(G, kind));
    G.hair = hairVariants(G, this.src.hair.scene, { f: this.src.f.scene, m: this.src.m.scene }, this.faceMorphs.bind(this));
    this.animSetup(G);
    this.g[key] = G;
    return G;
  }

  faceAnchors(G) {
    const { rig, body, eyes } = G;
    eyes.geometry.computeBoundingBox();
    const ec = eyes.geometry.boundingBox.getCenter(new THREE.Vector3());
    const P = attrArray(body.geometry.attributes.position);
    const cz = rig.J.Head.z + 0.02;
    let chinY = Infinity, hx = 0;
    for (let i = 0; i < rig.n; i++) {
      if (rig.W.head[i] < 0.5) continue;
      if (P[i * 3 + 2] > cz + 0.03) chinY = Math.min(chinY, P[i * 3 + 1]);
      hx = Math.max(hx, Math.abs(P[i * 3]));
    }
    G.face = { eyeY: ec.y, chinY, cz, eyeZ: ec.z, headHalfW: hx };
  }

  // face morph targets; local=true means positions are head-local (hair/beard)
  faceMorphs(G, geo, local) {
    const pos = geo.attributes.position;
    const w = local ? null : G.rig.W.neck;
    const M = G.rig.headBind, Mi = M.clone().invert(), R = new THREE.Matrix3().setFromMatrix4(Mi);
    const q = new THREE.Vector3(), d = new THREE.Vector3();
    return FACE_KEYS.map((k) => {
      const arr = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        q.fromBufferAttribute(pos, i);
        if (local) q.applyMatrix4(M);
        const wt = local ? 1 : Math.min(1, (w[i] - 0.3) / 0.5);
        if (wt <= 0) continue;
        const r = faceDelta(k, q, G.face);
        d.set(r[0] * wt, r[1] * wt, r[2] * wt);
        if (local) d.applyMatrix3(R);
        d.toArray(arr, i * 3);
      }
      return new THREE.Float32BufferAttribute(arr, 3);
    });
  }

  garment(G, kind) {
    const { rig, body } = G;
    const shell = buildShell(kind, rig, body);
    const base = shell.geo;
    base.morphAttributes.position = girthMorphs(rig, base, shell.src);
    base.morphTargetsRelative = true;
    const geos = {};
    ["noir", "blanc"].forEach((c) => {
      const g = base.clone();
      const photos = Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, this.src.manifest[`${kind}-${c}-${v}`]]));
      applyUVs(g, (kind === "pull" ? pullUVs : cargoUVs)(rig, g, shell.src, photos));
      geos[c] = g;
    });
    const mat = garmentMaterial();
    const mesh = new THREE.SkinnedMesh(geos.noir, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    body.parent.add(mesh);
    mesh.bind(body.skeleton, body.bindMatrix);
    mesh.updateMorphTargets();
    body.geometry.setAttribute(kind === "pull" ? "aPull" : "aCargo", new THREE.BufferAttribute(shell.cover, 1));
    G.garments[kind] = { mesh, geos, mat };
  }

  animSetup(G) {
    const { anims } = this.src;
    const pel = G.rig.sk.bones[G.rig.idx.pelvis];
    const srcPel = anims.scene.getObjectByName("pelvis").position;
    const off = pel.position.clone().sub(srcPel);
    const clip = (name) => {
      const c = anims.animations.find((a) => a.name === name).clone();
      c.tracks.forEach((t) => {
        if (t.name !== "pelvis.position") return;
        for (let i = 0; i < t.values.length; i += 3) { t.values[i] += off.x; t.values[i + 1] += off.y; t.values[i + 2] += off.z; }
      });
      return c;
    };
    G.mixer = new THREE.AnimationMixer(G.scene);
    G.idle = G.mixer.clipAction(this.poseClip(G));
    G.walk = G.mixer.clipAction(clip("Walk_Formal_Loop"));
    G.idle.play();
    G.legScale = G.rig.J.pelvis.y / 0.9167;
  }

  // calm mannequin stance: bind pose with arms lowered
  poseClip(G) {
    const { sk } = G.rig;
    sk.pose();
    G.scene.updateMatrixWorld(true);
    const turn = (name, axis, deg) => {
      const b = sk.bones[G.rig.idx[name]];
      const wq = b.getWorldQuaternion(new THREE.Quaternion());
      const pq = b.parent.getWorldQuaternion(new THREE.Quaternion());
      const d = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(deg));
      b.quaternion.copy(pq.invert().multiply(d.multiply(wq)));
      b.updateMatrixWorld(true);
    };
    const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
    [["l", -1], ["r", 1]].forEach(([s, k]) => {
      turn(`upperarm_${s}`, Z, 74 * k);
      turn(`upperarm_${s}`, X, -6);
      turn(`lowerarm_${s}`, X, -12);
    });
    const tracks = sk.bones.map((b) => new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, [0, 1], [...b.quaternion.toArray(), ...b.quaternion.toArray()]));
    const pel = sk.bones[G.rig.idx.pelvis].position;
    tracks.push(new THREE.VectorKeyframeTrack("pelvis.position", [0, 1], [...pel.toArray(), ...pel.toArray()]));
    sk.pose();
    return new THREE.AnimationClip("Pose", 1, tracks);
  }

  apply(o) {
    const G = this.gender(o.gender);
    if (this.cur !== G) {
      if (this.cur) this.root.remove(this.cur.scene);
      this.root.add(G.scene);
      this.cur = G;
    }
    const { body, eyes, brows, hairMats, garments } = G;
    body.material.color.set(colorOf(OPTIONS.skin, o.skin));
    eyes.material.userData.u.uIris.value.set(colorOf(OPTIONS.eyes, o.eyes));
    Object.values(hairMats).forEach((m) => m.color.set(colorOf(OPTIONS.hairColor, o.hairColor)));
    brows.material.color.set(colorOf(OPTIONS.hairColor, o.hairColor)).lerp(new THREE.Color(colorOf(OPTIONS.skin, o.skin)), 0.35);
    const inf = body.morphTargetInfluences;
    inf.fill(0);
    if (o.build === "mince") inf[0] = 1;
    if (o.build === "forte") inf[1] = 1;
    const fi = FACE_KEYS.indexOf(o.face);
    if (fi >= 0) inf[2 + fi] = 1;
    Object.values(garments).forEach((gm) => { gm.mesh.morphTargetInfluences[0] = inf[0]; gm.mesh.morphTargetInfluences[1] = inf[1]; });
    G.hair.set(o.hair, o.gender === "m" ? o.beard : "aucune", fi);
    this.root.scale.setScalar((OPTIONS.height.find((h) => h[0] === o.height) || OPTIONS.height[1])[2]);
    ["pull", "cargo"].forEach((kind) => {
      const gm = garments[kind];
      const c = o[kind];
      gm.mesh.visible = c === "noir" || c === "blanc";
      body.material.userData.u[kind === "pull" ? "uPull" : "uCargo"].value = gm.mesh.visible ? 1 : 0;
      if (!gm.mesh.visible) return;
      gm.mesh.geometry = gm.geos[c];
      const u = gm.mat.userData.u;
      ["front", "back", "side"].forEach((v, i) => {
        const t = this.tex[`${kind}-${c}-${v}`];
        u[["tF", "tB", "tS"][i]].value = t;
        u.uHas.value.setComponent(i, t ? 1 : 0);
      });
      u.uBase.value.set(PIECE_BASE[kind][c]);
    });
    this.opts = o;
  }

  runway() {
    const G = this.cur;
    if (!G) return;
    G.mixer.stopAllAction();
    G.walk.reset().setEffectiveWeight(1).play();
    this.run = { t: 0, speed: SPEED * G.legScale, stopped: false };
  }

  update(dt) {
    const G = this.cur;
    if (!G) return;
    G.mixer.update(dt);
    let z = 0, turn = 0;
    const r = this.run;
    if (r) {
      r.t += dt;
      const t = r.t, dist = r.speed * T_WALK;
      if (t < T_WALK) z = -dist + r.speed * t;
      if (t >= T_WALK - 0.3 && !r.stopped) {
        r.stopped = true;
        G.idle.reset().play();
        G.walk.crossFadeTo(G.idle, 0.45, false);
      }
      const e = (a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
      turn = Math.PI * e(T_WALK + 0.2, T_WALK + 1.4) + Math.PI * e(T_WALK + 2.8, T_WALK + 4.0);
      if (t > T_WALK + 4.1) { this.run = null; turn = 0; }
    }
    this.root.position.z = z * this.root.scale.x;
    this.root.rotation.y = this.yaw + turn;
  }
}
