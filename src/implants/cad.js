// Solid modelling for implant shapes: a thin layer over the Manifold library (Apache-2.0), which runs in the page as WebAssembly.
// All in mm, in the local frame of a component (see designs.js). Solids live in the library's own memory, so everything made during one
// build() is released at its end and only plain meshes are kept.
import Module from 'manifold-3d';

let W = null, made = null; const cache = new Map();
/** Start the library. bytes: the .wasm file when it cannot be loaded from beside the script (worker). Resolves to false if it cannot run. */
export async function cadReady(bytes = null) {
  if (W) return true; try { const m = await Module(bytes ? { wasmBinary: bytes, locateFile: (f) => f } : {}); m.setup(); W = m; } catch (e) { console.warn(`Detailed implant shapes are not available: ${e.message}`); } return !!W;
}
export const cadOk = () => !!W;

class Solid {
  constructor(m) { this.m = m; if (made) made.push(m); }
  add(...o) { const l = flat(o); return l.length ? new Solid(W.Manifold.union([this.m, ...l.map((s) => s.m)])) : this; }
  cut(...o) { const l = flat(o); return l.length ? new Solid(W.Manifold.difference([this.m, ...l.map((s) => s.m)])) : this; }
  and(o) { return new Solid(this.m.intersect(o.m)); }
  at(x = 0, y = 0, z = 0) { return new Solid(this.m.translate([x, y, z])); }
  /** Turn about the x, y and z axes through the origin, in degrees, in that order. */
  turn(x = 0, y = 0, z = 0) { return new Solid(this.m.rotate([x, y, z])); }
  scale(x, y = x, z = x) { return new Solid(this.m.scale([x, y, z])); }
  flipX() { return new Solid(this.m.mirror([1, 0, 0])); }
  /** Keep the side of a plane its normal points to: n . p >= d. */
  trim(n, d) { return new Solid(this.m.trimByPlane(n, d)); }
  /** Copies turned about the z axis. */
  around(n, from = 0, step = 360 / n) { return union(Array.from({ length: n }, (_, i) => this.turn(0, 0, from + i * step))); }
  get empty() { return this.m.isEmpty(); }
  get volume() { return this.m.volume(); }
}
const flat = (l) => l.flat(Infinity).filter(Boolean);
export const union = (...l) => { const f = flat(l); return f.length === 1 ? f[0] : new Solid(W.Manifold.union(f.map((s) => s.m))); };
export const hull = (...l) => new Solid(W.Manifold.hull(flat(l).map((s) => s.m)));
const seg = (r) => Math.max(12, Math.min(72, 4 * Math.round(3 + Math.sqrt(Math.abs(r)) * 3.2)));

/** Cylinder or cone from z = 0 up to h. */
export const cyl = (h, r1, r2 = r1, n = seg(Math.max(r1, r2))) => new Solid(W.Manifold.cylinder(h, r1, r2, n));
export const ball = (r, n = seg(r)) => new Solid(W.Manifold.sphere(r, n));
/** Block centred on the z axis, from z = 0 up. */
export const box = (x, y, z) => new Solid(W.Manifold.cube([x, y, z]).translate([-x / 2, -y / 2, 0]));
/** Solid of revolution about z. profile: [[radius, z], ...], closed along the axis or as a ring. */
export const lathe = (profile, n = seg(Math.max(...profile.map((p) => p[0])))) => new Solid(W.Manifold.revolve([ccw(profile)], n));
/** Outline [[x, y], ...] pulled up from z = 0 to h; holes: further outlines; top: scale of the upper end. */
export const prism = (outline, h, { holes = [], twist = 0, top = 1, steps = 0 } = {}) => new Solid(W.Manifold.extrude([ccw(outline), ...holes.map((q) => ccw(q).reverse())], h, steps || (twist ? 24 : 0), twist, [top, top]));
const ccw = (p) => { let a = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; }); return a < 0 ? [...p].reverse() : [...p]; };

// ── outlines ──
export const circle = (r, x = 0, y = 0, n = seg(r)) => Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
/** Superellipse with full widths a (x) and b (y): n 2 = ellipse, 4 and more = rounded rectangle. */
export const oval = (a, b, n = 2, m = 56) => Array.from({ length: m }, (_, i) => { const t = (2 * Math.PI * i) / m, c = Math.cos(t), s = Math.sin(t), q = (v) => Math.sign(v) * Math.abs(v) ** (2 / n); return [(a / 2) * q(c), (b / 2) * q(s)]; });
/** Slot (stadium) of total length l along x and width w. */
export const slot = (l, w, m = 12) => { const r = w / 2, d = l / 2 - r, o = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + (Math.PI * i) / m; o.push([d + r * Math.cos(a), r * Math.sin(a)]); } for (let i = 0; i <= m; i++) { const a = Math.PI / 2 + (Math.PI * i) / m; o.push([-d + r * Math.cos(a), r * Math.sin(a)]); } return o; };

// ── free forms ──
/** Closed skin over rings of equally many points [x, y, z], bottom or top first. */
export function skin(rings) {
  const m = rings[0].length, V = [], F = []; for (const r of rings) for (const p of r) V.push(...p);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); F.push([a, b, a + m], [b, b + m, a + m]); }
  const cap = (i, up) => { const c = V.length / 3, r = rings[i]; V.push(...[0, 1, 2].map((k) => r.reduce((s, p) => s + p[k], 0) / m)); for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); F.push(up ? [a, b, c] : [b, a, c]); } }; cap(0, false); cap(rings.length - 1, true);
  let v = 0; const P = (i) => [V[3 * i], V[3 * i + 1], V[3 * i + 2]]; for (const [a, b, c] of F) { const p = P(a), q = P(b), r = P(c); v += p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]); }
  if (v < 0) for (const f of F) f.reverse(); const mesh = new W.Mesh({ numProp: 3, vertProperties: Float32Array.from(V), triVerts: Uint32Array.from(F.flat()) }); mesh.merge(); return new Solid(new W.Manifold(mesh));
}
/** Body along z through cross-sections, e.g. a stem from top to tip. Each section: z, w (width along x), d (along y), and optionally
 *  x, y (centre), n (squareness, 2 = ellipse), flat (0..1: how much narrower the +x side is, for a trapezoid), tilt (degrees about y: the medial side down). Smooth between sections unless sharp. */
export function body(sections, { m = 48, steps = 5, sharp = false } = {}) {
  const S = sections.map((s) => ({ x: 0, y: 0, n: 2, flat: 0, tilt: 0, ...s })), keys = ['z', 'l', 'r', 'd', 'y', 'n', 'flat', 'tilt'], out = []; for (const q of S) { q.l = q.x - q.w / 2; q.r = q.x + q.w / 2; } // the two edges are followed, not the middle and the width
  for (let i = 0; i < S.length; i++) {
    out.push(S[i]); if (i === S.length - 1 || sharp || S[i].corner && S[i + 1].corner) continue;
    const a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], e = S[Math.min(S.length - 1, i + 2)];
    for (let k = 1; k < steps; k++) { const t = k / steps, q = {}; for (const f of keys) { let m0 = b.corner ? c[f] - b[f] : tangent(a[f], b[f], c[f], a.z, b.z, c.z) * (c.z - b.z), m1 = c.corner ? c[f] - b[f] : tangent(b[f], c[f], e[f], b.z, c.z, e.z) * (c.z - b.z); if (i === 0) m0 = c[f] - b[f]; if (i === S.length - 2) m1 = c[f] - b[f]; q[f] = (2 * t ** 3 - 3 * t ** 2 + 1) * b[f] + (t ** 3 - 2 * t ** 2 + t) * m0 + (-2 * t ** 3 + 3 * t ** 2) * c[f] + (t ** 3 - t ** 2) * m1; } q.x = (q.l + q.r) / 2; q.w = q.r - q.l; out.push(q); }
  }
  return skin(out.map((s) => { const c = Math.cos((s.tilt * Math.PI) / 180), q = Math.sin((s.tilt * Math.PI) / 180); return oval(s.w, s.d, Math.max(1.4, s.n), m).map(([x, y]) => { const yy = y * (1 - (s.flat * (x / (s.w / 2) + 1)) / 2); return [s.x + x * c, s.y + yy, s.z - x * q]; }); }));
}
/** Slope at b that does not overshoot (monotone between neighbours). */
/** Slope at the middle of three points that never makes the curve swing past them: zero at a turn or where one side is level. */
const tangent = (a, b, c, za, zb, zc) => { const p = zb === za ? 0 : (b - a) / (zb - za), q = zc === zb ? 0 : (c - b) / (zc - zb); return p * q <= 0 ? 0 : (2 * p * q) / (p + q); };

// ── features ──
/** Flat blade standing out from the axis: outline [[distance from the axis, z], ...], thickness t, at `deg` around z from +x. */
export const blade = (outline, t, deg = 0) => prism(outline, t).at(0, 0, -t / 2).turn(90, 0, 0).turn(0, 0, deg);
/** Hole through a blade at distance r and height z. */
export const bladeHole = (r, z, d, deg = 0, t = 30) => cyl(t, d / 2).at(0, 0, -t / 2).turn(90, 0, 0).at(r, 0, z).turn(0, 0, deg);
/** Lengthwise grooves to cut from a shaft of radius R: n grooves of radius r, `deep` mm, between z0 and z1. */
export const flutes = (n, R, r, deep, z0, z1, from = 0) => union(Array.from({ length: n }, (_, i) => capsule(r, z1 - z0).at(R + r - deep, 0, z0).turn(0, 0, from + (360 / n) * i)));
export const capsule = (r, l) => union(cyl(l, r, r, 16), ball(r, 16), ball(r, 16).at(0, 0, l));
/** Threaded rod from z = 0 down to -l: ridges drawn as rings. d: outer diameter, core: inner. */
export function thread(l, d, { core = d * 0.72, pitch = Math.max(1.2, d * 0.3), tip = d * 0.6, n = 20 } = {}) {
  const p = [[0, 0], [core / 2, 0]]; for (let z = pitch; z < l - tip; z += pitch) p.push([core / 2, -z + pitch * 0.7], [d / 2, -z + pitch * 0.38], [d / 2, -z + pitch * 0.26], [core / 2, -z]); p.push([core / 2, -(l - tip)], [core * 0.12, -l], [0, -l]); return lathe(p, n);
}
/** Screw hole to cut from a plate whose front is at z = top: through diameter d, seat of diameter s and depth `deep` with a cone below it. */
export const seatHole = (d, s, deep, top, l = 60) => union(cyl(2 * l, d / 2).at(0, 0, top - l), cyl(deep + 20, s / 2).at(0, 0, top - deep), cyl((s - d) / 2, d / 2, s / 2).at(0, 0, top - deep - (s - d) / 2 + 0.01));

// ── result ──
const MESH = (s) => { const g = s.m.getMesh(), n = g.numProp, V = g.vertProperties, P = new Float32Array((V.length / n) * 3); for (let i = 0, k = 0; i < V.length; i += n) { P[k++] = V[i]; P[k++] = V[i + 1]; P[k++] = V[i + 2]; } return { positions: P, indices: new Uint32Array(g.triVerts) }; };
/** Build and keep a component. fn returns [{ part, mat, solid }]; the result adds plain meshes and `skin`, points spread over the surface. */
export function build(key, fn) {
  const hit = cache.get(key); if (hit) return hit; made = [];
  try {
    const out = fn().filter((p) => p && p.solid && !p.solid.empty).map(({ part, mat, solid, id }) => { const fine = solid.m.refineToLength(3.5); made.push(fine); const V = MESH({ m: fine }).positions, seen = new Set(), pts = []; for (let i = 0; i < V.length; i += 3) { const k = `${Math.round(V[i] / 2)},${Math.round(V[i + 1] / 2)},${Math.round(V[i + 2] / 2)}`; if (!seen.has(k)) { seen.add(k); pts.push(V[i], V[i + 1], V[i + 2]); } } return { part, mat, id: id || null, ...MESH(solid), skin: Float32Array.from(pts), volume: solid.volume }; });
    out.forEach((p, i) => { p.key = `${key}#${i}`; }); cache.set(key, out); if (cache.size > 160) cache.delete(cache.keys().next().value); return out;
  } finally { for (const m of made) m.delete(); made = null; }
}
