// MoveUp isa. Shared reverse glenoid; inlay stem (round bowl in the metaphysis, octagonal polished shaft) and onlay stem (flat polygonal face, curved body)
// with its grooved tray. Shapes after the catalogue I.446 and technique I.428/I.427 figures; bowl, peg, sphere depth and holes as published or measured there.
import { plugOf, above, below, box, crossHoles, cup, cyl, dish, dome, facetShaft, flutes, goblet, hollow, layered, lathe, onFace, peg, prism, screw, screwHoles, shaft, silhouette, slot, underCut, union } from './more.js';

export const isaGlenoid = {
  plate(c) {
    const cs = !!c.central, holes = [screwHoles(c, { seat: 6.6, deep: 3, lobes: 6 }), cyl(40, cs ? 3.7 : 2.3).at(0, 0, cs ? -30 : c.top - 8), cs ? cyl(6, 4).at(0, 0, c.top - 4) : cyl(5, 3.1).at(0, 0, c.top - 2.6)], ring = lathe([[5.6, c.top - 0.25], [6.1, c.top - 0.25], [6.1, c.top + 1], [5.6, c.top + 1]]);
    return [...layered(c, holes, { chamfer: 0.9, skinT: 1.2, face: ring }), { part: 'post', mat: 'porous', solid: peg(c.post.l, c.post.d, { d2: c.post.d * (cs ? 0.9 : 0.97), bore: cs ? 7.3 : 0, nose: 0.9 }) }];
  },
  centralSeat: (c) => c.top - 3.6,
  sphere: (c) => [{ mat: 'polished', solid: dome(c, { recess: c.plateD + 0.8, hex: 3.6, edge: 0.9 }).add(lathe([[4, c.top - c.centre[2] + 0.3], [5.6, c.top - c.centre[2] + 0.3], [5.6, c.R - 5], [4, c.R - 5]]).at(-c.centre[0], -c.centre[1], 0)) }],
  screw: (l, d, kind) => (kind === 'central' ? screw(l, d, { head: 'flat', hd: 7.6, core: 0.66, pitch: 2.2 }) : screw(l, d, { head: 'lock', hd: 6, core: 0.72 })),
};
const slim = (c, r) => (c.stem.cemented ? r * 0.96 : r);
export const isaInlay = {
  ...isaGlenoid,
  stem(c) {
    const D = c.metaD, r = slim(c, c.d / 2), coat = c.tip + Math.abs(c.tip) * 0.53, cem = c.stem.cemented, frac = c.stem.variant === 'fracture', long = c.stem.variant === 'long', join = coat - 1, w = Math.min(2 * r * 1.28 + 1.5, 2 * r + 5.5);
    let top = goblet(c, { rim: D, wall: 6.5, join, w, d: w * 0.95, mid: 0.52, pinch: 0.63 }).cut(hollow(c, D - 5.5, 8.5, { floor: D - 9, bore: 11, boreH: 7 }), onFace(c, union(cyl(8, 1.6).at(9.5, 0, -13), cyl(8, 1.6).at(-9.5, 0, -13)))); if (frac) top = top.cut(box(11, 40, 17).at(1, 0, c.seat[2] - 24), crossHoles([[c.seat[2] - 6, 2.4, 14]]));
    let tail = frac ? shaft(join + 0.5, c.tip, w / 2, r) : facetShaft(join + 0.5, c.tip, w / 2 * 1.03, r * 1.04); if (!frac && !long) tail = tail.trim([-0.955, 0, 0.296], 0.296 * (c.tip + 1) - 0.955 * r * 0.28); // the long bevel at the tip
    if (frac) tail = tail.cut(crossHoles([[c.tip + 14, 4.6], [c.tip + 28, 4.6]])); if (long) tail = tail.cut(crossHoles([[c.tip + 16, 4.8], [c.tip + 38, 4.8], [c.tip + 41, 4.8], [c.tip + 44, 4.8]])); if (cem) tail = tail.cut(prism(slot(Math.abs(c.tip) * 0.42, r * 0.9), 20).turn(0, 90, 0).at(r * 0.72, 0, c.tip + Math.abs(c.tip) * 0.3), prism(slot(Math.abs(c.tip) * 0.42, r * 0.9), 20).turn(0, -90, 0).at(-r * 0.72, 0, c.tip + Math.abs(c.tip) * 0.3));
    const rim = onFace(c, lathe([[D / 2 - 2.8, -1], [D / 2, -1], [D / 2, 0], [D / 2 - 2.8, 0]])); return [{ mat: cem ? 'tin' : frac ? 'ha' : 'porous', solid: underCut(c, top, 1) }, { mat: cem ? 'tin' : 'satin', solid: rim }, { mat: cem ? 'tin' : 'satin', solid: tail }];
  },
  liner: (c) => [{ mat: 'poly', solid: cup(c, { d: c.metaD, z0: -0.05 + c.spacer, chamfer: 0.5, plug: c.spacer ? { d: c.metaD - 6.4, h: 3.8 } : plugOf(c.metaD - 5.5, 8.5, c.metaD - 9, 0.05), least: c.spacer ? -99 : 3 }) }, c.spacer ? { part: 'tray', mat: 'tin', solid: dish(c.metaD, 0, c.spacer, { round: 1, recess: c.metaD - 6, deep: 4 }).cut(lathe([[c.metaD / 2 - 0.9, c.spacer * 0.45], [c.metaD / 2 + 2, c.spacer * 0.45], [c.metaD / 2 + 2, c.spacer * 0.45 + 1.4], [c.metaD / 2 - 0.9, c.spacer * 0.45 + 1.4]])) } : null],
};
/** The onlay face: an elongated polygon with chamfered corners, lengths along the cut (x) and front to back (y). */
const facePoly = (a, b) => [[-0.5, -0.24], [-0.36, -0.42], [0.06, -0.5], [0.36, -0.42], [0.5, -0.2], [0.5, 0.2], [0.36, 0.42], [0.06, 0.5], [-0.36, 0.42], [-0.5, 0.24]].map(([x, y]) => [x * a, y * b]);
export const isaOnlay = {
  ...isaGlenoid,
  stem(c) {
    // outline and sections of size 5 as printed in US 11,141,281 (figures 9 to 12), scaled to the other sizes (the tail with its own width); the cut starts at the shaft axis and runs medially
    const p = 1 + 0.047 * ((c.d - 16) / 1.45), r = c.d / 2, L = -c.tip, A = 38 * p, B = 29 * p, half = L * 0.47, z = (f) => -L * f, Z = (z) => (z > -38.7 ? z * p : -38.7 * p + ((z + 38.7) * (L - 38.7 * p)) / 58.3);
    const rows = [[2, -0.5, 24, 27, 3], [-6.5, -6.5, 23, 28.5, 3], [-16.7, -10.2, 21.6, 28.5, 3], [-27, -11.8, 19.5, 27, 3], [-38.7, -12.2, 16, 24.5, 3], [-46, -11.8, 12.6, 23, 3], [-53.3, -11.2, 10.5, 21.5, 2.8], [-67.9, -10.3, 8.5, 18.8, 2.6], [-82.4, -9.4, 8, 16.8, 2.4], [-91, -8.2, 8, 16, 2.4]].map(([z, l, m, d, n]) => { const t = Math.max(0, Math.min(1, (z + 16.7) / -50)), f = p + (c.d / 16 - p) * t; return [Z(z), l * f, m * f, d * f, n]; }).concat([[c.tip + 2.6, -r * 0.8, r * 0.8, 1.6 * r, 2.2], [c.tip + 0.8, -r * 0.5, r * 0.5, r, 2], [c.tip, -r * 0.2, r * 0.2, 0.4 * r, 2]]);
    const bore = onFace(c, union(cyl(16, 4.6, 5.2).at(0, 0, -15), [1, -1].map((q) => prism(slot(5.6, 3.6), 9).turn(0, 0, 90).at(q * 10.2 * p, 0, -8)), box(9 * p, 1, 2).at(-13.5 * p, 0, -1))), cem = c.stem.cemented;
    const all = underCut(c, silhouette(rows), 0), slab = onFace(c, prism(facePoly(A, B), 3).at(-0.8, 0, -3)), grooves = union([-1, 0, 1].map((q) => flutes(1, r + 0.4, 0.95, 0.7, c.tip + L * 0.16, z(0.55), 180 + q * 26))), up = above(all, -half);
    return [{ mat: cem ? 'tin' : 'satin', solid: slab.trim([c.k[0], 0, c.k[2]], -1.1).cut(bore) }, { mat: cem ? 'tin' : 'porous', solid: union(underCut(c, up, 1.1), slab.trim([-c.k[0], 0, -c.k[2]], 1.1)).cut(bore) }, { mat: cem ? 'tin' : 'satin', solid: cem ? below(all, -half) : below(all, -half).cut(grooves) }];
  },
  tray(c) { const d = c.trayD, H = c.trayH, g = H > 10 ? [H * 0.3, H * 0.62] : [H * 0.45], cutRing = g.map((z) => lathe([[d / 2 - 1.1, z], [d / 2 + 2, z], [d / 2 + 2, z + 1.3], [d / 2 - 1.1, z + 1.3]])); return [{ mat: 'tin', solid: dish(d, 0, H, { round: 0.7, recess: d - 7, deep: 5 }).cut(cutRing).at(...c.q) }, { mat: 'satin', solid: cyl(12, 4.5, 5.1).at(0, 0, -12) }]; },
  liner: (c) => [{ mat: 'poly', solid: cup(c, { d: c.trayD, plug: { d: c.trayD - 7.4, h: 4.8 }, least: -99 }) }],
};
