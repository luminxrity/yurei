import * as THREE from "three";
import { attrArray, smooth, girthDelta } from "./rig";

const weld = (P, n) => {
  const map = new Map();
  const canon = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(P[i * 3] * 1e4)},${Math.round(P[i * 3 + 1] * 1e4)},${Math.round(P[i * 3 + 2] * 1e4)}`;
    if (!map.has(k)) map.set(k, i);
    canon[i] = map.get(k);
  }
  return canon;
};

// position along the arm (0 shoulder → 1 wrist), mirrored to the left arm; works for T- and A-pose rigs
export const armAxis = (J) => {
  const S = J.upperarm_l, A = J.hand_l.clone().sub(S);
  const U = new THREE.Vector3(-A.y, A.x, 0).normalize();
  if (U.y < 0) U.negate();
  return { S, A, L2: A.lengthSq(), U };
};
export const armT = (J, x, y, z) => {
  const { S, A, L2 } = armAxis(J);
  return ((Math.abs(x) - S.x) * A.x + (y - S.y) * A.y + (z - S.z) * A.z) / L2;
};

export const cuts = (J) => ({
  tW: 1 - 0.012 / J.hand_l.distanceTo(J.upperarm_l),
  hemY: J.pelvis.y - 0.035,
  wristX: J.hand_l.x - 0.012,
  neckY: (z) => J.neck_01.y - 0.012 - Math.max(0, z - J.neck_01.z) * 0.45 + Math.max(0, J.neck_01.z - z) * 0.05,
  waistY: J.pelvis.y + 0.085,
  ankleY: J.foot_l.y + 0.045,
});

const neckZone = (rig, C, ref) => ref.y > rig.J.spine_03.y + 0.06 && Math.hypot(ref.x, ref.z - rig.J.neck_01.z) < C.rN && ref.y > C.neckY(ref.z) - 0.004;

function neckRadius(rig, P) {
  const N = rig.J.neck_01;
  let r = 0;
  for (let i = 0; i < rig.n; i++) {
    if (rig.W.neck[i] < 0.7 || Math.abs(P[i * 3 + 1] - N.y) > 0.03) continue;
    r = Math.max(r, Math.hypot(P[i * 3], P[i * 3 + 2] - N.z));
  }
  return r + 0.012;
}

function snap(kind, rig, C, v, ref) {
  if (kind === "pull") {
    if (neckZone(rig, C, ref)) v.y = C.neckY(ref.z);
    else if (armT(rig.J, ref.x, ref.y, ref.z) > C.tW - 0.06) {
      const { A } = armAxis(rig.J);
      const d = C.tW - armT(rig.J, v.x, v.y, v.z);
      v.x += Math.sign(ref.x) * A.x * d; v.y += A.y * d; v.z += A.z * d;
    }
    else if (ref.y < C.hemY + 0.05) v.y = C.hemY;
  } else if (ref.y > C.waistY - 0.06) v.y = C.waistY;
  else if (ref.y < C.ankleY + 0.06) v.y = C.ankleY;
}

export function regionOf(kind, rig, P) {
  const { J, W, n } = rig;
  const C = cuts(J);
  C.rN = neckRadius(rig, P);
  const inc = new Uint8Array(n);
  if (kind === "pull") {
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (y < C.hemY || (W.arm[i] > 0.3 && armT(J, x, y, z) > C.tW)) continue;
      if (W.head[i] > 0.45 || (y > C.neckY(z) + 0.06 && Math.hypot(x, z - J.neck_01.z) < C.rN)) continue;
      inc[i] = 1;
    }
  } else {
    const { waistY, ankleY } = C;
    for (let i = 0; i < n; i++) {
      const y = P[i * 3 + 1];
      if (y > waistY || y < ankleY || W.arm[i] > 0.3) continue;
      inc[i] = 1;
    }
  }
  return inc;
}

const EASE = {
  pull: (p, a, J, out, rig) => {
    const C = cuts(J);
    if (a > 0.5) {
      const t = armT(J, p.x, p.y, p.z) / C.tW;
      return 0.012 + (rig.loose ? 0.034 : 0.022) * (1 - smooth(0.84, 0.95, t));
    }
    const hem = smooth(C.hemY + 0.07, C.hemY + 0.02, p.y);
    return 0.024 + 0.016 * smooth(J.spine_03.y, J.spine_01.y, p.y) - 0.008 * hem;
  },
  cargo: (p, a, J, out, rig) => {
    const C = cuts(J);
    const leg = smooth(J.pelvis.y - 0.07, J.thigh_l.y - 0.28, p.y);
    const ankle = smooth(C.ankleY + 0.12, C.ankleY + 0.03, p.y);
    const low = smooth(J.thigh_l.y - 0.2, J.calf_l.y - 0.1, p.y);
    return 0.01 + (0.016 + 0.02 * out + 0.012 * low) * leg - (rig.loose ? 0.008 : 0.02) * ankle * leg;
  },
};
const ITER = { pull: 26, cargo: 22 };

// Builds a garment shell from the body surface: smoothed, offset, rim band at openings, skin weights copied.
// oversized / straight-leg drape: radial max carried down from chest (pull) or thigh (cargo)
function drape(kind, rig, G, P) {
  const { J, W } = rig;
  const NB = 40, NY = 32;
  const cut = cuts(J);
  const cols = kind === "pull" ? [[0, J.spine_02.z]] : [[1, 0], [-1, 0]];
  cols.forEach(([side]) => {
    const top = kind === "pull" ? J.spine_03.y + 0.04 : J.pelvis.y - 0.12;
    const bot = kind === "pull" ? cut.hemY : cut.ankleY;
    const axis = (y) => {
      if (kind === "pull") return [0, J.spine_02.z];
      const t = Math.min(1, Math.max(0, (J.thigh_l.y - y) / (J.thigh_l.y - J.foot_l.y)));
      return [side * (J.thigh_l.x + (J.foot_l.x - J.thigh_l.x) * t), J.thigh_l.z + (J.foot_l.z - J.thigh_l.z) * t];
    };
    const R = new Float32Array(NB * NY);
    const sel = [];
    G.forEach((q, k) => {
      if (W.arm[k] > 0.3 || q.y > top || q.y < bot) return;
      if (kind === "cargo" && Math.sign(P[k * 3] || 1) !== side) return;
      const [ax, az] = axis(q.y);
      const th = Math.atan2(q.x - ax, q.z - az);
      const b = Math.min(NB - 1, Math.floor(((th + Math.PI) / (2 * Math.PI)) * NB));
      const yb = Math.min(NY - 1, Math.floor(((top - q.y) / (top - bot)) * NY));
      const r = Math.hypot(q.x - ax, q.z - az);
      R[yb * NB + b] = Math.max(R[yb * NB + b], r);
      sel.push([q, ax, az, b, yb, r]);
    });
    const keep = kind === "pull" ? 1 : 0.97;
    for (let y = 1; y < NY; y++) for (let b = 0; b < NB; b++) R[y * NB + b] = Math.max(R[y * NB + b], R[(y - 1) * NB + b] * keep);
    for (let y = 0; y < NY; y++) {
      const row = R.slice(y * NB, y * NB + NB);
      for (let b = 0; b < NB; b++) R[y * NB + b] = Math.max(row[b], 0.94 * Math.max(row[(b + 1) % NB], row[(b + NB - 1) % NB]));
    }
    sel.forEach(([q, ax, az, b, yb, r]) => {
      let target = R[yb * NB + b] + (kind === "pull" ? 0.016 : 0.018);
      if (kind === "cargo") target = r + (target - r) * (1 - 0.6 * smooth(cut.ankleY + 0.05, cut.ankleY, q.y));
      if (target <= r) return;
      const k = target / Math.max(r, 1e-4);
      q.x = ax + (q.x - ax) * k;
      q.z = az + (q.z - az) * k;
    });
  });
}

export function buildShell(kind, rig, body, loose = false) {
  const g = body.geometry;
  const P = attrArray(g.attributes.position);
  const Nn = attrArray(g.attributes.normal);
  const n = rig.n;
  const inc = regionOf(kind, rig, P);
  const canon = weld(P, n);
  const index = g.index.array;
  const tris = [];
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t], b = index[t + 1], c = index[t + 2];
    if (inc[a] && inc[b] && inc[c]) tris.push(a, b, c);
  }
  // canonical adjacency + boundary detection
  const edges = new Map();
  const nb = new Map();
  const addN = (u, v) => { if (!nb.has(u)) nb.set(u, new Set()); nb.get(u).add(v); };
  for (let t = 0; t < tris.length; t += 3) {
    for (let e = 0; e < 3; e++) {
      const u = canon[tris[t + e]], v = canon[tris[t + ((e + 1) % 3)]];
      addN(u, v); addN(v, u);
      const k = u < v ? `${u}_${v}` : `${v}_${u}`;
      edges.set(k, (edges.get(k) || 0) + 1);
    }
  }
  const boundary = new Set();
  edges.forEach((c, k) => { if (c === 1) k.split("_").forEach((x) => boundary.add(+x)); });
  // Laplacian smoothing on canonical vertices
  const keys = [...nb.keys()];
  const K = keys.length;
  const loc = new Map(keys.map((k, i) => [k, i]));
  const off = new Int32Array(K + 1);
  keys.forEach((k, i) => { off[i + 1] = off[i] + nb.get(k).size; });
  const adj = new Int32Array(off[K]);
  keys.forEach((k, i) => { let j = off[i]; nb.get(k).forEach((m) => { adj[j++] = loc.get(m); }); });
  const lamOf = new Float32Array(K).map((_, i) => (boundary.has(keys[i]) ? 0.25 : 0.6));
  let A = new Float32Array(K * 3), Bf = new Float32Array(K * 3);
  keys.forEach((k, i) => { A[i * 3] = P[k * 3]; A[i * 3 + 1] = P[k * 3 + 1]; A[i * 3 + 2] = P[k * 3 + 2]; });
  for (let it = 0; it < ITER[kind]; it++) {
    for (let i = 0; i < K; i++) {
      let x = 0, y = 0, z = 0;
      for (let j = off[i]; j < off[i + 1]; j++) { const m = adj[j] * 3; x += A[m]; y += A[m + 1]; z += A[m + 2]; }
      const c = off[i + 1] - off[i], l = lamOf[i];
      Bf[i * 3] = A[i * 3] + (x / c - A[i * 3]) * l;
      Bf[i * 3 + 1] = A[i * 3 + 1] + (y / c - A[i * 3 + 1]) * l;
      Bf[i * 3 + 2] = A[i * 3 + 2] + (z / c - A[i * 3 + 2]) * l;
    }
    [A, Bf] = [Bf, A];
  }
  const S = new Map(keys.map((k, i) => [k, new THREE.Vector3(A[i * 3], A[i * 3 + 1], A[i * 3 + 2])]));
  // smoothed normals
  const SN = new Map(keys.map((k) => [k, new THREE.Vector3()]));
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), fn = new THREE.Vector3();
  for (let t = 0; t < tris.length; t += 3) {
    const a = canon[tris[t]], b = canon[tris[t + 1]], c = canon[tris[t + 2]];
    va.subVectors(S.get(b), S.get(a)); vb.subVectors(S.get(c), S.get(a));
    fn.crossVectors(va, vb);
    SN.get(a).add(fn); SN.get(b).add(fn); SN.get(c).add(fn);
  }
  SN.forEach((v) => v.normalize());
  // offset + min gap
  const G = new Map();
  const bn = new THREE.Vector3(), bp = new THREE.Vector3();
  keys.forEach((k) => {
    bp.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
    bn.set(Nn[k * 3], Nn[k * 3 + 1], Nn[k * 3 + 2]).normalize();
    const out = Math.abs(bp.x) < 0.02 ? 1 : (bn.x * Math.sign(bp.x) + 1) / 2;
    const ease = EASE[kind](bp, rig.W.arm[k], rig.J, out, rig);
    const q = S.get(k).clone().addScaledVector(SN.get(k), ease);
    const d = q.clone().sub(bp).dot(bn);
    const gap = 0.007;
    if (d < gap) q.addScaledVector(bn, gap - d);
    G.set(k, q);
  });
  if (loose) {
    drape(kind, rig, G, P);
    // relax the draped surface (softens bust / shoulder peaks) while staying off the skin
    const Q = new Float32Array(K * 3), T = new Float32Array(K * 3);
    keys.forEach((k, i) => { const q = G.get(k); Q[i * 3] = q.x; Q[i * 3 + 1] = q.y; Q[i * 3 + 2] = q.z; });
    const q = new THREE.Vector3();
    for (let it = 0; it < 40; it++) {
      for (let i = 0; i < K; i++) {
        const k = keys[i];
        if (boundary.has(k)) { T.set(Q.subarray(i * 3, i * 3 + 3), i * 3); continue; }
        let x = 0, y = 0, z = 0;
        for (let j = off[i]; j < off[i + 1]; j++) { const m = adj[j] * 3; x += Q[m]; y += Q[m + 1]; z += Q[m + 2]; }
        const c = off[i + 1] - off[i];
        const lam = it % 2 ? -0.53 : 0.5;
        q.set(Q[i * 3] + (x / c - Q[i * 3]) * lam, Q[i * 3 + 1] + (y / c - Q[i * 3 + 1]) * lam, Q[i * 3 + 2] + (z / c - Q[i * 3 + 2]) * lam);
        const sp = S.get(k), sn = SN.get(k);
        const d = q.clone().sub(sp).dot(sn);
        if (d < 0.01) q.addScaledVector(sn, 0.01 - d);
        T[i * 3] = q.x; T[i * 3 + 1] = q.y; T[i * 3 + 2] = q.z;
      }
      Q.set(T);
    }
    keys.forEach((k, i) => G.get(k).set(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]));
  }
  // straighten opening loops
  for (let it = 0; it < 6; it++) {
    const nxt = new Map();
    boundary.forEach((k) => {
      const ns = [...nb.get(k)].filter((m) => boundary.has(m));
      if (ns.length !== 2) return;
      const q = G.get(k).clone().multiplyScalar(0.5).addScaledVector(G.get(ns[0]), 0.25).addScaledVector(G.get(ns[1]), 0.25);
      nxt.set(k, q);
    });
    nxt.forEach((q, k) => G.set(k, q));
  }
  // assemble: outer shell (canonical verts) + rim inner verts
  const list = keys;
  const at = new Map(list.map((k, i) => [k, i]));
  const rim = [...boundary];
  const rimAt = new Map(rim.map((k, i) => [k, list.length + i]));
  const count = list.length + rim.length;
  const pos = new Float32Array(count * 3);
  const src = new Int32Array(count);
  const C = cuts(rig.J);
  C.rN = neckRadius(rig, P);
  const ref = new THREE.Vector3();
  list.forEach((k, i) => {
    const q = G.get(k);
    ref.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
    if (boundary.has(k)) snap(kind, rig, C, q, ref);
    else if (kind === "pull" && neckZone(rig, C, ref)) q.y = C.neckY(ref.z);
    if (loose && kind === "pull" && ref.y > rig.J.spine_03.y) {
      // no trapezius peaks: the shoulder line falls away from the collar
      const d = Math.hypot(q.x, q.z - rig.J.neck_01.z);
      q.y = Math.min(q.y, C.neckY(q.z) - 0.3 * Math.max(0, d - C.rN));
    }
    q.toArray(pos, i * 3);
    src[i] = k;
  });
  if (loose && kind === "pull") {
    // clean crew neckline: circular moving average of the neck loop (radius + height) around the neck axis
    const N = rig.J.neck_01, loop = rim.filter((k) => rig.W.arm[k] < 0.3 && P[k * 3 + 1] > rig.J.spine_03.y - 0.03 && Math.hypot(P[k * 3], P[k * 3 + 2] - N.z) < C.rN + 0.12).map((k) => {
      const i = at.get(k), x = pos[i * 3], z = pos[i * 3 + 2] - N.z;
      return { i, th: Math.atan2(x, z), r: Math.hypot(x, z), y: pos[i * 3 + 1] };
    }).sort((a, b) => a.th - b.th);
    const L = loop.length;
    for (let it = 0; it < 8 && L > 12; it++) {
      const r = loop.map((_, j) => { let sr = 0, sy = 0; for (let d = -7; d <= 7; d++) { const o = loop[(j + d + L) % L]; sr += o.r; sy += o.y; } return [sr / 15, sy / 15]; });
      loop.forEach((o, j) => { [o.r, o.y] = r[j]; });
    }
    loop.forEach((o) => { pos[o.i * 3] = Math.sin(o.th) * o.r; pos[o.i * 3 + 2] = N.z + Math.cos(o.th) * o.r; pos[o.i * 3 + 1] = C.neckY(pos[o.i * 3 + 2]); });
  }
  const rimOf = new Int32Array(rim.length);
  rim.forEach((k, i) => {
    const j = list.length + i;
    if (loose) {
      // bevelled band: inner rim = outer edge pushed ~7 mm inward (reads as fabric thickness, no body-surface zigzag)
      const o = at.get(k);
      bp.set(pos[o * 3], pos[o * 3 + 1], pos[o * 3 + 2]);
      const N = rig.J.neck_01;
      if (kind === "pull" && P[k * 3 + 1] > rig.J.spine_03.y - 0.03 && Math.hypot(P[k * 3], P[k * 3 + 2] - N.z) < C.rN + 0.12) {
        // neck rib: fold straight inward towards the neck axis and slightly down (smooth, even band)
        bn.set(-bp.x, 0, N.z - bp.z).normalize();
        bp.addScaledVector(bn, 0.008).y -= 0.004;
      } else bp.addScaledVector(bn.set(Nn[k * 3], Nn[k * 3 + 1], Nn[k * 3 + 2]).normalize(), -0.007);
      bp.toArray(pos, j * 3);
      src[j] = k;
      rimOf[i] = o;
      return;
    }
    bp.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
    bn.set(Nn[k * 3], Nn[k * 3 + 1], Nn[k * 3 + 2]).normalize();
    bp.addScaledVector(bn, 0.003);
    snap(kind, rig, C, bp, ref.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]));
    bp.toArray(pos, j * 3);
    src[j] = k;
  });
  const idx = [];
  for (let t = 0; t < tris.length; t += 3) idx.push(at.get(canon[tris[t]]), at.get(canon[tris[t + 1]]), at.get(canon[tris[t + 2]]));
  edges.forEach((c, key) => {
    if (c !== 1) return;
    const [u, v] = key.split("_").map(Number);
    idx.push(at.get(u), at.get(v), rimAt.get(v), at.get(u), rimAt.get(v), rimAt.get(u));
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const si = new Uint16Array(count * 4), sw = new Float32Array(count * 4);
  const pelvis = rig.idx.pelvis;
  for (let i = 0; i < count; i++) for (let k = 0; k < 4; k++) {
    let b = rig.si[src[i] * 4 + k];
    if (kind === "pull" && /^thigh/.test(rig.names[b])) b = pelvis;
    si[i * 4 + k] = b;
    sw[i * 4 + k] = rig.sw[src[i] * 4 + k];
  }
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  geo.computeVertexNormals();
  if (loose) {
    // relax normals: dense skin detail (e.g. nipples) collapses under smoothing into folded fans
    const N = geo.attributes.normal.array, acc = new Float32Array(N.length);
    for (let it = 0; it < 16; it++) {
      acc.set(N);
      for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) {
        const a = idx[t + e] * 3, b = idx[t + ((e + 1) % 3)] * 3;
        for (let c = 0; c < 3; c++) { acc[a + c] += N[b + c]; acc[b + c] += N[a + c]; }
      }
      for (let i = 0; i < count; i++) {
        const l = Math.hypot(acc[i * 3], acc[i * 3 + 1], acc[i * 3 + 2]) || 1;
        for (let c = 0; c < 3; c++) N[i * 3 + c] = acc[i * 3 + c] / l;
      }
    }
  }
  // body cover mask: included, not on boundary ring
  const cover = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (!inc[i] || !nb.has(canon[i]) || boundary.has(canon[i])) continue;
    ref.set(P[i * 3], P[i * 3 + 1] + 0.012, P[i * 3 + 2]);
    if (kind === "pull" && neckZone(rig, C, ref)) continue;
    cover[i] = 1;
  }
  return { geo, src, cover, count, shellCount: list.length, rimOf: loose ? rimOf : null };
}

// build morph targets (girth) shared by body and garments
export function girthMorphs(rig, geo, srcIdx) {
  const pos = geo.attributes.position;
  const n = pos.count;
  const thin = new Float32Array(n * 3), wide = new Float32Array(n * 3);
  const p = new THREE.Vector3(), d = new THREE.Vector3();
  const si = [0, 0, 0, 0], sw = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const s = srcIdx ? srcIdx[i] : i;
    for (let k = 0; k < 4; k++) { si[k] = rig.si[s * 4 + k]; sw[k] = rig.sw[s * 4 + k]; }
    p.fromBufferAttribute(pos, i);
    girthDelta(rig, p, si, sw, d);
    const torso = smooth(rig.J.thigh_l.y - 0.1, rig.J.pelvis.y, p.y) * (1 - rig.W.arm[s]);
    const kT = -0.13 - 0.03 * torso, kW = 0.13 + 0.05 * torso;
    d.toArray(thin, i * 3); d.toArray(wide, i * 3);
    for (let c = 0; c < 3; c++) { thin[i * 3 + c] *= kT; wide[i * 3 + c] *= kW; }
  }
  return [new THREE.Float32BufferAttribute(thin, 3), new THREE.Float32BufferAttribute(wide, 3)];
}
