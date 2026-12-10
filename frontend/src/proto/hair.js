import * as THREE from "three";
import { attrArray } from "./rig";

export const HAIR = {
  f: [["long", "Longs"], ["carre", "Carré"], ["chignons", "Chignons"], ["court", "Court"], ["raie", "Raie de côté"], ["chignon-bas", "Chignon bas"]],
  m: [["rase", "Rasé"], ["tondeuse", "Tondeuse"], ["raie", "Raie de côté"], ["court", "Court"], ["mi-long", "Mi-long"], ["chignon", "Chignon"]],
};
export const HAIR_SRC = { Hair_Long: "f", Hair_Buns: "f", Hair_BuzzedFemale: "f", Hair_Buzzed: "m", Hair_SimpleParted: "m", Hair_Beard: "m" };

const DEF = {
  long: { src: "Hair_Long" },
  carre: { src: "Hair_Long", clip: 0.03 },
  chignons: { src: "Hair_Buns" },
  court: { src: "Hair_BuzzedFemale" },
  raie: { src: "Hair_SimpleParted" },
  "chignon-bas": { src: "Hair_BuzzedFemale", bun: "low" },
  rase: null,
  tondeuse: { src: "Hair_Buzzed" },
  "mi-long": { src: "Hair_Long", clip: 0.01 },
  chignon: { src: "Hair_Buzzed", bun: "top" },
};

export function headInfo(scene) {
  let body;
  scene.traverse((o) => { if (o.isSkinnedMesh && o.name === "Body") body = o; });
  const sk = body.skeleton;
  const hi = sk.bones.findIndex((b) => b.name === "Head");
  const bind = sk.boneInverses[hi].clone().invert();
  const g = body.geometry;
  const P = attrArray(g.attributes.position), si = attrArray(g.attributes.skinIndex), sw = attrArray(g.attributes.skinWeight);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (let i = 0; i < g.attributes.position.count; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (si[i * 4 + k] === hi) w += sw[i * 4 + k];
    if (w > 0.6) box.expandByPoint(v.fromArray(P, i * 3));
  }
  return { bind, box };
}

const clipGeo = (geo, keep) => {
  const pos = geo.attributes.position, idx = geo.index.array, out = [];
  const v = new THREE.Vector3();
  const ok = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) ok[i] = keep(v.fromBufferAttribute(pos, i)) ? 1 : 0;
  for (let t = 0; t < idx.length; t += 3) if (ok[idx[t]] && ok[idx[t + 1]] && ok[idx[t + 2]]) out.push(idx[t], idx[t + 1], idx[t + 2]);
  const g = geo.clone();
  g.setIndex(out);
  return g;
};

// move head-local geometry from its source head onto the destination head (via bind-world head boxes)
function refit(geo, src, dst) {
  const g = geo.clone();
  const cs = src.box.getCenter(new THREE.Vector3()), ss = src.box.getSize(new THREE.Vector3());
  const cd = dst.box.getCenter(new THREE.Vector3()), sd = dst.box.getSize(new THREE.Vector3());
  const s = new THREE.Vector3(sd.x / ss.x, sd.y / ss.y, sd.z / ss.z);
  const M = new THREE.Matrix4().makeTranslation(cd.x, cd.y, cd.z)
    .multiply(new THREE.Matrix4().makeScale(s.x, s.y, s.z))
    .multiply(new THREE.Matrix4().makeTranslation(-cs.x, -cs.y, -cs.z));
  const full = dst.bind.clone().invert().multiply(M).multiply(src.bind);
  g.applyMatrix4(full);
  return g;
}

const infos = {};

export function hairVariants(G, hairScene, scenes, faceMorphs) {
  const srcInfo = (k) => infos[k] || (infos[k] = headInfo(scenes[k]));
  const dst = srcInfo(G.key);
  const headBone = G.rig.sk.bones[G.rig.idx.Head];
  const Mi = G.rig.headBind.clone().invert();
  const toLocal = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(Mi);
  const chinL = toLocal(0, G.face.chinY, G.face.eyeZ);
  const upL = new THREE.Vector3(0, 1, 0).transformDirection(Mi);
  const fwdL = new THREE.Vector3(0, 0, 1).transformDirection(Mi);
  const centerL = toLocal(0, G.face.eyeY - 0.005, G.rig.J.Head.z - 0.005);
  const geoOf = {};
  const get = (name) => {
    if (geoOf[name]) return geoOf[name];
    const s = HAIR_SRC[name];
    const src = srcInfo(s);
    const raw = hairScene.getObjectByName(name).geometry;
    geoOf[name] = src && s !== G.key ? refit(raw, src, dst) : raw.clone();
    return geoOf[name];
  };
  const meshes = {};
  const matOf = (name) => G.hairMats[hairScene.getObjectByName(name).material.name] || G.hairMats.MI_Hair_2;
  const add = (key, geo, mat) => {
    geo.morphAttributes.position = faceMorphs(G, geo, true);
    geo.morphTargetsRelative = true;
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.visible = false;
    m.updateMorphTargets();
    headBone.add(m);
    meshes[key] = m;
    return m;
  };
  const bun = (kind) => {
    const r = kind === "low" ? 0.05 : 0.04;
    const geo = new THREE.SphereGeometry(r, 28, 18);
    geo.scale(1.1, 0.85, 0.9);
    const p = centerL.clone().addScaledVector(fwdL, kind === "low" ? -0.115 : -0.06).addScaledVector(upL, kind === "low" ? -0.035 : 0.115);
    geo.translate(p.x, p.y, p.z);
    return geo;
  };
  HAIR[G.key].forEach(([key]) => {
    const d = DEF[key];
    if (!d) return;
    let geo = get(d.src);
    if (d.clip !== undefined) {
      const cut = chinL.dot(upL) + d.clip;
      geo = clipGeo(geo, (v) => v.dot(upL) > cut);
    } else geo = geo.clone();
    const m = add(key, geo, matOf(d.src));
    if (d.bun) {
      const b = new THREE.Mesh(bun(d.bun), G.hairMats.MI_Hair_2);
      b.frustumCulled = false;
      m.add(b);
    }
  });
  if (G.key === "m") {
    const beard = get("Hair_Beard");
    const bm = matOf("Hair_Beard");
    add("b:pleine", beard.clone(), bm);
    const c = new THREE.Box3().setFromBufferAttribute(beard.attributes.position).getCenter(new THREE.Vector3());
    const short = beard.clone();
    const pos = short.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(0.94).add(c); pos.setXYZ(i, v.x, v.y, v.z); }
    add("b:courte", short, bm);
    const lat = new THREE.Vector3().crossVectors(upL, fwdL).normalize();
    add("b:bouc", clipGeo(beard, (p) => Math.abs(p.clone().sub(c).dot(lat)) < 0.03), bm);
  }
  return {
    set(hair, beard, faceIdx) {
      Object.entries(meshes).forEach(([k, m]) => {
        m.visible = k === hair || k === `b:${beard}`;
        if (m.morphTargetInfluences) m.morphTargetInfluences.fill(0);
        if (faceIdx >= 0 && m.morphTargetInfluences) m.morphTargetInfluences[faceIdx] = 1;
      });
    },
  };
}
