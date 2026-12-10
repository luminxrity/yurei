// v2 asset pipeline: bakes MakeHuman (CC0, via kblood/CharacterCreator output) per gender, relocates joints, prunes morphs.
// Run from /root/avpipe/tools: node /app/tools/avatar/prep2.mjs
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, textureCompress } from "@gltf-transform/functions";
import sharp from "sharp";
import * as THREE from "three";
import fs from "fs";

const SRC = "/root/avpipe/cc";
const OUT = "/app/frontend/public/assets/avatar2";
fs.mkdirSync(OUT, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const J = JSON.parse(fs.readFileSync(`${SRC}/base_body.joints.json`));

export const PRESET = {
  f: { gender_female: 1, weight_min: 0.45, muscle_min: 0.25, proportions_ideal: 1, height_tall: 0.3, breast_cup_min: 0.55, corr_gender_female__weight_min: 0.45, corr_gender_female__muscle_min: 0.25,
    // refined sculptural face (serene mannequin): cheekbones, finer nose/jaw, soft lids, natural eye size
    face_cheekbones_incr: 0.5, face_jaw_width_decr: 0.18, face_chin_incr: 0.22, face_nose_width_decr: 0.35, face_nose_length_decr: 0.12, face_lips_incr: 0.22, face_mouth_width_decr: 0.1, face_eye_size_decr: 0.06, face_eye_tilt_incr: 0.1, face_forehead_decr: 0.1, blink_left: 0.1, blink_right: 0.1 },
  m: { gender_male: 1, weight_min: 0.4, muscle_min: 0.15, proportions_ideal: 1, height_tall: 0.35, corr_gender_male__weight_min: 0.4, corr_gender_male__muscle_min: 0.15,
    face_cheekbones_incr: 0.45, face_jaw_width_incr: 0.22, face_chin_incr: 0.28, face_nose_width_decr: 0.22, face_nose_length_decr: 0.05, face_lips_decr: 0.05, face_eye_size_decr: 0.05, face_forehead_decr: 0.1, blink_left: 0.1, blink_right: 0.1 },
};
const KEEP = ["weight_min", "weight_max", "face_jaw_width_decr", "face_jaw_width_incr", "face_chin_decr", "face_chin_incr", "face_cheekbones_decr", "face_cheekbones_incr"];
const HAIR = { f: ["long01", "bob01", "bob02", "ponytail01", "braid01", "short04"], m: ["short02", "short04", "afro01", "bob02", "ponytail01"] };

function bakeMeshes(doc, w) {
  const done = new Set();
  for (const mesh of doc.getRoot().listMeshes()) {
    const names = mesh.getExtras().targetNames || [];
    for (const prim of mesh.listPrimitives()) {
      const targets = prim.listTargets();
      const pos = prim.getAttribute("POSITION");
      const fresh = !done.has(pos);
      done.add(pos);
      const arr = pos.getArray().slice();
      names.forEach((n, t) => {
        const k = w[n];
        if (!k || !targets[t] || !fresh) return;
        const d = targets[t].getAttribute("POSITION");
        const e = [0, 0, 0];
        for (let i = 0; i < d.getCount(); i++) { d.getElement(i, e); arr[i * 3] += e[0] * k; arr[i * 3 + 1] += e[1] * k; arr[i * 3 + 2] += e[2] * k; }
      });
      pos.setArray(arr);
      targets.forEach((tg, t) => { if (!KEEP.includes(names[t])) { prim.removeTarget(tg); tg.listAttributes().forEach((a) => a.getName); } });
    }
    mesh.setExtras({ targetNames: names.filter((n) => KEEP.includes(n)) });
    mesh.setWeights(KEEP.map(() => 0).slice(0, (mesh.getExtras().targetNames || []).length));
  }
}

function relocateJoints(doc, w) {
  const nodes = doc.getRoot().listNodes();
  const byName = new Map(nodes.map((n) => [n.getName(), n]));
  const target = (name) => {
    const b = J.bones[name];
    if (!b) return null;
    const v = new THREE.Vector3(...b);
    Object.entries(w).forEach(([m, k]) => { const o = J.morphs[m]?.[name]; if (o) v.add(new THREE.Vector3(...o).multiplyScalar(k)); });
    return v;
  };
  const world = (n) => {
    const m = new THREE.Matrix4();
    const chain = [];
    for (let x = n; x; x = x.getParentNode()) chain.unshift(x);
    chain.forEach((x) => m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...x.getTranslation()), new THREE.Quaternion(...x.getRotation()), new THREE.Vector3(...x.getScale()))));
    return m;
  };
  const order = [];
  const visit = (n) => { order.push(n); n.listChildren().forEach(visit); };
  doc.getRoot().listScenes().forEach((s) => s.listChildren().forEach(visit));
  const pelvisOld = byName.get("pelvis")?.getTranslation().slice();
  for (const n of order) {
    const t = target(n.getName());
    if (!t) continue;
    const parent = n.getParentNode();
    const local = parent ? t.clone().applyMatrix4(world(parent).invert()) : t;
    n.setTranslation(local.toArray());
  }
  for (const skin of doc.getRoot().listSkins()) {
    const joints = skin.listJoints();
    const ibm = new Float32Array(joints.length * 16);
    joints.forEach((j, i) => world(j).invert().toArray(ibm, i * 16));
    skin.getInverseBindMatrices().setArray(ibm);
  }
  const pel = byName.get("pelvis");
  if (pel && pelvisOld) {
    const d = pel.getTranslation().map((v, i) => v - pelvisOld[i]);
    for (const a of doc.getRoot().listAnimations()) for (const c of a.listChannels()) {
      if (c.getTargetNode() !== pel || c.getTargetPath() !== "translation") continue;
      const out = c.getSampler().getOutput();
      const v = out.getArray().slice();
      for (let i = 0; i < v.length; i += 3) { v[i] += d[0]; v[i + 1] += d[1]; v[i + 2] += d[2]; }
      out.setArray(v);
    }
  }
}

async function write(doc, file, size) {
  await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [size, size], quality: 80 }));
  await io.write(`${OUT}/${file}`, doc);
  console.log(file, (fs.statSync(`${OUT}/${file}`).size / 1024).toFixed(0), "KB");
}

for (const g of ["f", "m"]) {
  const w = PRESET[g];
  const body = await io.read(`${SRC}/base_body_anim.glb`);
  const root = body.getRoot();
  root.listNodes().forEach((n) => { if (/Teeth|Tongue/.test(n.getName())) { n.getMesh()?.dispose(); n.dispose(); } });
  root.listAnimations().forEach((a) => {
    if (!["walk", "idle"].includes(a.getName())) { a.listChannels().forEach((c) => c.dispose()); a.listSamplers().forEach((s) => s.dispose()); a.dispose(); return; }
    a.listChannels().forEach((c) => { if (c.getTargetPath() === "scale" || (c.getTargetPath() === "translation" && c.getTargetNode()?.getName() !== "pelvis")) c.dispose(); });
    const used = new Set(a.listChannels().map((c) => c.getSampler()));
    a.listSamplers().forEach((s) => { if (!used.has(s)) s.dispose(); });
  });
  bakeMeshes(body, w);
  relocateJoints(body, w);
  await write(body, `body-${g}.glb`, 1024);
  const files = [...HAIR[g].map((h) => [`hair_${h}.glb`, `hair-${g}-${h}.glb`, 768]), ["clothing_shoes.glb", `shoes-${g}.glb`, 256]];
  for (const [src, dst, size] of files) {
    const d = await io.read(`${SRC}/${src}`);
    d.getRoot().listAnimations().forEach((a) => a.dispose());
    bakeMeshes(d, w);
    relocateJoints(d, w);
    await write(d, dst, size);
  }
}
