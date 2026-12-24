// Parametric implant surfaces from catalogue dimensions. Right-shoulder space, mm. Shapes are functional envelopes (the
// surfaces that matter for size, seating, impingement and overlap on the images), not manufacturer CAD.
import { add, sub, mul, madd, cross, unit, dot, perpTo, rotAxis, mvec, RAD } from '../shoulder/vec.js';
import { val } from './catalogue.js';
import { eachSkin, glenoidShapes, humeralShapes, humeralSkin } from './shapes.js';

/** Join rings of equal point count into a closed tube. rings: arrays of [x,y,z]. */
export function loft(rings, { caps = [true, true] } = {}) {
  const m = rings[0].length, pos = [], idx = [];
  for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  const cap = (i, flip) => { const c = rings[i].reduce((s, p) => add(s, p), [0, 0, 0]).map((v) => v / m), q = pos.length / 3; pos.push(...c); for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); if (flip) idx.push(q, b, a); else idx.push(q, a, b); } };
  if (caps[0]) cap(0, true); if (caps[1]) cap(rings.length - 1, false);
  return orient({ positions: new Float32Array(pos), indices: new Uint32Array(idx) });
}
/** Outward winding by signed volume. */
function orient(g) {
  const p = g.positions, f = g.indices; let v = 0;
  for (let t = 0; t < f.length; t += 3) { const a = 3 * f[t], b = 3 * f[t + 1], c = 3 * f[t + 2]; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
  if (v < 0) for (let t = 0; t < f.length; t += 3) { const a = f[t + 1]; f[t + 1] = f[t + 2]; f[t + 2] = a; }
  return g;
}
export const ringAt = (c, u, w, r, m = 40, f = null) => Array.from({ length: m }, (_, j) => { const a = (2 * Math.PI * j) / m, x = r * Math.cos(a), y = r * Math.sin(a), p = add(c, add(mul(u, x), mul(w, y))); return f ? f(p, x, y) : p; });
export const cylinder = (p, dir, l, r, r2 = r, m = 20) => { const d = unit(dir), u = unit(perpTo(Math.abs(d[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], d)), w = cross(d, u); return loft([ringAt(p, u, w, r, m), ringAt(madd(p, d, l), u, w, r2, m)]); };
/** Solid of revolution: profile [[radius, height], ...] about `axis` through c. */
export function lathe(c, axis, profile, m = 48) {
  const d = unit(axis), u = unit(perpTo(Math.abs(d[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], d)), w = cross(d, u);
  return loft(profile.map(([r, h]) => ringAt(madd(c, d, h), u, w, Math.max(r, 1e-3), m)));
}
/** Sphere part from the pole along `axis` to polar angle `deg` (90 = hemisphere), closed by a flat base. */
export function sphereCap(c, axis, R, deg, m = 56) {
  const pr = [], n = Math.max(6, Math.round(deg / 7));
  for (let i = 0; i <= n; i++) { const a = (deg * RAD * i) / n; pr.push([R * Math.sin(a), R * Math.cos(a)]); }
  return lathe(c, axis, pr, m);
}

// ── glenoid side ───────────────────────────────────────────────────────────────────────────────────────────────
/** Distance from the plate centre to its edge in the direction of in-plane position x (superior), y (anterior). Plates are round or oval. */
export function plateEdge(plate) {
  if (plate.d) { const r = val(plate.d) / 2; return () => r; }
  if (plate.outline) { // measured outline: rows [x superior, half width], symmetric front to back
    const P = [...plate.outline.map(([x, w]) => [x, w]), ...plate.outline.slice().reverse().map(([x, w]) => [x, -w])], n = 180, R = Array.from({ length: n }, (_, i) => { const t = (2 * Math.PI * i) / n, c = Math.cos(t), s = Math.sin(t); let r = 0; for (let k = 0; k < P.length; k++) { const [x0, y0] = P[k], [x1, y1] = P[(k + 1) % P.length], ex = x1 - x0, ey = y1 - y0, D = c * -ey + s * ex; if (Math.abs(D) < 1e-9) continue; const q = (x0 * -ey + y0 * ex) / D, u = (c * y0 - s * x0) / D; if (q > 0 && u >= -1e-6 && u <= 1 + 1e-6) r = Math.max(r, q); } return r; });
    return (x, y) => { const f = ((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * n, i = Math.floor(f), u = f - i; return R[i % n] * (1 - u) + R[(i + 1) % n] * u; };
  }
  const a = val(plate.h) / 2, b = val(plate.w) / 2;
  if (plate.shape === 'truncated') return (x, y) => { const q = Math.hypot(x, y); return q < 1e-6 ? b : Math.min(a, (b * q) / Math.max(1e-9, Math.abs(y))); }; // circle cut off by two straight sides
  if (plate.shape === 'stadium') return (x, y) => { const q = Math.hypot(x, y); if (q < 1e-6) return b; const c = Math.abs(x) / q, s = Math.abs(y) / q, d = a - b; if (s > 1e-9 && (b / s) * c <= d) return b / s; return d * c + Math.sqrt(Math.max(0, b * b - (d * s) ** 2)); }; return (x, y) => { const q = Math.hypot(x, y); return q < 1e-6 ? b : (a * b) / Math.hypot((b * x) / q, (a * y) / q); };
}
/** Distance from the plate's centre to its thin edge, opposite the thick side of the augment. */
export function wedgeReach(plate, augDir = 0) {
  if (plate.d) return val(plate.d) / 2; if (!plate.wedge) return val(plate.h) / 2; const e = plateEdge(plate), c = Math.cos(augDir * RAD), s = Math.sin(augDir * RAD); let r = 0; for (let i = 0; i < 72; i++) { const t = (Math.PI * i) / 36, q = e(Math.cos(t), Math.sin(t)); r = Math.max(r, -q * (Math.cos(t) * c + Math.sin(t) * s)); } return r;
}
/** Height (mm, + lateral) of the baseplate's back surface at in-plane position x (superior), y (anterior). */
export function backSurface(plate, augDir = 0) {
  const r = wedgeReach(plate, augDir), w = plate.wedge, deg = w ? val(w.deg) : 0, c = Math.cos(augDir * RAD), s = Math.sin(augDir * RAD), R = plate.back !== 'flat' && plate.backR ? val(plate.backR) : 0, [bx, by] = plate.backAt || [0, 0], sag = plate.backSag || 0;
  const tan = Math.tan(deg * RAD);
  return (x, y) => {
    let h = 0; const q = x * c + y * s; // distance towards the thick side of the augment
    if (deg) h -= w.type === 'half' ? Math.max(0, q - (val(w.from) || 0)) * tan : (q + r) * tan;
    if (R) h += R - Math.sqrt(Math.max(1, R * R - (x - bx) ** 2 - (y - by) ** 2)) - sag;
    return h;
  };
}
/** Local frame of the glenoid component: b = plate centre on the bone face, n lateral, u superior, a anterior. */
export const glenPoint = (g, x, y, z) => [0, 1, 2].map((i) => g.b[i] + g.u[i] * x + g.a[i] * y + g.n[i] * z);

/** g: evaluated glenoid placement (see plan.js). Returns meshes [{ part, positions, indices }]: the real design where there is one, else plain shapes. */
export function glenoidMeshes(g) {
  const real = glenoidShapes(g); if (real) return real;
  const pl = g.plate, edge = g.edge, t = val(pl.t) + val(pl.lat), back = backSurface(pl, g.augDir), out = [];
  const K = 7, M = 48, rows = [];
  const top = (x, y) => Math.max(t, back(x, y) + 1.5);
  for (let k = 0; k <= K; k++) rows.push([k / K, 'b']);
  rows.push([1, 't']); for (let k = K - 1; k >= 0; k--) rows.push([k / K, 't']);
  out.push({ part: 'baseplate', ...loft(rows.map(([f, side]) => Array.from({ length: M }, (_, j) => { const a = (2 * Math.PI * j) / M, r = edge(Math.cos(a), Math.sin(a)), x = Math.max(f, 1e-3) * r * Math.cos(a), y = Math.max(f, 1e-3) * r * Math.sin(a); return glenPoint(g, x, y, side === 'b' ? back(x, y) : top(x, y)); }))) });
  const z0 = back(0, 0);
  if (g.post.l > 0) out.push({ part: 'post', ...cylinder(glenPoint(g, 0, 0, z0 + 0.5), mul(g.n, -1), g.post.l + 0.5, g.post.d / 2, (g.post.d2 || g.post.d) / 2) });
  if (g.central) out.push({ part: 'screw', ...cylinder(glenPoint(g, 0, 0, z0), mul(g.n, -1), g.central.l, g.central.d / 2, g.central.d / 2) });
  for (const s of g.screws) if (s.on) out.push({ part: 'screw', id: s.id, ...cylinder(s.p, s.dir, s.l, s.d / 2, s.d / 2 * 0.8, 14) });
  out.push({ part: 'glenosphere', ...sphereCap(g.centre, g.n, g.R, 90 + g.cover) });
  return out;
}

// ── humeral side ───────────────────────────────────────────────────────────────────────────────────────────────
/** Radius of the cup opening (rim) of a liner for a sphere of radius R and jump height j. */
export const cupMouth = (R, j) => Math.sqrt(Math.max(1, R * R - Math.max(0, R - j) ** 2));

/** h: evaluated humeral placement (see plan.js), in the humerus as scanned. Returns meshes. */
export function humeralMeshes(h) {
  const real = humeralShapes(h); if (real) return real;
  const out = [];
  if (h.stem) out.push({ part: 'stem', ...stemMesh(h) });
  if (h.kind === 'reverse') {
    const mouth = cupMouth(h.R, h.jump), ro = Math.max(mouth + 1.6, h.metaR * (h.onlay ? 1 : 0.9)), k = h.k, f = h.f;
    // tray: from the cut plane to the bottom of the liner (onlay); the liner's outer body follows the face axis
    const e = h.e, w = h.w, trayTop = add(h.q, mul(k, h.trayH));
    if (h.onlay && h.trayH > 0.5) out.push({ part: 'tray', ...loft([ringAt(h.seat, e, w, h.metaR * 0.96, 48), ringAt(trayTop, e, w, ro, 48)]) });
    const fe = unit(perpTo(e, f)), fw = cross(f, fe), rim = h.rim, pole = madd(rim, f, -h.jump);
    const rings = [ringAt(trayTop, e, w, h.onlay ? ro : h.metaR * 0.9, 48), ringAt(madd(rim, f, -0.8), fe, fw, ro, 48), ringAt(rim, fe, fw, ro - 0.7, 48)];
    const n = 7, cc = h.centre; // concave articular surface, rim to pole
    const a0 = Math.asin(Math.min(1, mouth / h.R));
    for (let i = 0; i <= n; i++) { const a = a0 * (1 - i / n), rr = Math.max(h.R * Math.sin(a), 1e-3); rings.push(ringAt(madd(cc, f, -h.R * Math.cos(a)), fe, fw, rr, 48)); }
    void pole; out.push({ part: 'liner', ...loft(rings) });
  } else {
    const ang = Math.acos(Math.max(-1, Math.min(1, (h.R - h.headH) / h.R))) / RAD;
    out.push({ part: 'head', ...sphereCap(h.centre, h.k, h.R, ang) });
    if (h.peg) out.push({ part: 'post', ...cylinder(madd(h.q, h.k, 0.5), mul(h.k, -1), h.peg.l, h.peg.d / 2, h.peg.d / 2 * 0.8) });
  }
  return out;
}

/** Points spread over the surface of the stem and its body, in space. */
export function stemPoints(h) { const s = humeralSkin(h, { stemOnly: true }); if (s) return s; const P = stemMesh(h).positions, o = []; for (let i = 0; i < P.length; i += 3) o.push([P[i], P[i + 1], P[i + 2]]); return o; }
/** eachSkin, on the plain stem where a design is missing. */
export function skinEach(h, fn, opts) { if (!eachSkin(h, fn, opts)) { const P = stemMesh(h).positions; for (let i = 0; i < P.length; i += 3) fn(P[i], P[i + 1], P[i + 2]); } }
export { humeralSkin };

/** Stem: metaphyseal funnel from the cut plane blending into the diaphyseal shaft. */
export function stemMesh(h) {
  const s = h.stem, rings = [], M = 36, dn = mul(h.axis, -1), rP = h.metaR * (h.onlay ? 0.8 : 0.97), rD = s.prox / 2, rT = s.distal / 2;
  const depth = Math.min(s.len * 0.42, Math.max(18, h.metaDepth * 1.9)), N = 9, start = h.onlay ? h.q : h.q;
  for (let i = 0; i <= N; i++) {
    const t = i / N, sm = t * t * (3 - 2 * t), c0 = madd(start, h.k, -t * depth * 0.55), along = Math.min(depth, s.len * 0.5) * t;
    const cS = madd(h.o, dn, along), c = add(mul(c0, 1 - sm), mul(cS, sm)), k = unit(add(mul(h.k, 1 - sm), mul(h.axis, sm))), u = unit(perpTo(h.e, k)), w = cross(k, u);
    rings.push(ringAt(c, u, w, rP * (1 - sm) ** 1.2 + rD * (1 - (1 - sm) ** 1.2), M));
  }
  const u = unit(perpTo(h.e, h.axis)), w = cross(h.axis, u), d0 = Math.min(depth, s.len * 0.5);
  for (const f of [0.35, 0.7, 0.93]) rings.push(ringAt(madd(h.o, dn, d0 + (s.len - d0) * f), u, w, rD + (rT - rD) * f, M));
  rings.push(ringAt(madd(h.o, dn, s.len - 0.6), u, w, rT * 0.6, M), ringAt(madd(h.o, dn, s.len), u, w, rT * 0.2, M));
  return loft(rings);
}

/** Rigidly move a mesh: x -> R x + t. */
export const moveMesh = (m, R, t) => { const P = m.positions, o = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; for (let a = 0; a < 3; a++) o[i + a] = R[3 * a] * x + R[3 * a + 1] * y + R[3 * a + 2] * z + t[a]; } return { ...m, positions: o }; };
export { sub, dot, rotAxis, mvec };
