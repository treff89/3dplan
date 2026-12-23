// Digitally reconstructed radiographs: a true AP (Grashey) view of the scapula, an axillary-like view and an outlet view.
// The humerus can be drawn in its planned position; the implants are projected on top by the caller (project()).
import { add, sub, mul, dot, cross, unit, madd, transpose, mvec } from './vec.js';
import { HUM } from './segment.js';

/** View axes: u to the right of the image, v up, w away from the viewer. In right-shoulder space. */
export function viewAxes(an, name) {
  const { L, A, U } = an.frame;
  if (name === 'axial') return { u: mul(L, -1), v: A, w: U, label: 'Axillary view' };
  if (name === 'outlet') return { u: A, v: U, w: mul(L, 1), label: 'Outlet (Y) view' };
  return { u: mul(L, -1), v: U, w: mul(A, -1), label: 'True AP (Grashey) view' }; // seen from the front: a right shoulder has lateral on the left
}
/** Project a point: millimetres right / up of the centre. */
export const project = (V, c, p) => { const d = sub(p, c); return [dot(d, V.u), dot(d, V.v)]; };

/** move: { M, from, to } takes the humerus from its scanned to its planned position; cut: humeral bone removed (p => bool, scan position). */
export function drr(cx, name, { mm = 0.7, half = [95, 95], depth = 80, move = null, removed = null } = {}) {
  const { seg, an } = cx, { grid, hu, labels } = seg, [nx, ny, nz] = grid.dims, V = viewAxes(an, name), c = madd(an.glenoid.faceCentre, an.frame.L, 8);
  const W = Math.round((2 * half[0]) / mm), H = Math.round((2 * half[1]) / mm), acc = new Float32Array(W * H), st = 1.2, inv = 1 / grid.voxel, g0 = grid.origin;
  const at = (x, y, z) => { const i = Math.round((x - g0[0]) * inv), j = Math.round((y - g0[1]) * inv), k = Math.round((z - g0[2]) * inv); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : i + nx * (j + ny * k); };
  const Mt = move ? transpose(move.M) : null, near = move ? 75 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = -half[0] + (x + 0.5) * mm, b = half[1] - (y + 0.5) * mm, o = add(c, add(mul(V.u, a), mul(V.v, b))); let s = 0;
    for (let w = -depth; w < depth; w += st) {
      const px = o[0] + V.w[0] * w, py = o[1] + V.w[1] * w, pz = o[2] + V.w[2] * w, q = at(px, py, pz); let mu = 0;
      if (q >= 0 && !(move && labels[q] === HUM)) mu = Math.max(0, hu[q] + 1000) / 1000;
      if (move) { // the humerus where it was scanned
        const dx = px - move.to[0], dy = py - move.to[1], dz = pz - move.to[2];
        if (dx * dx + dy * dy + dz * dz < (near + 80) ** 2) { const p = [Mt[0] * dx + Mt[1] * dy + Mt[2] * dz + move.from[0], Mt[3] * dx + Mt[4] * dy + Mt[5] * dz + move.from[1], Mt[6] * dx + Mt[7] * dy + Mt[8] * dz + move.from[2]], q2 = at(p[0], p[1], p[2]); if (q2 >= 0 && labels[q2] === HUM && !(removed && removed(p))) mu = Math.max(mu, (hu[q2] + 1000) / 1000); }
      }
      s += mu > 1.12 ? (mu - 1) * 3.2 + 1 : mu * 0.9; // bone stands out more than in a real exposure
    }
    acc[y * W + x] = s;
  }
  const v = Float32Array.from(acc).sort(), lo = v[Math.floor(v.length * 0.06)], hi = v[Math.floor(v.length * 0.996)], gray = new Uint8ClampedArray(W * H);
  for (let i = 0; i < acc.length; i++) gray[i] = 255 * Math.min(1, Math.max(0, (acc[i] - lo) / (hi - lo))) ** 1.15;
  return { w: W, h: H, mm, half, gray, centre: c, axes: V, name, label: V.label };
}
export { cross, unit, mvec };
