// The humerus that is left after the cut, as a map of distances to its surface: how far a point of the implant lies outside the bone (+) or
// inside it (-), in mm, and where the middle of the bone is at each depth below the cut.
import { dot, madd, add, mul } from './vec.js';
import { HUM } from './segment.js';
import { nearest } from './grid.js';
import { edtSquared } from '../core/morph.js';

const VOX = 1.4, IS = new Uint8Array(256), NOT = new Uint8Array(256); IS[1] = 1; NOT[0] = 1;
/** Signed distances on a grid of `dims` voxels from `o`; keep(p): does bone at p count. */
function distances(cx, o, dims, keep) {
  const [nx, ny, nz] = dims, N = nx * ny * nz, m = new Uint8Array(N), g = cx.seg.grid, L = cx.seg.labels, p = [0, 0, 0];
  for (let z = 0, q = 0; z < nz; z++) { p[2] = o[2] + z * VOX; for (let y = 0; y < ny; y++) { p[1] = o[1] + y * VOX; for (let x = 0; x < nx; x++, q++) { p[0] = o[0] + x * VOX; if (keep(p) && nearest(g, L, p) === HUM) m[q] = 1; } } }
  const D = new Float32Array(N), E = new Float32Array(N); edtSquared(m, IS, dims, D, 80); edtSquared(m, NOT, dims, E, 6);
  for (let q = 0; q < N; q++) D[q] = m[q] ? -(Math.sqrt(E[q]) - 0.5) * VOX : (Math.sqrt(D[q]) - 0.5) * VOX;
  const ox = o[0], oy = o[1], oz = o[2]; return (X, Y, Z) => {
    const a = (X - ox) / VOX, b = (Y - oy) / VOX, c = (Z - oz) / VOX; if (!(a >= 0 && b >= 0 && c >= 0 && a < nx - 1 && b < ny - 1 && c < nz - 1)) return null;
    const i = a | 0, j = b | 0, k = c | 0, s = a - i, t = b - j, u = c - k, q = i + nx * (j + ny * k), P2 = nx * ny;
    return ((D[q] * (1 - s) + D[q + 1] * s) * (1 - t) + (D[q + nx] * (1 - s) + D[q + nx + 1] * s) * t) * (1 - u) + ((D[q + P2] * (1 - s) + D[q + P2 + 1] * s) * (1 - t) + (D[q + P2 + nx] * (1 - s) + D[q + P2 + nx + 1] * s) * t) * u;
  };
}
/** The whole shaft, once per scan. */
function shaftField(cx) {
  if (cx.shaftField) return cx.shaftField; const h = cx.an.humerus, g = cx.seg.grid, top = add(h.neck.c, mul(h.axis, 10)), low = Math.max(g.origin[2] - 2, top[2] - 215), a = [0, 1].map((i) => madd(h.axisPoint, h.axis, (low - h.axisPoint[2]) / h.axis[2])[i]), b = [0, 1].map((i) => madd(h.axisPoint, h.axis, (top[2] - h.axisPoint[2]) / h.axis[2])[i]);
  const o = [Math.min(a[0], b[0]) - 34, Math.min(a[1], b[1]) - 34, low], e = [Math.max(a[0], b[0]) + 34, Math.max(a[1], b[1]) + 34, top[2]]; return (cx.shaftField = distances(cx, o, o.map((v, i) => Math.ceil((e[i] - v) / VOX) + 1), () => true));
}
/** Middle of a cut surface for a cup or tray, along e (+ = towards the calcar) and w. `inside(i, j)`: is there bone at i, j mm. A lower cut runs into the
 *  greater tuberosity and its surface grows outwards, but a cup belongs in the round part beside the calcar: a circle as wide as the bone from front to back
 *  that touches the medial edge. At most SHIFT mm from the middle of the whole surface, because a spur below the head also moves that edge. */
const SHIFT = 3;
export function cutCentre(inside, half = 36, step = 1.5) {
  const rows = []; let n = 0, x = 0; for (let i = -half; i <= half; i += step) { let lo = null, hi = null, m = 0; for (let j = -half; j <= half; j += step) if (inside(i, j)) { m++; lo ??= j; hi = j; } if (m * step >= 4) { rows.push([i, lo, hi + step]); } n += m; x += m * i; }
  if (n * step * step < 135 || rows.length < 4) return null; const edge = rows[rows.length - 1][0] + step / 2, part = rows.filter((r) => r[0] > edge - 32), wide = Math.max(...part.map((r) => r[2] - r[1])), own = part.filter((r) => r[0] > edge - wide);
  let a = 0, y = 0; for (const r of own) { const s = r[2] - r[1]; a += s; y += (s * (r[1] + r[2] - step)) / 2; } return [x / n + Math.max(0, Math.min(SHIFT, edge - wide / 2 - x / n)), y / a];
}
/** Bone is measured with a margin around it, so that what lies this close to the border (mm) was cut off by the scan. */
const EDGE = 3;
const HALF = 45, TOP = 34;
/** h: placeHumerus(). The upper part is mapped once for a cut (its height, angle and version); a small tilt of the stem does not call for a new one. */
export function boneLeft(cx, h) {
  const { k0: k, cut0: c, e0: e, w0: w } = h, key = [...k.map((v) => v.toFixed(3)), dot(c, k).toFixed(2)].join('|'); cx.boneLeft ||= new Map(); if (cx.boneLeft.has(key)) return cx.boneLeft.get(key);
  const near = distances(cx, madd(c, k, -TOP / 2).map((v) => v - HALF), [0, 1, 2].map(() => Math.ceil((2 * HALF) / VOX) + 1), (p) => (p[0] - c[0]) * k[0] + (p[1] - c[1]) * k[1] + (p[2] - c[2]) * k[2] < 0), far = shaftField(cx), mids = new Map(), G = cx.seg.grid, lo = G.origin.map((v) => v + EDGE), hi = G.origin.map((v, i) => v + (G.dims[i] - 1) * G.voxel - EDGE), { axis: [ax, ay, az], axisPoint: [qx, qy, qz], canal: L } = cx.an.humerus, end = L.length ? L[L.length - 1].h - 3 : -1e9; // below the last whole section of the shaft nothing is known
  const [cx0, cy0, cz0] = c, [kx, ky, kz] = k, B = {
    /** Distance outside (+) or inside (-) the bone, exact within 2 mm of its surface; null where the scan ends or nothing is known. */
    at: (x, y, z) => { if (z < lo[2] || x < lo[0] || y < lo[1] || x > hi[0] || y > hi[1]) return null; const d = -((x - cx0) * kx + (y - cy0) * ky + (z - cz0) * kz); if (d >= TOP) return (x - qx) * ax + (y - qy) * ay + (z - qz) * az < end ? null : far(x, y, z); const s = d < 0.8 ? d - 0.8 : 0; return near(x + kx * s, y + ky * s, z + kz * s); },
    /** Middle of the bone for a cup, `t` mm below the cut, from the middle of the anatomic neck along e and w. */
    mid: (t) => { t = Math.round(t); if (!mids.has(t)) { const o = madd(c, k, -t); mids.set(t, cutCentre((i, j) => { const v = near(o[0] + e[0] * i + w[0] * j, o[1] + e[1] * i + w[1] * j, o[2] + e[2] * i + w[2] * j); return v != null && v < 0; })); } return mids.get(t); },
  };
  if (cx.boneLeft.size > 24) cx.boneLeft.delete(cx.boneLeft.keys().next().value); cx.boneLeft.set(key, B); return B;
}
