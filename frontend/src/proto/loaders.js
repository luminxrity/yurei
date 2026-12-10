import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export const BASE = "/assets/avatar";
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const texLoader = new THREE.TextureLoader();
const cache = new Map();

const once = (key, fn) => {
  if (!cache.has(key)) cache.set(key, fn().catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
};

export const loadGLB = (file, base = BASE) => once(`${base}/${file}`, () => gltf.loadAsync(`${base}/${file}`));
export const loadManifest = (base = BASE) => once(`${base}/manifest`, () => fetch(`${base}/tex/manifest.json`).then((r) => {
  if (!r.ok) throw new Error("manifest");
  return r.json();
}));

export const loadTex = (name, base = BASE) => once(`${base}/tex:${name}`, () => texLoader.loadAsync(`${base}/tex/${name}.webp`).then((t) => {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}));

export const loadTexSafe = (name, base = BASE) => loadTex(name, base).catch(() => null);
