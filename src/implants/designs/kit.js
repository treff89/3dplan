// Building blocks shared by the implant designs. Local frames, mm:
//   glenoid side: x superior, y anterior, z lateral; z = 0 is the bone face under a standard plate, the plate centre is the origin.
//   stem:         z up along the stem, x medial, y posterior; the origin is where the stem axis meets the resection plane.
//   tray, liner:  z out of the resection plane towards the joint, x along the cut (medial and down), y posterior; the origin is the taper centre.
import { box, ball, blade, body, capsule, circle, cyl, flutes, hull, lathe, oval, prism, seatHole, slot, thread, union } from '../cad.js';
const RAD = Math.PI / 180;

// ── glenoid side ──
/** Plate with a chamfered front edge between z0 and z1. outline must be convex. */
export function disc(outline, z0, z1, { chamfer = 0.7, draft = 0 } = {}) {
  const s = (d) => { const r = Math.max(...outline.map((p) => Math.hypot(...p))); return outline.map(([x, y]) => [x * (1 - d / r), y * (1 - d / r)]); };
  return hull(prism(s(0), 0.01).at(0, 0, z0), prism(s(draft), 0.01).at(0, 0, z1 - chamfer), prism(s(draft + chamfer), 0.01).at(0, 0, z1 - 0.01));
}
/** Augment behind the plate (z < 0) for a wedge pointing towards `dir` degrees (0 = superior, 90 = anterior), or null. */
export function augment(c) {
  const w = c.wedge; if (!w || !w.deg) return null; const t = Math.tan(w.deg * RAD), cs = Math.cos(c.augDir * RAD), sn = Math.sin(c.augDir * RAD), b = prism(c.outline, 30).at(0, 0, -30);
  const f = w.from || 0; return w.type === 'half' ? b.trim([cs, sn, 0], f).trim([t * cs, t * sn, 1], f * t) : b.trim([t * cs, t * sn, 1], -c.r * t);
}
/** What lies under a plate with a domed back of radius Rb that stands `sag` mm out of the rim's level in the middle; the dome follows the slope of the augment. */
export function domed(c, Rb, sag) {
  const t = c.wedge ? Math.tan(c.wedge.deg * RAD) : 0, a = c.augDir * RAD, n = [t * Math.cos(a), t * Math.sin(a), 1], l = Math.hypot(...n), z = -sag - c.r * t; return prism(c.outline, 60).at(0, 0, -59).and(ball(Rb, 160).at((n[0] / l) * Rb, (n[1] / l) * Rb, z + (n[2] / l) * Rb));
}
/** The outer `t` mm of the augment's sloping back, for its coating. */
export function augmentSkin(c, t) { const g = Math.tan(c.wedge.deg * RAD), n = [g * Math.cos(c.augDir * RAD), g * Math.sin(c.augDir * RAD), 1], d = c.wedge.type === 'half' ? 0 : -c.r * g; return augment(c).trim(n.map((v) => -v), -(d + t * Math.hypot(...n))); }
/** Extra metal of a lateralised plate, from the bone face up to `lat`. */
export const spacerDisc = (c) => (c.lat > 0.05 ? prism(c.outline, c.lat) : null);
/** The holes of the plate, to cut. seat: diameter of the head's seat, deep: its depth; lobes: scalloped locking seats. */
export function screwHoles(c, { seat = 6.5, deep = 2.4, lobes = 0, d = c.screwD + 0.3 } = {}) {
  return c.holes.map((h) => { const s = h.seat || seat, a = seatHole(h.d || d, s, deep, 0, 30), l = lobes ? union(a, Array.from({ length: lobes }, (_, i) => cyl(deep + 1, 0.75, 0.75, 10).at(s / 2, 0, -deep).turn(0, 0, (360 / lobes) * i))) : a; return l.turn(0, h.tiltX || 0, 0).turn(-(h.tiltY || 0), 0, 0).at(h.x, h.y, c.top); });
}
/** Glenosphere about its own centre: polished shell that runs `cover` degrees past the equator, flat ring at the back, round recess for the plate.
 *  shift: the recess against the sphere (eccentric spheres), hole: at the pole, notch: marks in the rim. */
export function dome(c, { recess = c.plateD + 0.6, ceiling = null, hole = 0, hex = 0, edge = 0.6, flat = 0, notches = 0, base = null } = {}) {
  if (base > 0) return dome({ ...c, cover: 0 }, { recess, ceiling, hole, hex, edge, flat: 0, notches }).trim([0, 0, 1], base); // less than half a ball
  const R = c.R, a = (90 + c.cover) * RAD, zb = Math.min(R * Math.cos(a), -flat), n = 28, p = [[0, R]]; for (let i = 1; i <= n; i++) { const q = ((c.cover ? a : Math.PI / 2) * i) / n; p.push([R * Math.sin(q), R * Math.cos(q)]); }
  if (flat) p.push([R, zb + edge]); const re = p[p.length - 1][0]; p[p.length - 1] = [re, Math.max(p[p.length - 1][1], zb + edge)]; p.push([re - edge, zb], [0, zb]); let s = lathe(p, 72);
  const top = Math.min(ceiling ?? c.top - c.centre[2] + 0.6, R - 3.5); s = s.cut(cyl(top - zb + 5, recess / 2).at(-c.centre[0], -c.centre[1], zb - 5)); if (hole) s = s.cut(cyl(R + 2, hole / 2).at(-c.centre[0], -c.centre[1], 0)); if (hex) s = s.cut(cyl(3, hex / 2, hex / 2, 6).at(-c.centre[0], -c.centre[1], Math.sqrt(R * R - c.centre[0] ** 2 - c.centre[1] ** 2) - 2.4));
  for (let i = 0; i < notches; i++) s = s.cut(box(4, 3, 2).at(re - 1, 0, zb - 0.6).turn(0, 0, (360 / notches) * i)); return s;
}
/** Post along -z from z = 0: smooth, or with saw-tooth rings. */
export function peg(l, d, { d2 = d, rings = 0, bore = 0, nose = 0.8 } = {}) {
  const p = [[0, 0.4], [d / 2, 0.4]]; if (rings) for (let i = 0; i < rings; i++) { const z0 = -(l - 1.5) * (i / rings), z1 = -(l - 1.5) * ((i + 1) / rings), r = (z) => (d + ((d2 - d) * -z) / l) / 2; p.push([r(z0), z0], [r(z1) - 0.45, z1 + 0.15], [r(z1), z1]); } else p.push([d / 2, 0]); p.push([d2 / 2, -(l - nose)], [d2 / 2 - nose, -l], [0, -l]);
  const s = lathe(p, 40); return bore ? s.cut(cyl(l + 4, bore / 2).at(0, 0, -l - 2)) : s;
}
/** Peripheral or central screw along -z from its seat at z = 0. head: 'lock' (threaded cone), 'ball', 'flat'. */
export function screw(l, d, { head = 'lock', hd = d * 1.42, hh = d * 0.55, core = 0.7, pitch = d * 0.3, drive = 'hex' } = {}) {
  const top = head === 'ball' ? ball(hd / 2, 28).trim([0, 0, 1], -hd * 0.32).trim([0, 0, -1], -hd * 0.3) : head === 'flat' ? cyl(hh, hd / 2).at(0, 0, -hh * 0.2) : cyl(hh, hd * 0.42, hd / 2).at(0, 0, -hh * 0.55);
  return union(thread(l, d, { core: d * core, pitch }), top).cut(cyl(3, d * 0.36, d * 0.36, drive === 'hex' ? 6 : 12).at(0, 0, hh * 0.45 - 1.8));
}

/** Dark bottom of a screw's drive, so that the recess can be seen. */
export const drive = (d) => cyl(0.35, d * 0.35, d * 0.35, 6).at(0, 0, d * 0.2475 - 1.78);

// ── humeral side ──
/** Upright body from its outline seen from the front. rows: [z, lateral x, medial x, depth front to back, squareness, depth narrower medially 0..1]. */
export const silhouette = (rows, o = {}) => body(rows.map(([z, l, m, d, n = 2, flat = 0, corner = false]) => ({ z, x: (l + m) / 2, w: m - l, d, n, flat, corner })), o);
/** Bring a solid drawn on the resection plane (tray frame) into the stem frame. */
export const onFace = (c, s) => (Array.isArray(s) ? union(s) : s).turn(0, c.tDeg, 0).at(c.seat[0], 0, c.seat[2]);
/** Keep what lies below the resection plane, `below` mm deeper. */
export const underCut = (c, s, below = 0) => s.trim([-c.k[0], 0, -c.k[2]], below);
export const above = (s, z) => s.trim([0, 0, 1], z);
export const below = (s, z) => s.trim([0, 0, -1], -z);
/** Round metal dish: outer diameter d from z0 to z1 with a rounded lower edge, open on top. */
export function dish(d, z0, z1, { round = 2, recess = d - 6, deep = 3, floor = 1.5 } = {}) {
  const r = d / 2, q = Math.min(round, z1 - z0 - 0.6), p = [[0, z0], [r - q, z0]]; for (let i = 1; i <= 5; i++) { const a = (Math.PI / 2) * (i / 5); p.push([r - q + q * Math.sin(a), z0 + q - q * Math.cos(a)]); } const f = Math.max(z0 + floor, z1 - deep); p.push([r, z1], [recess / 2, z1], [recess / 2, f], [0, f]); return lathe(p, 72);
}
/** Polyethylene cup between the tray (z0) and the rim plane, hollowed by the sphere. c.rim, c.f, c.centre: in the tray frame. plug: part that goes into the metal. */
/** Plug that fills a bowl cut with hollow(c, d, h, { floor }), with a little play. dz: from the underside of the liner to the rim of the bowl. */
export const plugOf = (d, h, floor, dz = 0, gap = 0.2) => ({ dz, shape: [[0, gap - h], [floor / 2 - gap, gap - h], [d / 2 - (d - floor) / 2 / (h + 1) - gap, 0.05], [d / 2 - (d - floor) / 2 / (h + 1) - gap, 0.4 - dz], [0, 0.4 - dz]] });
export function cup(c, { d, z0 = c.trayH, at = c.q, chamfer = 0.8, plug = null, rimRound = 1.2, foot = null, least = 3 } = {}) {
  if (plug && plug.shape) { const p = plug; return cup(c, { d, z0, at, chamfer, rimRound, foot }).add(lathe(p.shape, 72).at(at[0] + (p.dx || 0), at[1], z0 + (p.dz || 0)).cut(ball(c.R, 72).at(...c.centre))); } // plug of any profile
  if (plug) plug = { ...plug, h: Math.max(plug.h, z0 - (c.centre[2] - c.R) + least) }; // some material is left under the bottom of the cup
  const r = d / 2, top = z0 + 60, lower = foot ? hull(cyl(0.01, foot.d / 2).at(0, 0, z0), cyl(0.01, r).at(0, 0, z0 + foot.h)) : cyl(chamfer, r - chamfer, r).at(0, 0, z0); let s = union(lower, cyl(top - z0, r, r, 72).at(0, 0, z0 + (foot ? foot.h : chamfer) - 0.01)).at(at[0], at[1], 0);
  const lim = c.f[0] * c.rim[0] + c.f[2] * c.rim[2]; s = s.trim([-c.f[0], 0, -c.f[2]], -lim);
  if (rimRound) { const big = r + 1.5; s = s.and(ball(Math.hypot(big, 40), 96).at(c.rim[0] - c.f[0] * (40 - rimRound), c.rim[1], c.rim[2] - c.f[2] * (40 - rimRound))); }
  if (plug) s = s.add(cyl(plug.h + 0.2, plug.d / 2 - 0.5, plug.d / 2).at(at[0], at[1], z0 - plug.h)); return s.cut(ball(c.R, 72).at(...c.centre));
}
/** The same component drawn on a plane tilted `deg` (superior-lateral edge down) against the resection plane: [context, back]. */
export function tiltedBy(c, deg) { const a = deg * RAD, r = (p) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)]; return [{ ...c, rim: c.rim && r(c.rim), f: c.f && r(c.f), centre: r(c.centre) }, (s) => s.turn(0, -deg, 0)]; }
export { ball, blade, body, box, capsule, circle, cyl, flutes, hull, lathe, oval, prism, seatHole, slot, thread, union, RAD };
