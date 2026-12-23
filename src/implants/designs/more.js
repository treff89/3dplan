// Features used by several designs, on top of kit.js.
import { blade, cyl, union } from './kit.js';
export * from './kit.js';
/** Fin seen from the front ([[x, z], ...] with x medial), thickness t, with holes [[x, z], ...] of diameter d. */
export function bladeHoleSet(outline, t, deg = 0, holes = [], d = 2) { const f = blade(outline, t, 0); return (holes.length ? f.cut(holes.map(([x, z]) => cyl(t + 6, d / 2, d / 2, 14).at(0, 0, -(t + 6) / 2).turn(90, 0, 0).at(x, 0, z))) : f).turn(0, 0, deg); }
/** Holes from front to back through a stem at heights z. */
export const crossHoles = (list) => union(list.map(([z, d, x = 0]) => cyl(60, d / 2, d / 2, 20).at(0, 0, -30).turn(90, 0, 0).at(x, 0, z)));
import { body, box, disc, augment, spacerDisc, prism, hull, lathe, onFace, oval, ball, RAD } from './kit.js';
/** Metal plate in two layers: machined front from `skinT` up, porous or coated back below it together with any augment. */
export function layered(c, holes, { back = 'porous', front = 'satin', skinT = 1, chamfer = 0.6, face = null, draft = 0, latMat = null } = {}) {
  let top = disc(c.outline, (latMat ? 0 : c.lat) + skinT, c.top, { chamfer, draft }); if (face) top = top.cut(face); const aug = augment(c), under = [prism(c.outline, skinT + (latMat ? 0 : c.lat)), aug];
  return [{ part: 'baseplate', mat: front, solid: top.cut(holes) }, { part: 'baseplate', mat: back, solid: union(under).cut(holes) }];
}
/** Bowl on a waisted neck: from a round rim on the resection plane down to the shaft. rim, floor: diameters of the bowl; h: height of its wall. */
export function goblet(c, { rim, wall = 5, at = c.seat, join, w, d = w, xj = 0, mid = 0.5, pinch = 0.62, n = 2, m = 56 }) {
  const t = c.tDeg, k = c.k, p = (s) => ({ x: at[0] - k[0] * s, z: at[2] - k[2] * s }), a = p(0), b = p(wall), f = mid, zq = b.z + (join - b.z) * f, wq = rim * pinch + (w - rim * pinch) * 0.35;
  return body([{ ...a, w: rim, d: rim, tilt: t }, { ...b, w: rim * 0.985, d: rim * 0.985, tilt: t }, { x: b.x * (1 - f) * 0.92 + xj * f, z: zq, w: wq, d: wq * 0.94, tilt: t * (1 - f) * 0.7, n }, { x: xj, z: join, w, d, tilt: 0, n }], { m, steps: 7 });
}
/** Hollow of such a bowl, to cut: diameter d, depth h, in the tray frame. */
export const hollow = (c, d, h, { floor = d * 0.8, bore = 0, boreH = 8 } = {}) => onFace(c, union(cyl(h + 1, floor / 2, d / 2).at(0, 0, -h), bore ? cyl(boreH, bore / 2).at(0, 0, -h - boreH + 0.5) : null));
/** Round shaft from z0 down to the tip with a domed end; r0, r1: radii at its top and just above the tip. */
export function shaft(z0, tip, r0, r1, { n = 40, dome = 1 } = {}) { const p = [[0, z0], [r0, z0], [r1, tip + r1 * dome]]; for (let i = 1; i <= 6; i++) { const a = (90 * i * RAD) / 6; p.push([r1 * Math.cos(a), tip + r1 * dome * (1 - Math.sin(a))]); } return lathe(p, n); }
/** Shaft with flat facets (octagonal for 8). */
export const facetShaft = (z0, tip, r0, r1, sides = 8, turn = 22.5) => hull(prism(Array.from({ length: sides }, (_, i) => { const a = ((360 / sides) * i + turn) * RAD; return [r0 * Math.cos(a), r0 * Math.sin(a)]; }), 0.01).at(0, 0, z0), prism(Array.from({ length: sides }, (_, i) => { const a = ((360 / sides) * i + turn) * RAD; return [r1 * Math.cos(a), r1 * Math.sin(a)]; }), 0.01).at(0, 0, tip + r1 * 0.9), ball(r1 * 0.62, 20).at(0, 0, tip + r1 * 0.62));
