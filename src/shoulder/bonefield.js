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
const HALF = 45, TOP = 34;
/** h: placeHumerus(). The upper part is mapped once for a cut (its height, angle and version); a small tilt of the stem does not call for a new one. */
export function boneLeft(cx, h) {
  const { k0: k, cut0: c, e0: e, w0: w } = h, key = [...k.map((v) => v.toFixed(3)), dot(c, k).toFixed(2)].join('|'); cx.boneLeft ||= new Map(); if (cx.boneLeft.has(key)) return cx.boneLeft.get(key);
  const near = distances(cx, madd(c, k, -TOP / 2).map((v) => v - HALF), [0, 1, 2].map(() => Math.ceil((2 * HALF) / VOX) + 1), (p) => (p[0] - c[0]) * k[0] + (p[1] - c[1]) * k[1] + (p[2] - c[2]) * k[2] < 0), far = shaftField(cx), mids = new Map(), low = cx.seg.grid.origin[2] + 3, { axis: [ax, ay, az], axisPoint: [qx, qy, qz], canal: L } = cx.an.humerus, end = L.length ? L[L.length - 1].h - 3 : -1e9; // below the last whole section of the shaft nothing is known
  const [cx0, cy0, cz0] = c, [kx, ky, kz] = k, B = {
    /** Distance outside (+) or inside (-) the bone, exact within 2 mm of its surface; null where the scan ends or nothing is known. */
    at: (x, y, z) => { if (z < low) return null; const d = -((x - cx0) * kx + (y - cy0) * ky + (z - cz0) * kz); if (d >= TOP) return (x - qx) * ax + (y - qy) * ay + (z - qz) * az < end ? null : far(x, y, z); const s = d < 0.8 ? d - 0.8 : 0; return near(x + kx * s, y + ky * s, z + kz * s); },
    /** Middle of the bone `t` mm below the cut, from the middle of the anatomic neck along e and w. */
    mid: (t) => { t = Math.round(t); if (!mids.has(t)) { let n = 0, x = 0, y = 0; const o = madd(c, k, -t); for (let i = -36; i <= 36; i += 1.5) for (let j = -36; j <= 36; j += 1.5) { const v = near(o[0] + e[0] * i + w[0] * j, o[1] + e[1] * i + w[1] * j, o[2] + e[2] * i + w[2] * j); if (v != null && v < 0) { n++; x += i; y += j; } } mids.set(t, n > 60 ? [x / n, y / n] : null); } return mids.get(t); },
  };
  if (cx.boneLeft.size > 24) cx.boneLeft.delete(cx.boneLeft.keys().next().value); cx.boneLeft.set(key, B); return B;
}
