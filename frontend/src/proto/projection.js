import * as THREE from "three";
import { smooth } from "./rig";
import { armAxis, armT } from "./garment";

const MIN_RUN = 0.04;
const rowOf = (M, v) => M.rows[Math.min(M.rows.length - 1, Math.max(0, Math.floor(v * M.rows.length)))];
const big = (runs) => runs.filter((r) => r[1] - r[0] >= MIN_RUN);
const widest = (runs) => runs.reduce((a, r) => (!a || r[1] - r[0] > a[1] - a[0] ? r : a), null);
const lerp = (a, b, t) => a + (b - a) * t;

// per-bin min/max helper over a coordinate
function bins(nb, lo, hi) {
  const mn = new Float32Array(nb).fill(Infinity), mx = new Float32Array(nb).fill(-Infinity);
  const at = (y) => Math.min(nb - 1, Math.max(0, Math.floor(((y - lo) / (hi - lo)) * nb)));
  return {
    add(y, v) { const b = at(y); mn[b] = Math.min(mn[b], v); mx[b] = Math.max(mx[b], v); },
    done() {
      for (let pass = 0; pass < 2; pass++) for (let b = 0; b < nb; b++) {
        if (mn[b] !== Infinity) continue;
        const j = pass ? b + 1 : b - 1;
        if (j >= 0 && j < nb && mn[j] !== Infinity) { mn[b] = mn[j]; mx[b] = mx[j]; }
      }
      for (let b = 0; b < nb; b++) if (mn[b] === Infinity) { mn[b] = -0.1; mx[b] = 0.1; }
      return this;
    },
    get(y) { const b = at(y); return [mn[b], mx[b]]; },
  };
}

function pullPhoto(M, front) {
  const R = M.rows.length;
  const rows = M.rows.map(big);
  const center = (rs) => rs.find((r) => r[0] <= 0.5 && r[1] >= 0.5) || rs.reduce((a, r) => (!a || Math.abs((r[0] + r[1]) / 2 - 0.5) < Math.abs((a[0] + a[1]) / 2 - 0.5) ? r : a), null);
  let hemRow = R - 1;
  while (hemRow > 0 && !rows[hemRow].some((r) => r[0] <= 0.5 && r[1] >= 0.5)) hemRow--;
  let armRow = hemRow;
  while (armRow > 0 && rows[armRow - 1].length >= 3) armRow--;
  const cRef = center(rows[Math.min(hemRow, armRow + 2)]) || [0.3, 0.7];
  const torso = (v) => {
    const r = Math.floor(v * R);
    const rs = rows[Math.min(R - 1, Math.max(0, r))];
    const c = r >= armRow && rs.length >= 3 ? center(rs) : cRef;
    return [(c[0] + c[1]) / 2, ((c[1] - c[0]) / 2) * (0.92 - 0.06 * Math.max(0, (v - 0.75) / 0.25))];
  };
  const vTop = M.top + (front ? 0.075 : 0.01), vHem = (hemRow + 1) / R;
  const sleeve = (side) => {
    const pick = (rs) => (side > 0 ? rs[rs.length - 1] : rs[0]);
    let r = R - 1;
    while (r > 0 && !(rows[r].length >= 2 && (side > 0 ? pick(rows[r])[0] > 0.55 : pick(rows[r])[1] < 0.45))) r--;
    const vCuff = (r + 1) / R;
    const cr = pick(rows[Math.max(0, r - 2)]);
    const vS = vTop + 0.17 * (vHem - vTop);
    const sr = rows[Math.floor(vS * R)];
    const outer = side > 0 ? Math.max(...sr.map((x) => x[1])) : Math.min(...sr.map((x) => x[0]));
    const [tc, tw] = torso(vHem - 0.02);
    const edge = tc + side * tw;
    return { S: [(outer + edge) / 2, vS], wS: Math.abs(outer - edge) / 2, C: [(cr[0] + cr[1]) / 2, vCuff], wC: (cr[1] - cr[0]) / 2 };
  };
  return { vTop, vHem, torso, L: { "1": sleeve(1), "-1": sleeve(-1) } };
}

function sleevePhoto(M) {
  const rows = M.rows.map(big);
  const R = rows.length;
  const vT = M.top + 0.1, vC = M.bottom;
  const cr = widest(rows[Math.min(R - 1, Math.floor((vC - 0.025) * R))]) || [0.3, 0.6];
  const sr = widest(rows[Math.floor(vT * R)]) || cr;
  const wC = (cr[1] - cr[0]) / 2;
  return { S: [(sr[0] + sr[1]) / 2, vT], wS: wC * 1.45, C: [(cr[0] + cr[1]) / 2, vC], wC };
}

const along = (Lp, M, t, l) => {
  const sx = Lp.S[0] * M.w, sy = Lp.S[1] * M.h, cx = Lp.C[0] * M.w, cy = Lp.C[1] * M.h;
  let px = cy - sy, py = -(cx - sx);
  const len = Math.hypot(px, py) || 1;
  px /= len; py /= len;
  const w = lerp(Lp.wS, Lp.wC, t) * M.w;
  return [(lerp(sx, cx, t) + px * l * w) / M.w, (lerp(sy, cy, t) + py * l * w) / M.h];
};

export function pullUVs(rig, geo, src, photos) {
  const { J, W } = rig;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const n = pos.count;
  const Sx = J.upperarm_l.x;
  const AX = armAxis(J);
  let yT = -Infinity, yH = Infinity;
  for (let i = 0; i < n; i++) { const y = pos.getY(i); if (Math.abs(pos.getX(i)) < 0.08) yT = Math.max(yT, y); yH = Math.min(yH, y); }
  const tw = bins(48, yH, yT), ry = bins(24, 0, 1), rz = bins(24, 0, 1);
  const tOf = (x, y, z) => Math.min(1, Math.max(0, armT(J, x, y, z)));
  const ax = (t, k) => lerp(J.upperarm_l[k], J.hand_l[k], t);
  const lat = (x, y, z, t) => (Math.abs(x) - ax(t, "x")) * AX.U.x + (y - ax(t, "y")) * AX.U.y;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = W.arm[src[i]];
    if (a < 0.3 && Math.abs(x) < Sx) tw.add(y, Math.abs(x));
    if (a > 0.5) { const t = tOf(x, y, z); ry.add(t, lat(x, y, z, t)); rz.add(t, z - ax(t, "z")); }
  }
  tw.done(); ry.done(); rz.done();
  const F = pullPhoto(photos.front, true), B = pullPhoto(photos.back, false), Sd = sleevePhoto(photos.side);
  const uvF = new Float32Array(n * 2), uvB = new Float32Array(n * 2), uvS = new Float32Array(n * 2), wts = new Float32Array(n * 3);
  // v2: fixed orthographic torso scale (row-wise widths wobble at the armpits and smear the chest logo)
  const tws = [];
  for (let k = 0.3; k <= 0.8; k += 0.05) tws.push(tw.get(lerp(yT, yH, k))[1]);
  const TW = tws.sort((p, q) => p - q)[Math.floor(tws.length / 2)];
  const map = (P, M, mirror, x, y, z, a) => {
    const sg = mirror ? -1 : 1;
    const v = lerp(P.vTop, P.vHem, (yT - y) / (yT - yH));
    const [c, hw] = rig.loose ? P.torso(lerp(P.vTop, P.vHem, 0.6)) : P.torso(v);
    const tu = c + sg * (x / Math.max(rig.loose ? TW : tw.get(y)[1], 0.05)) * hw;
    if (a <= 0) return [tu, v];
    const t = tOf(x, y, z);
    const [lo, hi] = ry.get(t);
    const l = (lat(x, y, z, t) - (lo + hi) / 2) / Math.max((hi - lo) / 2, 0.02);
    const side = Math.sign(x) * sg;
    const s = along(P.L[side > 0 ? "1" : "-1"], M, t, l);
    return [lerp(tu, s[0], a), lerp(v, s[1], a)];
  };
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = smooth(0.3, 0.8, W.arm[src[i]]) * smooth(Sx - 0.06, Sx + 0.02, Math.abs(x));
    const f = map(F, photos.front, false, x, y, z, a), b = map(B, photos.back, true, x, y, z, a);
    const t = tOf(x, y, z);
    const [zl, zh] = rz.get(t);
    const lz = ((z - ax(t, "z")) - (zl + zh) / 2) / Math.max((zh - zl) / 2, 0.02);
    const s = along(Sd, photos.side, t, x > 0 ? -lz : lz);
    uvF.set([f[0], 1 - f[1]], i * 2); uvB.set([b[0], 1 - b[1]], i * 2); uvS.set([s[0], 1 - s[1]], i * 2);
    const nz = nor.getZ(i), ny = Math.abs(nor.getX(i)) * Math.sign(x || 1) * Math.sign(nor.getX(i)) * AX.U.x + nor.getY(i) * AX.U.y;
    const ws = a * smooth(0.35, 0.85, ny);
    const wf = smooth(-0.3, 0.3, nz) * (1 - ws);
    wts.set([wf, (1 - ws) - wf, ws], i * 3);
  }
  return { uvF, uvB, uvS, wts };
}

function cargoPhoto(M) {
  const rows = M.rows.map(big);
  const R = rows.length;
  let r = Math.floor(M.top * R) + 4;
  while (r < R - 1 && !(rows[r].length >= 2 && rows[r][0][1] < 0.5 && rows[r][rows[r].length - 1][0] > 0.5)) r++;
  return { vTop: M.top, vBot: M.bottom, vCr: r / R, hw: M.h / M.w, row: (v) => rows[Math.min(R - 1, Math.max(0, Math.floor(v * R)))] };
}

export function cargoUVs(rig, geo, src, photos) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const n = pos.count;
  let yW = -Infinity, yA = Infinity, yC = Infinity;
  for (let i = 0; i < n; i++) { const y = pos.getY(i); yW = Math.max(yW, y); yA = Math.min(yA, y); }
  for (let i = 0; i < n; i++) { const y = pos.getY(i); if (Math.abs(pos.getX(i)) < 0.015 && y > yA + 0.3) yC = Math.min(yC, y); }
  if (!Number.isFinite(yC)) for (let i = 0; i < n; i++) { const y = pos.getY(i); if (Math.abs(pos.getX(i)) < 0.035 && y > yA + 0.3) yC = Math.min(yC, y); }
  if (!Number.isFinite(yC)) yC = rig.J.pelvis.y - 0.1;
  const top = bins(30, yC, yW), L = bins(60, yA, yC), Rl = bins(60, yA, yC), ZL = bins(60, yA, yW), ZR = bins(60, yA, yW);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y >= yC) top.add(y, x);
    else (x > 0 ? L : Rl).add(y, x);
    (x > 0 ? ZL : ZR).add(y, z);
  }
  [top, L, Rl, ZL, ZR].forEach((b) => b.done());
  const F = cargoPhoto(photos.front), B = cargoPhoto(photos.back), S = photos.side;
  // v2: keep the hem above the photo's ankle zips / floor shadow (they smear on a wide hem)
  if (rig.loose) [F, B].forEach((P) => { P.vBot -= 0.09; });
  const vOf = (P, y) => (y >= yC ? lerp(P.vCr, P.vTop, (y - yC) / (yW - yC)) : lerp(P.vBot, P.vCr, (y - yA) / (yC - yA)));
  const med = (a) => a.sort((p, q) => p - q)[1];
  // v2: one orthographic projection across both legs (stable, no per-leg run switching)
  const ortho = (P, mirror, x, y) => {
    const v = vOf(P, y);
    const rows = [v - 0.012, v, v + 0.012].map((t) => P.row(t)).filter((r) => r.length);
    const run = rows.length === 3 ? [med(rows.map((r) => r[0][0])), med(rows.map((r) => r[r.length - 1][1]))] : (widest(P.row(v)) || [0.1, 0.9]);
    // aspect-true horizontal scale (from the vertical photo scale) so the logo / pockets are not stretched on wide bodies
    const su = ((P.vBot - P.vTop) / (yW - yA)) * P.hw;
    const mid = (run[0] + run[1]) / 2;
    return [mid + (mirror ? -1 : 1) * x * su, v];
  };
  const map = (P, mirror, x, y) => {
    if (rig.loose) return ortho(P, mirror, x, y);
    const v = vOf(P, y);
    const rs = P.row(v);
    let run, ext;
    if (y >= yC || rs.length < 2) { run = widest(rs) || [0.1, 0.9]; ext = y >= yC ? top.get(y) : (x > 0 ? L : Rl).get(y); if (y < yC) run = x > 0 !== mirror ? [0.5, run[1]] : [run[0], 0.5]; }
    else { run = x > 0 !== mirror ? rs[rs.length - 1] : rs[0]; ext = (x > 0 ? L : Rl).get(y); }
    const k = (x - ext[0]) / Math.max(ext[1] - ext[0], 0.01);
    return [mirror ? run[1] - k * (run[1] - run[0]) : run[0] + k * (run[1] - run[0]), v];
  };
  const uvF = new Float32Array(n * 2), uvB = new Float32Array(n * 2), uvS = new Float32Array(n * 2), wts = new Float32Array(n * 3);
  const sBig = S.rows.map(big);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const f = map(F, false, x, y), b = map(B, true, x, y);
    const vs = lerp(S.top, S.bottom - (rig.loose ? 0.09 : 0), (yW - y) / (yW - yA));
    const run = widest(sBig[Math.min(sBig.length - 1, Math.floor(vs * sBig.length))]) || [0.2, 0.8];
    const [zl, zh] = (x > 0 ? ZL : ZR).get(y);
    const kz = (z - zl) / Math.max(zh - zl, 0.01);
    const us = x > 0 ? run[1] - kz * (run[1] - run[0]) : run[0] + kz * (run[1] - run[0]);
    uvF.set([f[0], 1 - f[1]], i * 2); uvB.set([b[0], 1 - b[1]], i * 2); uvS.set([us, 1 - vs], i * 2);
    const nx = nor.getX(i) * Math.sign(x || 1), nz = nor.getZ(i);
    const ws = rig.loose ? smooth(0.72, 0.93, nx) : smooth(0.45, 0.75, nx);
    const wf = smooth(-0.2, 0.2, nz) * (1 - ws);
    wts.set([wf, (1 - ws) - wf, ws], i * 3);
  }
  return { uvF, uvB, uvS, wts };
}

export const applyUVs = (geo, uv) => {
  geo.setAttribute("uvF", new THREE.BufferAttribute(uv.uvF, 2));
  geo.setAttribute("uvB", new THREE.BufferAttribute(uv.uvB, 2));
  geo.setAttribute("uvS", new THREE.BufferAttribute(uv.uvS, 2));
  geo.setAttribute("wts", new THREE.BufferAttribute(uv.wts, 3));
};
