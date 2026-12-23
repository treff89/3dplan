// Statistical shape models of the scapula and proximal humerus (105 scapulae and 113 humeri of the TotalSegmentator v2 dataset,
// CC BY 4.0, registered for this project). Fitting one to a patient gives anatomical landmarks even when part of the bone is outside
// the scan, and, with the worn joint surface left out of the fit, an estimate of its shape before the disease.
import { SSM } from './ssm-data.js';
import { mmul, mvec, transpose } from './vec.js';

const bytes = (s) => (typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(s, 'base64')) : Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
const cache = {};
/** { n, k, mean: Float32Array(3n), modes: Float32Array(k * 3n), sd, faces, sets, lm, nrm } */
export function model(name) {
  if (cache[name]) return cache[name];
  const m = SSM[name], q = new Int16Array(bytes(m.mean).buffer), mean = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) mean[i] = q[i] * 0.01;
  const e = new Int8Array(bytes(m.modes).buffer), modes = new Float32Array(e.length), n3 = q.length;
  for (let k = 0; k < m.k; k++) for (let i = 0; i < n3; i++) modes[k * n3 + i] = e[k * n3 + i] * m.scale[k];
  const faces = new Uint16Array(bytes(m.faces).buffer);
  return (cache[name] = { name, n: n3 / 3, k: m.k, mean, modes, sd: m.sd, faces, sets: m.sets, lm: m.lm, vec: m.vec || {}, cases: m.cases });
}

/** Points on a hash grid for nearest-neighbour queries. pts: Float32Array(3n). */
export class Near {
  constructor(pts, cell = 5) {
    this.p = pts; this.c = cell; this.m = new Map();
    for (let i = 0; i < pts.length; i += 3) { const k = this.key(Math.floor(pts[i] / cell), Math.floor(pts[i + 1] / cell), Math.floor(pts[i + 2] / cell)); const a = this.m.get(k); if (a) a.push(i); else this.m.set(k, [i]); }
  }
  key(a, b, c) { return (a + 512) * 1048576 + (b + 512) * 1024 + (c + 512); }
  /** nearest point index (into p, multiple of 3) within max mm, optionally with normal agreement; { i, d } or null */
  find(x, y, z, max = 20, nrm = null, nx = 0, ny = 0, nz = 0, cos = 0.3) {
    const { p, c } = this, a = Math.floor(x / c), b = Math.floor(y / c), e = Math.floor(z / c); let bi = -1, bd = max * max;
    for (let r = 0; r <= Math.ceil(max / c); r++) {
      if (bi >= 0 && (r - 1) * c > Math.sqrt(bd)) break;
      for (let i = a - r; i <= a + r; i++) for (let j = b - r; j <= b + r; j++) for (let k = e - r; k <= e + r; k++) {
        if (Math.max(Math.abs(i - a), Math.abs(j - b), Math.abs(k - e)) !== r) continue;
        const L = this.m.get(this.key(i, j, k));
        if (L) for (const q of L) { const d = (p[q] - x) ** 2 + (p[q + 1] - y) ** 2 + (p[q + 2] - z) ** 2; if (d < bd && (!nrm || nrm[q] * nx + nrm[q + 1] * ny + nrm[q + 2] * nz > cos)) { bd = d; bi = q; } }
      }
    }
    return bi < 0 ? null : { i: bi, d: Math.sqrt(bd) };
  }
}

/** Weighted rigid (optionally scaled) alignment of A onto B (arrays of [x,y,z]), by Horn's quaternion method. */
export function rigid(A, B, W = null, scaled = false) {
  let w = 0; const a = [0, 0, 0], b = [0, 0, 0];
  A.forEach((p, i) => { const u = W ? W[i] : 1; w += u; for (let k = 0; k < 3; k++) { a[k] += u * p[k]; b[k] += u * B[i][k]; } });
  for (let k = 0; k < 3; k++) { a[k] /= w; b[k] /= w; }
  const H = new Float64Array(9); let va = 0;
  A.forEach((p, i) => { const u = W ? W[i] : 1; for (let r = 0; r < 3; r++) { va += u * (p[r] - a[r]) ** 2; for (let c = 0; c < 3; c++) H[3 * r + c] += u * (p[r] - a[r]) * (B[i][c] - b[c]); } });
  const [xx, xy, xz, yx, yy, yz, zx, zy, zz] = H;
  const Q = [[xx + yy + zz, yz - zy, zx - xz, xy - yx], [yz - zy, xx - yy - zz, xy + yx, zx + xz], [zx - xz, xy + yx, -xx + yy - zz, yz + zy], [xy - yx, zx + xz, yz + zy, -xx - yy + zz]];
  const s = Math.max(...Q.map((r) => r.reduce((t, x) => t + Math.abs(x), 0))) || 1;
  let q = [1, 0.01, 0.02, 0.03];
  // shifted power iteration; squared matrix for speed
  let M = Q.map((r, i) => r.map((x, j) => x / s + (i === j ? 1 : 0)));
  for (let t = 0; t < 14; t++) { const N = M.map((r) => r.map((_, j) => r.reduce((z, x, k) => z + x * M[k][j], 0))); const m = Math.max(...N.flat().map(Math.abs)); M = N.map((r) => r.map((x) => x / m)); }
  q = M.map((r) => r.reduce((t, x, j) => t + x * q[j], 0)); const l = Math.hypot(...q); q = q.map((x) => x / l);
  const [e, f, g, h] = q;
  const R = [e * e + f * f - g * g - h * h, 2 * (f * g - e * h), 2 * (f * h + e * g), 2 * (f * g + e * h), e * e - f * f + g * g - h * h, 2 * (g * h - e * f), 2 * (f * h - e * g), 2 * (g * h + e * f), e * e - f * f - g * g + h * h];
  let sc = 1;
  if (scaled) { let t = 0; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) t += R[3 * c + r] * H[3 * r + c]; sc = t / va; }
  const m = mvec(R, a); return { R, s: sc, t: [b[0] - sc * m[0], b[1] - sc * m[1], b[2] - sc * m[2]] };
}

/** Symmetric positive-definite solve (Cholesky). A: k*k Float64Array, destroyed. */
function chol(A, b, k) {
  for (let i = 0; i < k; i++) {
    for (let j = 0; j <= i; j++) { let s = A[i * k + j]; for (let q = 0; q < j; q++) s -= A[i * k + q] * A[j * k + q]; A[i * k + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / A[j * k + j]; }
    let s = b[i]; for (let q = 0; q < i; q++) s -= A[i * k + q] * b[q]; b[i] = s / A[i * k + i];
  }
  for (let i = k - 1; i >= 0; i--) { let s = b[i]; for (let q = i + 1; q < k; q++) s -= A[q * k + i] * b[q]; b[i] = s / A[i * k + i]; }
  return b;
}

const shape = (m, b) => { const v = m.mean.slice(), n = v.length; for (let k = 0; k < b.length; k++) { const c = b[k], o = k * n; if (c) for (let i = 0; i < n; i++) v[i] += c * m.modes[o + i]; } return v; };
function vnormals(v, f) {
  const n = new Float32Array(v.length);
  for (let t = 0; t < f.length; t += 3) {
    const a = 3 * f[t], b = 3 * f[t + 1], c = 3 * f[t + 2], ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], vx = v[c] - v[a], vy = v[c + 1] - v[a + 1], vz = v[c + 2] - v[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; }
  }
  for (let q = 0; q < n.length; q += 3) { const l = 1 / (Math.hypot(n[q], n[q + 1], n[q + 2]) || 1); n[q] *= l; n[q + 1] *= l; n[q + 2] *= l; }
  return n;
}

/**
 * Fit a model to a bone surface { positions, normals } from several starting poses [{ R, t }] (x -> R x + t).
 * skip: Set of model vertices that must not steer the fit (e.g. the worn glenoid). box: scan limits; model points
 * outside it are ignored. Returns { R, t, b, verts, rms, cover, share } with verts in patient space.
 */
export function fitSSM(m, surf, starts, { skip = null, box = null, modes = m.k, start = null, reg = 1, focus = null, tries = 1, its = 0 } = {}) {
  const near = surf.near || (surf.near = new Near(surf.positions)), P = surf.positions, Q = surf.normals, n = m.n;
  const inBox = (x, y, z) => !box || (x > box.min[0] + 1.5 && y > box.min[1] + 1.5 && z > box.min[2] + 1.5 && x < box.max[0] - 1.5 && y < box.max[1] - 1.5 && z < box.max[2] - 1.5);
  const match = (V, N, R, t, step, max, cos) => {
    const A = [], B = [], I = [], D = []; let out = 0, tot = 0;
    for (let i = 0; i < n; i += step) {
      if (skip && skip.has(i)) continue;
      const q = 3 * i, x = R[0] * V[q] + R[1] * V[q + 1] + R[2] * V[q + 2] + t[0], y = R[3] * V[q] + R[4] * V[q + 1] + R[5] * V[q + 2] + t[1], z = R[6] * V[q] + R[7] * V[q + 1] + R[8] * V[q + 2] + t[2];
      if (!inBox(x, y, z)) { out++; continue; }
      tot++;
      const nx = R[0] * N[q] + R[1] * N[q + 1] + R[2] * N[q + 2], ny = R[3] * N[q] + R[4] * N[q + 1] + R[5] * N[q + 2], nz = R[6] * N[q] + R[7] * N[q + 1] + R[8] * N[q + 2];
      const h = near.find(x, y, z, max, Q, nx, ny, nz, cos);
      if (h) { A.push([V[q], V[q + 1], V[q + 2]]); B.push([P[h.i], P[h.i + 1], P[h.i + 2]]); I.push(i); D.push(h.d); }
    }
    return { A, B, I, D, tot, out };
  };
  const trim = (M, share) => { const s = [...M.D].sort((a, b) => a - b), lim = s[Math.floor(share * (s.length - 1))] || 0, k = M.D.map((d) => d <= lim); for (const key of ['A', 'B', 'I', 'D']) M[key] = M[key].filter((_, i) => k[i]); return M; };
  let best = null; const N0 = vnormals(m.mean, m.faces), cand = [];
  if (start) best = { R: start.R, t: start.t };
  else {
    const step = Math.max(1, Math.round(n / 420));
    for (const s of starts) {
      let { R, t } = s, e = 1e9;
      for (let it = 0; it < 22; it++) {
        const M = match(m.mean, N0, R, t, step, it < 8 ? 40 : 20, 0.2); if (M.A.length < 40) { e = 1e9; break; }
        e = (M.D.reduce((a, d) => a + Math.min(d, 12), 0) + 14 * (M.tot - M.A.length)) / Math.max(1, M.tot) + 2 * (M.out / (M.out + M.tot));
        const r = rigid(trim(M, 0.9).A, M.B); R = r.R; t = r.t;
      }
      cand.push({ e, R, t });
    }
    cand.sort((p, q) => p.e - q.e);
    // several rotations can look alike to the average shape: let the best few adapt their shape before choosing
    const pick = []; for (const c of cand) { if (c.e >= 1e9 || pick.length >= tries) break; if (!pick.some((p) => p.R.reduce((a, v, i) => a + v * c.R[i], 0) > 2.9)) pick.push(c); }
    if (pick.length > 1) for (const c of pick) {
      const f = fitSSM(m, surf, null, { skip, box, modes: Math.min(modes, 14), start: c, reg, its: 16 }), F = match(f.shape, vnormals(f.shape, m.faces), f.R, f.t, 1, 8, 0.6); let q = 0, w = 0; const got = new Map(F.I.map((i, k) => [i, F.D[k]]));
      for (let i = 0; i < n; i++) { if ((focus && !focus(i)) || (skip && skip.has(i))) continue; const x = f.verts[3 * i], y = f.verts[3 * i + 1], z = f.verts[3 * i + 2]; if (!inBox(x, y, z)) continue; w++; q += got.has(i) ? Math.min(got.get(i), 4) ** 2 : 16; }
      let sh = 0; for (let k = 0; k < f.b.length; k++) sh += (f.b[k] / m.sd[k]) ** 2; // unlikely shapes cost a little
      c.e2 = q / Math.max(1, w) + 0.02 * sh;
    }
    best = pick.reduce((p, c) => ((c.e2 ?? c.e) < (p.e2 ?? p.e) ? c : p), pick[0] || cand[0]); best.runner = pick.filter((c) => c !== best).reduce((p, c) => Math.min(p, c.e2 ?? 1e9), 1e9);
  }
  let { R, t } = best, b = new Float64Array(modes), V = m.mean, N = N0, last = null;
  if (start && start.b) { b = Float64Array.from({ length: modes }, (_, k) => start.b[k] || 0); V = shape(m, b); N = vnormals(V, m.faces); }
  const n3 = 3 * n, IT = its || (start ? 14 : 34);
  for (let it = 0; it < IT; it++) {
    const M = trim(match(V, N, R, t, 1, it < 10 ? 20 : 10, 0.4), it < 10 ? 0.93 : 0.97); last = M;
    if (M.A.length < 60) break;
    const r = rigid(M.A, M.B); R = r.R; t = r.t;
    // coefficients: residuals rotated back to model space, ridge weighted by each mode's variance
    const K = Math.min(modes, it < 6 ? 5 : it < 14 ? 12 : modes), A = new Float64Array(K * K), g = new Float64Array(K), Rt = transpose(R), sig2 = Math.max(0.5, 6 - 0.4 * it) ** 2 * reg;
    const row = new Float64Array(K);
    M.I.forEach((i, c) => {
      const u = mvec(Rt, [M.B[c][0] - t[0], M.B[c][1] - t[1], M.B[c][2] - t[2]]);
      for (let a = 0; a < 3; a++) {
        const q = 3 * i + a, y = u[a] - m.mean[q];
        for (let k = 0; k < K; k++) row[k] = m.modes[k * n3 + q];
        for (let k = 0; k < K; k++) { const x = row[k]; g[k] += x * y; for (let l = 0; l <= k; l++) A[k * K + l] += x * row[l]; }
      }
    });
    // neighbouring points are not independent: the prior counts as if every ~8th point were
    for (let k = 0; k < K; k++) A[k * K + k] += (8 * sig2) / (m.sd[k] * m.sd[k]);
    const c = chol(A, g, K); b = new Float64Array(modes); for (let k = 0; k < K; k++) b[k] = Math.max(-3 * m.sd[k], Math.min(3 * m.sd[k], c[k]));
    V = shape(m, b); N = vnormals(V, m.faces);
  }
  const verts = new Float32Array(n3);
  for (let q = 0; q < n3; q += 3) for (let a = 0; a < 3; a++) verts[q + a] = R[3 * a] * V[q] + R[3 * a + 1] * V[q + 1] + R[3 * a + 2] * V[q + 2] + t[a];
  const rms = last && last.D.length ? Math.sqrt(last.D.reduce((s, d) => s + d * d, 0) / last.D.length) : NaN;
  return { R, t, b, verts, rms, share: last ? last.A.length / Math.max(1, last.tot) : 0, inside: last ? last.tot / Math.max(1, last.tot + last.out) : 0, model: m, shape: V, margin: best.runner != null && best.e2 != null ? best.runner - best.e2 : null };
}
export const vertexOf = (fit, i) => [fit.verts[3 * i], fit.verts[3 * i + 1], fit.verts[3 * i + 2]];
/** Starting poses: rotations about the model's anchor point, placed at `at`. */
export function startsAt(anchor, at, Rs) { return Rs.map((R) => { const m = mvec(R, anchor); return { R, t: [at[0] - m[0], at[1] - m[1], at[2] - m[2]] }; }); }
export { mmul };
