// Native version of the humerus. Planned retroversion is judged against the forearm, but a shoulder CT rarely reaches the elbow.
// 1. Elbow in the scan: the epicondylar axis is measured from the outline of the distal humerus.
// 2. Otherwise it is predicted from the shape of the proximal humerus and the cross-sections of the scanned shaft. The idea and
//    the accuracy to expect follow Oswald et al. 2026 (doi 10.1016/j.jseint.2026.101775) and Bruyer-Montéléone et al. 2026
//    (doi 10.1002/jor.70209); the model itself is a ridge regression trained for this project on 236 whole humeri with
//    hand-placed epicondyles (Henninger Lab, University of Utah, doi 10.5281/zenodo.18705106, CC BY 4.0).
// The same model gives the direction of the humeral head for bones whose own joint surface is too worn or too smooth to measure.
import { VERSION } from './version-data.js';
import { add, sub, mul, dot, cross, unit, madd, perpTo, RAD, DEG } from './vec.js';
import { nearest, resample, toWorld } from './grid.js';

const HUM = 2, bytes = (s) => (typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(s, 'base64')) : Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
const vec = (q) => { if (!q.v) { const a = new Int16Array(bytes(q.d).buffer); q.v = Float64Array.from(a, (x) => x * q.s); } return q.v; };
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/** The fitted humerus turned about its shaft onto the average bone: axes X, Y around the shaft `a`, and the scaled vertices. */
export function shapeFrame(verts, headC, headR, axis, axisPoint) {
  const M = vec(VERSION.M), a = axis, x0 = unit(perpTo(Math.abs(a[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], a)), y0 = cross(a, x0), C = madd(axisPoint, a, dot(sub(headC, axisPoint), a)), n = VERSION.nv, V = new Float64Array(3 * n); let s = 0, c = 0;
  for (let i = 0; i < n; i++) { const d = [verts[3 * i] - C[0], verts[3 * i + 1] - C[1], verts[3 * i + 2] - C[2]], x = dot(d, x0) / headR, y = dot(d, y0) / headR; V[3 * i] = x; V[3 * i + 1] = y; V[3 * i + 2] = dot(d, a) / headR; s += x * M[3 * i + 1] - y * M[3 * i]; c += x * M[3 * i] + y * M[3 * i + 1]; }
  const psi = Math.atan2(s, c), cs = Math.cos(psi), sn = Math.sin(psi);
  for (let i = 0; i < n; i++) { const x = V[3 * i], y = V[3 * i + 1]; V[3 * i] = cs * x - sn * y; V[3 * i + 1] = sn * x + cs * y; }
  return { a, C, r: headR, V, X: add(mul(x0, cs), mul(y0, -sn)), Y: add(mul(x0, sn), mul(y0, cs)) };
}
const lin = (w, x) => { const v = vec(w); let s = 0; for (let i = 0; i < v.length; i++) s += v[i] * x[i]; return s; };
/** Direction at an angle (deg) around the shaft in the frame, and back. */
export const dirAt = (f, deg) => add(mul(f.X, Math.cos(deg * RAD)), mul(f.Y, Math.sin(deg * RAD)));
export const angleOf = (f, v) => Math.atan2(dot(v, f.Y), dot(v, f.X)) * DEG;

/** Direction the head faces according to the shape: { n, az, nsa }. */
export function headFromShape(f) {
  const az = lin(VERSION.head.w, f.V) + VERSION.head.b, nsa = Math.max(120, Math.min(150, lin(VERSION.nsa.w, f.V) + VERSION.nsa.b)), t = (180 - nsa) * RAD;
  return { az, nsa, n: unit(add(mul(f.a, Math.cos(t)), mul(dirAt(f, az), Math.sin(t)))) };
}

/** Outline of the shaft and head around the axis every 0.2 head radii, as Fourier terms; stops where the scan ends. */
function sections(seg, f, max, zMin) {
  const { grid, labels } = seg, out = [], per = 13, D = Array.from({ length: 72 }, (_, k) => dirAt(f, 5 * k));
  for (let i = 3; i < 38 && out.length < max * per; i++) {
    const h = (5 - i) * 0.2 * f.r, c = madd(f.C, f.a, h), q = new Float64Array(72); let miss = 0; if (c[2] < zMin) break;
    for (let k = 0; k < 72; k++) { let r = 0; for (let t = 0; t < 45; t += 0.25) if (nearest(grid, labels, madd(c, D[k], t)) === HUM) r = t; if (!r) miss++; q[k] = r / f.r; }
    if (miss > 12) break;
    const F = (m) => { let re = 0, im = 0; for (let k = 0; k < 72; k++) { const p = (2 * Math.PI * m * k) / 72; re += q[k] * Math.cos(p); im -= q[k] * Math.sin(p); } return [re / 72, im / 72]; };
    for (let m = 1; m <= 6; m++) out.push(...F(m)); out.push(F(0)[0] / 3);
  }
  return out;
}

/** Medial direction of the epicondylar axis predicted from the shape: { az, sd, mae, L } (deg, in the frame). */
export function predictElbow(seg, f) {
  const best = VERSION.tea[0], S = sections(seg, f, best.k / 13, seg.grid.origin[2] + 3), t = VERSION.tea.find((m) => m.k <= S.length);
  return { az: lin(t.wV, f.V) + (t.wC ? lin(t.wC, S) : 0) + t.b, sd: t.sd, mae: t.mae, L: t.L };
}

/** Epicondylar axis measured from the distal humerus, when it was scanned. pts: surface or bone points; returns { az, sd } or null. */
export function elbowFromPoints(pts, f, guess = null) {
  const E = VERSION.elbow, h = pts.map((p) => dot(sub(p, f.C), f.a)), s = [...h].sort((x, y) => x - y), lo = s[Math.floor(s.length * 0.0005)], span = E.bands * E.step, Q = [], H = [];
  for (let i = 0; i < pts.length; i++) if (h[i] < lo + span) { const d = sub(pts[i], f.C); Q.push([dot(d, f.X), dot(d, f.Y)]); H.push(h[i] - lo); }
  if (Q.length < 400) return null; let w = 0, at = 0;
  for (let d = 0; d < 180; d++) { const c = Math.cos(d * RAD), n = Math.sin(d * RAD); let a = 1e9, b = -1e9; for (const q of Q) { const v = q[0] * c + q[1] * n; if (v < a) a = v; if (v > b) b = v; } if (b - a > w) { w = b - a; at = d; } }
  if (w < 44 || w > 85) return null; const m = vec(E.m), sd = vec(E.s), W = vec(E.w);
  const tryAt = (deg) => { // features of one of the two orientations; the right one looks like an elbow
    const c = Math.cos(deg * RAD), n = Math.sin(deg * RAD), P = Q.map((q) => [q[0] * c + q[1] * n, -q[0] * n + q[1] * c]), xs = P.map((p) => p[0]), cx = (xs.reduce((a, b) => Math.max(a, b), -1e9) + xs.reduce((a, b) => Math.min(a, b), 1e9)) / 2, ys = P.map((p) => p[1]).sort((a, b) => a - b), cy = ys[ys.length >> 1], F = new Float64Array(E.bands * E.dirs), cnt = new Int32Array(E.bands);
    F.fill(-1e9); for (let i = 0; i < P.length; i++) { const b = Math.min(E.bands - 1, Math.floor(H[i] / E.step)); cnt[b]++; for (let k = 0; k < E.dirs; k++) { const t = (2 * Math.PI * k) / E.dirs, v = ((P[i][0] - cx) * Math.cos(t) + (P[i][1] - cy) * Math.sin(t)) / w; if (v > F[b * E.dirs + k]) F[b * E.dirs + k] = v; } }
    for (let b = 0; b < E.bands; b++) if (cnt[b] <= 5) F.fill(0, b * E.dirs, (b + 1) * E.dirs); let e = 0, y = E.b; for (let i = 0; i < F.length; i++) { e += ((F[i] - m[i]) / sd[i]) ** 2; y += W[i] * F[i]; } return { az: wrap(deg + y), nov: Math.sqrt(e / F.length) };
  };
  const o = [tryAt(at), tryAt(at + 180)].sort((a, b) => a.nov - b.nov)[0]; if (o.nov > 2.2 || (guess != null && Math.abs(wrap(o.az - guess)) > 60)) return null;
  return { az: o.az, sd: E.sd, mae: E.mae, width: w, nov: o.nov };
}

/** Height of the distal end of the humerus. The coarse outline can run on into the forearm, so this looks for the height where the end is most like an elbow. near: [[point, height]]. */
export function distalEnd(near, f, guess = null) {
  const lo = near.reduce((m, [, h]) => Math.min(m, h), 1e9); let end = lo, best = 1e9;
  for (let c = lo; c < Math.min(lo + 90, -8.5 * f.r); c += 3) {
    const e = elbowFromPoints(near.filter(([, h]) => h >= c && h < c + 66).map(([p]) => p), f, guess);
    if (e && e.nov < best - (end === lo && best < 1e9 ? 0.3 : 0)) { best = e.nov; end = c; }
  }
  return end;
}

/** Bone points of the distal humerus from the whole scan (right-shoulder space), or null when the elbow is not in it. */
function distalPoints(seg, volume, f, guess) {
  const co = seg.coarse; if (!co || !volume) return null; const g = co.grid, [nx, ny] = g.dims, P = co.P[HUM], sx = seg.mirror ? -1 : 1, near = []; let lo = 1e9;
  for (let q = 0; q < P.length; q++) if (P[q] > 128) { const p = toWorld(g, q % nx, Math.floor(q / nx) % ny, Math.floor(q / (nx * ny))); p[0] *= sx; const h = dot(sub(p, f.C), f.a); near.push([p, h]); if (h < lo) lo = h; }
  if (lo > -8.5 * f.r) return null; // shorter than any adult humerus down to the epicondyles
  const end = distalEnd(near, f, guess);
  const D = near.filter(([, h]) => h >= end && h < end + 66).map(([p]) => p); if (D.length < 300) return null;
  const min = [0, 1, 2].map((a) => Math.min(...D.map((p) => p[a])) - 6), max = [0, 1, 2].map((a) => Math.max(...D.map((p) => p[a])) + 6), box = sx < 0 ? { min: [-max[0], min[1], min[2]], max: [-min[0], max[1], max[2]] } : { min, max };
  const v = resample(volume, box, 1, { mirror: sx < 0 }), set = new Set(D.map((p) => p.map((x) => Math.round(x / 3)).join())), out = [], [vx, vy, vz] = v.dims;
  const ok = (p) => { const k = p.map((x) => Math.round(x / 3)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (set.has(`${k[0] + a},${k[1] + b},${k[2] + c}`)) return true; return false; };
  for (let z = 0, q = 0; z < vz; z++) for (let y = 0; y < vy; y++) for (let x = 0; x < vx; x++, q++) if (v.hu[q] > 170) { const p = toWorld(v, x, y, z); if (dot(sub(p, f.C), f.a) > end - 3 && ok(p)) out.push(p); }
  return out;
}

/** Native retroversion (deg, + = head faces behind the epicondylar axis): { deg, sd, mae, method, label, tea }. h: anatomy of the humerus. */
export function nativeVersion(seg, h, volume = null) {
  const f = h.shape, az = angleOf(f, h.headDir), p = predictElbow(seg, f), out = (az2, o) => ({ deg: Math.round(wrap(az - az2)), sd: o.sd, mae: o.mae, tea: dirAt(f, az2), ...o });
  const sdHead = h.neck.from === 'surface' ? 5 : 7, plus = (sd) => Math.round(Math.hypot(sd, sdHead) * 10) / 10; // the direction of the head is itself uncertain on a CT surface
  let e = null; try { const pts = distalPoints(seg, volume, f, p.az); e = pts && elbowFromPoints(pts, f, p.az); } catch { e = null; }
  if (e) return out(e.az, { method: 'measured', sd: plus(e.sd), mae: e.mae, label: 'measured at the elbow, which is in the scan', estimate: Math.round(wrap(az - p.az)) });
  return out(p.az, { method: 'estimated', sd: plus(p.sd), mae: p.mae, shaftMm: p.L, label: `estimated from the shape of the proximal humerus${p.L ? ` and ${p.L} mm of shaft` : ''}; the elbow is not in the scan` });
}
export const VERSION_CONST = { deg: VERSION.const, mae: VERSION.constMae };
