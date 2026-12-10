import * as THREE from "three";

export const attrArray = (attr) => {
  const out = new Float32Array(attr.count * attr.itemSize);
  for (let i = 0; i < attr.count; i++) for (let k = 0; k < attr.itemSize; k++) out[i * attr.itemSize + k] = attr.getComponent(i, k);
  return out;
};

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const CHILD = {
  pelvis: "spine_01", spine_01: "spine_02", spine_02: "spine_03", spine_03: "neck_01",
  thigh_l: "calf_l", calf_l: "foot_l", thigh_r: "calf_r", calf_r: "foot_r",
  clavicle_l: "upperarm_l", upperarm_l: "lowerarm_l", lowerarm_l: "hand_l",
  clavicle_r: "upperarm_r", upperarm_r: "lowerarm_r", lowerarm_r: "hand_r",
};

export function makeRig(body) {
  const sk = body.skeleton;
  const idx = {};
  sk.bones.forEach((b, i) => { idx[b.name] = i; });
  const J = {};
  sk.bones.forEach((b, i) => { J[b.name] = new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); });
  const g = body.geometry;
  const n = g.attributes.position.count;
  const si = attrArray(g.attributes.skinIndex);
  const sw = attrArray(g.attributes.skinWeight);
  const names = sk.bones.map((b) => b.name);
  const group = (test) => {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (test(names[si[i * 4 + k]])) out[i] += sw[i * 4 + k];
    return out;
  };
  const W = {
    arm: group((b) => /upperarm|lowerarm|hand|thumb|index|middle|ring|pinky/.test(b)),
    hand: group((b) => /hand|thumb|index|middle|ring|pinky/.test(b)),
    head: group((b) => b === "Head" || b === "head"),
    neck: group((b) => b === "neck_01" || b === "Head" || b === "head"),
    foot: group((b) => /^(foot|ball)_/.test(b)),
  };
  if (idx.Head === undefined) { idx.Head = idx.head; J.Head = J.head; }
  const headBind = sk.boneInverses[idx.Head].clone().invert();
  return { sk, idx, J, names, si, sw, W, n, headBind };
}

// radial girth displacement around each bone segment, blended by skin weights
export function girthDelta(rig, p, si, sw, out) {
  out.set(0, 0, 0);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let k = 0; k < 4; k++) {
    const w = sw[k];
    if (w <= 0) continue;
    const name = rig.names[si[k]];
    const child = CHILD[name];
    if (!child) continue;
    a.copy(rig.J[name]);
    b.copy(rig.J[child]);
    const ab = b.sub(a);
    const t = Math.min(1, Math.max(0, c.copy(p).sub(a).dot(ab) / ab.lengthSq()));
    c.copy(a).addScaledVector(ab, t);
    out.addScaledVector(c.subVectors(p, c), w);
  }
  return out;
}

const FACE = {
  anguleux: (q, f) => {
    const k = smooth(f.eyeY - 0.03, f.chinY + 0.015, q.y);
    return [q.x * 0.13 * k, 0.004 * k, 0.003 * k];
  },
  rond: (q, f) => {
    const mid = (f.eyeY + f.chinY) / 2;
    const k = Math.max(0, 1 - Math.abs(q.y - mid) / ((f.eyeY - f.chinY) * 0.7));
    const kc = smooth(mid, f.chinY, q.y);
    return [q.x * 0.1 * k, 0.008 * kc, 0.006 * k];
  },
  allonge: (q, f) => {
    const k = smooth(f.eyeY - 0.01, f.chinY, q.y);
    return [-q.x * 0.05 * k, -0.02 * k, 0.002 * k];
  },
};
export const FACE_KEYS = Object.keys(FACE);

// face deformation, q in bind-world space, returns world delta
export function faceDelta(key, q, f) {
  if (q.y > f.eyeY + 0.01 || q.z < f.cz - 0.03) return [0, 0, 0];
  const front = smooth(f.cz - 0.03, f.cz + 0.03, q.z);
  const d = FACE[key](q, f);
  return [d[0] * front, d[1] * front, d[2] * front];
}
