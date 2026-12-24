// Where the humeral component comes out of the bone below the cut: the part of its surface to colour, and the points to mark.
import { dot, sub, unit, madd } from './vec.js';
import { boneLeft } from './bonefield.js';

/** From this distance outside the bone (mm) it is marked, coloured and warned about. Smaller values are within the resolution of a scan. */
export const OUTSIDE = 1;
const FINE = 1.8; // mm, edge length of the triangles at the border of the coloured part

/** ev: evaluate(); meshes: the humeral component. { marks: [{ mm, side, where, p, out }], mesh } or null when it stays inside. */
export function protrusion(cx, ev, meshes) {
  const b = ev.breach, h = ev.h; if (!b || b.mm < OUTSIDE) return null; const B = boneLeft(cx, h), c = dot(h.cutPoint, h.k), k = h.k;
  const marks = [['top', b.top], ['shaft', b.shaft]].filter(([, w]) => w.mm >= OUTSIDE).map(([where, w]) => { const on = madd(h.o, h.axis, dot(sub(w.p, h.o), h.axis)); return { where, mm: Math.round(w.mm * 10) / 10, side: w.side, p: w.p, out: unit(sub(w.p, on)) }; });
  const far = (p) => (c - dot(p, k) < 0.3 ? -9 : B.at(p[0], p[1], p[2]) ?? -9), pos = [], idx = [], put = (p) => pos.push(p[0], p[1], p[2]) / 3 - 1, mid = (a, q) => [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2, (a[2] + q[2]) / 2], long = (a, q) => Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]);
  const tri = (a, q, r, da, dq, dr, n) => {
    const l = [long(a, q), long(q, r), long(r, a)], m = Math.max(...l), top = Math.max(da, dq, dr), low = Math.min(da, dq, dr); if (top < 0.6 - m || pos.length > 240000) return; // out of reach of the surface
    if (low >= 0.6) { const i = put(a), j = put(q), t = put(r); idx.push(i, j, t); return; }
    if (m <= FINE || n > 9) { if ((da + dq + dr) / 3 >= 0.6) { const i = put(a), j = put(q), t = put(r); idx.push(i, j, t); } return; }
    if (m === l[0]) { const x = mid(a, q), d = far(x); tri(a, x, r, da, d, dr, n + 1); tri(x, q, r, d, dq, dr, n + 1); } else if (m === l[1]) { const x = mid(q, r), d = far(x); tri(a, q, x, da, dq, d, n + 1); tri(a, x, r, da, d, dr, n + 1); } else { const x = mid(r, a), d = far(x); tri(a, q, x, da, dq, d, n + 1); tri(x, q, r, d, dq, dr, n + 1); }
  };
  for (const m of meshes) { const P = m.positions, F = m.indices, D = new Float32Array(P.length / 3); for (let i = 0; i < D.length; i++) D[i] = far([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); const at = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]; for (let t = 0; t < F.length; t += 3) tri(at(F[t]), at(F[t + 1]), at(F[t + 2]), D[F[t]], D[F[t + 1]], D[F[t + 2]], 0); }
  return { marks, mesh: idx.length ? { part: 'outside', side: 'humerus', positions: Float32Array.from(pos), indices: Uint32Array.from(idx) } : null };
}
