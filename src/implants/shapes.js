// From an evaluated placement (plan.js) to the detailed shapes of the implant (designs/): prepares the sizes in the local frame of each
// component, builds them once per size, and moves them into place. Where a design is missing or the modeller cannot run, geometry.js
// falls back to its plain shapes.
import { val } from './catalogue.js';
import { build, cadOk } from './cad.js';
import { DESIGNS } from './designs/index.js';
import { drive } from './designs/kit.js';
import { add, sub, mul, dot, cross, unit, perpTo } from '../shoulder/vec.js';

const r2 = (v) => Math.round(v * 100) / 100, key = (...a) => a.map((v) => (typeof v === 'number' ? r2(v) : Array.isArray(v) ? v.map(r2).join(',') : v)).join('|');
export const designOf = (sys) => (cadOk() && DESIGNS[sys.key]) || null;

/** Local mesh to space: p = o + X x + Y y + Z z. A left-handed frame turns the triangles round. */
function place(m, o, X, Y, Z, side) {
  const P = m.positions, out = new Float32Array(P.length), flip = dot(cross(X, Y), Z) < 0; for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) out[i + a] = o[a] + X[a] * P[i] + Y[a] * P[i + 1] + Z[a] * P[i + 2];
  let F = m.indices; if (flip) { F = Uint32Array.from(F); for (let t = 0; t < F.length; t += 3) { const q = F[t + 1]; F[t + 1] = F[t + 2]; F[t + 2] = q; } } else F = Uint32Array.from(F);
  return { part: m.part, mat: m.mat, key: m.key, frame: [o, X, Y, Z], ...(m.id ? { id: m.id } : {}), ...(side ? { side } : {}), positions: out, indices: F };
}
const named = (list, part) => (list || []).filter(Boolean).map((p) => ({ part, ...p }));

// ── glenoid side ──
/** Sizes of the baseplate and sphere in the plate's frame. g: placeGlenoid(). */
function glenoidContext(g) {
  const pl = g.plate, t = val(pl.t), top = t + g.lat, w = pl.wedge ? { type: pl.wedge.type, deg: val(pl.wedge.deg), from: val(pl.wedge.from) || 0 } : null, loc = (p) => { const d = sub(p, g.b); return [dot(d, g.u), dot(d, g.a), dot(d, g.n)]; };
  return { plate: pl, plateD: val(pl.d || pl.w), r: g.reach, lat: g.lat, t, top, wedge: w, augDir: g.augDir || 0, outline: Array.from({ length: 72 }, (_, i) => { const a = (Math.PI * i) / 36, q = g.edge(Math.cos(a), Math.sin(a)); return [q * Math.cos(a), q * Math.sin(a)]; }), back: g.back, backR: pl.backR ? val(pl.backR) : 0, holes: g.holes, screwD: val(g.sys.screws.d), post: g.post, central: g.central, R: g.R, cover: g.cover, centre: loc(g.centre), sphere: g.sphere, sys: g.sys };
}
export function glenoidShapes(g) {
  const D = designOf(g.sys); if (!D) return null; const c = glenoidContext(g), S = g.sys.key, out = [], put = (list, o = g.b, X = g.u, Y = g.a, Z = g.n, id = null) => { for (const m of list) out.push({ ...place(m, o, X, Y, Z), ...(id ? { id } : {}) }); };
  put(build(key(S, 'plate', c.plate.id, c.augDir, c.post.l, c.central ? c.central.l : 0), () => named(D.plate(c), 'baseplate')));
  if (g.central) { // the head sits in the plate (or in its boss); the tip lies where the plan puts it
    const z = D.centralSeat ? D.centralSeat(c) : c.top - 2.5, l = Math.max(8, z - g.back(...g.central.at) + g.central.from + g.central.l); put(build(key(S, 'central', l, g.central.d), () => named([{ mat: D.screwMat ? D.screwMat('central') : 'ti', solid: D.screw(l, g.central.d, 'central') }, D.centralDrive === false ? null : { mat: 'dark', solid: drive(g.central.d) }], 'screw')), add(add(g.b, mul(g.n, z)), add(mul(g.u, g.central.at[0]), mul(g.a, g.central.at[1]))));
  }
  for (const s of g.screws) if (s.on) { const Z = mul(s.dir, -1), X = unit(perpTo(g.u, Z)); put(build(key(S, 'screw', s.l, s.d), () => named([{ mat: D.screwMat ? D.screwMat('peripheral') : 'ti', solid: D.screw(s.l, s.d, 'peripheral') }, { mat: 'dark', solid: drive(s.d) }], 'screw')), s.p, X, cross(Z, X), Z, s.id); }
  put(build(key(S, 'sphere', g.sphere.id, c.plate.id, c.centre), () => named(D.sphere(c), 'glenosphere')), g.centre);
  return out;
}

// ── humeral side ──
function humeralContext(h) {
  const e = h.e, w = h.w, k = h.k, a = h.axis, m = h.m, t = Math.acos(Math.max(-1, Math.min(1, dot(k, a)))), Y = cross(a, m), s = sub(h.seat, h.o), T = (p) => { const d = sub(p, h.seat); return [dot(d, e), dot(d, w), dot(d, k)]; }, D = (v) => [dot(v, e), dot(v, w), dot(v, k)];
  const reach = Math.hypot(dot(s, m), dot(s, a));
  return { sys: h.sys, kind: h.kind, stem: h.stem ? h.stem.item : null, d: h.stem ? h.stem.distal : 0, prox: h.stem ? h.stem.collar : null, tip: h.stem ? -h.stem.len : 0, k: [Math.sin(t), 0, Math.cos(t)], tDeg: (t * 180) / Math.PI, seat: [dot(s, m), dot(s, Y), dot(s, a)], neck: h.stem ? -reach / Math.sin(t) : 0, cutDeg: h.cutDeg,
    tray: h.tray || null, trayH: h.trayH || 0, trayD: h.tray && h.tray.d ? val(h.tray.d) : 2 * h.metaR, metaD: 2 * h.metaR, spacer: h.spacer || 0, q: T(h.q), insert: h.insert || null, head: h.headItem || null, headD: h.headD, headH: h.headH, proud: h.proud || 0, ecc: h.ecc, R: h.R, jump: h.jump, rim: h.rim ? T(h.rim) : null, f: h.f ? D(h.f) : null, centre: T(h.centre), Y };
}
/** The parts of the humeral component in their own frames: [{ frame: 'stem' | 'face', parts }]. */
function humeralParts(h) {
  const D = designOf(h.sys); if (!D) return null; const c = humeralContext(h), S = h.sys.key, out = [];
  if (h.stem && D.stem) out.push({ frame: 'stem', parts: build(key(S, 'stem', c.stem.id, c.tDeg, c.seat, c.tip, D.follows ? c.q : null), () => named(D.stem(c), 'stem')) });
  if (h.kind === 'reverse') {
    if (D.tray) out.push({ frame: 'face', parts: build(key(S, 'tray', c.tray ? c.tray.id : 0, c.trayH, c.q, c.metaD, c.stem ? c.stem.id : 0), () => named(D.tray(c), 'tray')) });
    if (D.liner) out.push({ frame: 'face', parts: build(key(S, 'liner', c.insert.id, c.rim, c.q, c.trayH, c.metaD, c.trayD), () => named(D.liner(c), 'liner')) });
  } else if (D.head) out.push({ frame: 'face', parts: build(key(S, 'head', c.head ? c.head.id : 0, c.centre, c.q), () => named(D.head(c), 'head')) });
  return out;
}
const frameOf = (h, f) => (f === 'stem' ? [h.o, h.m, cross(h.axis, h.m), h.axis] : [h.seat, h.e, h.w, h.k]);
export function humeralShapes(h) { const L = humeralParts(h); return L && L.flatMap(({ frame, parts }) => parts.map((m) => place(m, ...frameOf(h, frame)))); }
/** Calls fn(x, y, z) for points spread over the surface of the stem (or of everything), in space; every: only each n-th point. False without a detailed shape. */
export function eachSkin(h, fn, { stemOnly = false, every = 1 } = {}) {
  const L = humeralParts(h); if (!L) return false;
  for (const { frame, parts } of L) { if (stemOnly && frame !== 'stem') continue; const [o, X, Y, Z] = frameOf(h, frame), ox = o[0], oy = o[1], oz = o[2], a = X[0], b = X[1], c = X[2], d = Y[0], e = Y[1], f = Y[2], g = Z[0], i = Z[1], j = Z[2]; for (const m of parts) for (let n = 0, P = m.skin, st = 3 * every; n < P.length; n += st) { const x = P[n], y = P[n + 1], z = P[n + 2]; fn(ox + a * x + d * y + g * z, oy + b * x + e * y + i * z, oz + c * x + f * y + j * z); } }
  return true;
}
/** Points spread over the surface of the stem (or of everything), in space. */
export function humeralSkin(h, { stemOnly = false } = {}) {
  const L = humeralParts(h); if (!L) return null; const out = [];
  for (const { frame, parts } of L) { if (stemOnly && frame !== 'stem') continue; const [o, X, Y, Z] = frameOf(h, frame); for (const m of parts) for (let i = 0, P = m.skin; i < P.length; i += 3) out.push([0, 1, 2].map((a) => o[a] + X[a] * P[i] + Y[a] * P[i + 1] + Z[a] * P[i + 2])); }
  return out;
}
