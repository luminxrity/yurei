// Offline asset pipeline for the prototype avatar (run from /root/avpipe/tools: node /app/tools/avatar/prep.mjs)
import { NodeIO, Document } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, meshopt, textureCompress } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import * as THREE from "three";
import fs from "fs";

const SRC = "/root/avpipe/src";
const UBC = `${SRC}/ubc/Universal Base Characters[Standard]`;
const BASE = `${UBC}/Base Characters/Godot - UE`;
const HAIR = `${UBC}/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)`;
const OUT = "/app/frontend/public/assets/avatar";
fs.mkdirSync(OUT, { recursive: true });

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });

const KEEP = new Set(["POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"]);
const strip = (doc) => doc.getRoot().listMeshes().forEach((m) => m.listPrimitives().forEach((p) => {
  p.listSemantics().forEach((s) => { if (!KEEP.has(s)) p.setAttribute(s, null); });
}));

async function tex(doc, buf, name, size, opts = {}) {
  const png = await sharp(buf).resize(size, size).png().toBuffer();
  return doc.createTexture(name).setImage(png).setMimeType("image/png");
}

async function finish(doc, file, texSize = 1024) {
  await doc.transform(
    prune(), dedup(),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [texSize, texSize], quality: 82 }),
  );
  await io.write(`${OUT}/${file}`, doc);
  console.log(file, (fs.statSync(`${OUT}/${file}`).size / 1024).toFixed(0), "KB");
}

// skin mask: R=255 skin, 0 = painted underwear
async function skinMask(file) {
  const { data, info } = await sharp(`${BASE}/${file}`).resize(1024, 1024).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < info.width * info.height; i++) {
    const r = data[i * info.channels], g = data[i * info.channels + 1], b = data[i * info.channels + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const v = sat < 28 && r < 120 ? 0 : 255;
    out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = v;
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } }).blur(1.2).png().toBuffer();
}

// eye: RGB greyscale, A = iris mask
async function eyeTex() {
  const { data, info } = await sharp(`${BASE}/T_Eye_Brown.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  let cx = 0, cy = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (data[i] < 120 && data[i + 1] < 90) { cx += x; cy += y; n++; }
  }
  cx /= n; cy /= n;
  const R = Math.sqrt(n / Math.PI) * 1.05;
  const out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const d = Math.hypot(x - cx, y - cy) / R;
    const iris = d < 1 ? 1 : d < 1.15 ? (1.15 - d) / 0.15 : 0;
    const l = 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
    const sclera = Math.min(255, 228 + (l - 200) * 0.1);
    const pupil = d < 0.38 ? 0.15 : 1;
    const v = iris > 0 ? Math.min(255, (l * 0.6 + 110) * pupil) : sclera;
    out[i] = out[i + 1] = out[i + 2] = Math.max(0, v);
    out[i + 3] = Math.round(Math.max(iris, 0.004) * 255);
  }
  console.log("eye center", cx.toFixed(1), cy.toFixed(1), "R", R.toFixed(1));
  return sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
}

async function body(gender) {
  const G = gender === "f" ? "Female" : "Male";
  const doc = await io.read(`${BASE}/Superhero_${G}_FullBody.gltf`);
  strip(doc);
  const root = doc.getRoot();
  root.listNodes().forEach((n) => { if (n.getMesh()) n.getMesh().setName(n.getName().startsWith("Super") ? "Body" : n.getName()); });
  root.listNodes().forEach((n) => { if (/^super/i.test(n.getName())) n.setName("Body"); });
  const mask = await skinMask(gender === "f" ? "T_Superhero_Female_Dark_BaseColor.png" : "T_Superhero_Male_Dark.png");
  const eye = await eyeTex();
  for (const m of root.listMaterials()) {
    m.setMetallicRoughnessTexture(null);
    if (/Superhero/.test(m.getName())) { m.setName("Skin"); m.setBaseColorTexture(await tex(doc, mask, "mask", 1024)); }
    else if (/Eyes/.test(m.getName())) { m.setName("Eye"); m.setBaseColorTexture(await tex(doc, eye, "eye", 256)); m.setNormalTexture(null); }
    else m.setName("Brow");
  }
  await finish(doc, `body-${gender}.glb`, 1024);
}

function worldMatrix(node) {
  const m = new THREE.Matrix4();
  const chain = [];
  for (let n = node; n; n = n.getParentNode()) chain.unshift(n);
  chain.forEach((n) => {
    const l = new THREE.Matrix4().compose(new THREE.Vector3(...n.getTranslation()), new THREE.Quaternion(...n.getRotation()), new THREE.Vector3(...n.getScale()));
    m.multiply(l);
  });
  return m;
}

async function hair() {
  const out = new Document();
  const buffer = out.createBuffer();
  const scene = out.createScene("Hair");
  const mats = {};
  const files = fs.readdirSync(HAIR).filter((f) => f.endsWith(".gltf"));
  for (const f of files) {
    const doc = await io.read(`${HAIR}/${f}`);
    const head = doc.getRoot().listNodes().find((n) => n.getName() === "Head");
    const inv = worldMatrix(head).invert();
    const node = doc.getRoot().listNodes().find((n) => n.getMesh());
    const nodeW = worldMatrix(node);
    const M = inv.clone().multiply(nodeW);
    const nm = new THREE.Matrix3().getNormalMatrix(M);
    const prim = node.getMesh().listPrimitives()[0];
    const pos = prim.getAttribute("POSITION").getArray().slice();
    const nor = prim.getAttribute("NORMAL").getArray().slice();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.length; i += 3) {
      v.fromArray(pos, i).applyMatrix4(M).toArray(pos, i);
      v.fromArray(nor, i).applyMatrix3(nm).normalize().toArray(nor, i);
    }
    const srcMat = prim.getMaterial();
    const key = srcMat.getName();
    if (!mats[key]) {
      const bc = srcMat.getBaseColorTexture(), nt = srcMat.getNormalTexture();
      mats[key] = out.createMaterial(key).setRoughnessFactor(0.85).setMetallicFactor(0)
        .setBaseColorTexture(out.createTexture(key + "_c").setImage(bc.getImage()).setMimeType(bc.getMimeType()))
        .setNormalTexture(out.createTexture(key + "_n").setImage(nt.getImage()).setMimeType(nt.getMimeType()));
    }
    const p = out.createPrimitive()
      .setAttribute("POSITION", out.createAccessor().setType("VEC3").setArray(pos).setBuffer(buffer))
      .setAttribute("NORMAL", out.createAccessor().setType("VEC3").setArray(nor).setBuffer(buffer))
      .setAttribute("TEXCOORD_0", out.createAccessor().setType("VEC2").setArray(prim.getAttribute("TEXCOORD_0").getArray().slice()).setBuffer(buffer))
      .setIndices(out.createAccessor().setType("SCALAR").setArray(prim.getIndices().getArray().slice()).setBuffer(buffer))
      .setMaterial(mats[key]);
    const name = f.replace(".gltf", "");
    scene.addChild(out.createNode(name).setMesh(out.createMesh(name).addPrimitive(p)));
  }
  await finish(out, "hair.glb", 1024);
}

async function anims() {
  const doc = await io.read(`${SRC}/ual/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb`);
  const root = doc.getRoot();
  const keep = new Set(["Idle_Loop", "Walk_Formal_Loop", "Walk_Loop"]);
  root.listAnimations().forEach((a) => {
    if (!keep.has(a.getName())) {
      a.listSamplers().forEach((sm) => sm.dispose());
      a.listChannels().forEach((c) => c.dispose());
      return a.dispose();
    }
    a.listChannels().forEach((c) => {
      const p = c.getTargetPath();
      const n = c.getTargetNode()?.getName();
      if (p === "scale" || (p === "translation" && n !== "pelvis")) c.dispose();
    });
    const used = new Set(a.listChannels().map((c) => c.getSampler()));
    a.listSamplers().forEach((sm) => { if (!used.has(sm)) sm.dispose(); });
  });
  root.listNodes().forEach((n) => { if (n.getMesh()) { n.getMesh().dispose(); n.setSkin(null); } });
  root.listSkins().forEach((s) => s.dispose());
  root.listMaterials().forEach((m) => m.dispose());
  root.listTextures().forEach((t) => t.dispose());
  await doc.transform(prune({ keepLeaves: true }), dedup());
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  await io.write(`${OUT}/anims.glb`, doc);
  console.log("anims.glb", (fs.statSync(`${OUT}/anims.glb`).size / 1024).toFixed(0), "KB");
}

const only = process.argv[2];
if (!only || only === "body") { await body("f"); await body("m"); }
if (!only || only === "hair") await hair();
if (!only || only === "anims") await anims();
