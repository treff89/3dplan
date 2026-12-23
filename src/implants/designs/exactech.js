// Exactech Equinoxe: oval curved plate with six holes and a windowed bone cage above its centre; onlay adapter tray with a ball boss; platform stem with a
// grit-blasted trapezoidal body and a fluted polished tail. After the dimensioned drawings in 718-04-30.
import { above, augment, below, ball, cup, cyl, dish, dome, flutes, hull, lathe, onFace, oval, prism, screw, screwHoles, silhouette, union, underCut, box } from './more.js';

export default {
  plate(c) { // front flat; back convex (radius 47), thickest at the cage
    const o = c.plate.post.at[0], Rb = 47, zc = -2.6, holes = [screwHoles(c, { seat: 7.3, deep: 2.6, d: 5.4 }), cyl(8, 2.6).at(o, 0, c.top - 8)], slab = prism(c.outline, c.top + 6).at(0, 0, -6).and(ball(Rb, 128).at(o, 0, zc + Rb)), front = slab.trim([0, 0, 1], 1.2), back = slab.trim([0, 0, -1], -1.2), aug = augment(c);
    const cage = lathe([[2.6, 0], [4.05, 0], [3.75, -c.post.l], [2.6, -c.post.l]], 40).at(o, 0, zc).cut(cyl(40, 2.6).at(o, 0, zc - 38), [0, 1, 2, 3].flatMap((i) => Array.from({ length: 6 }, (_, j) => cyl(20, 1.2, 1.2, 14).turn(0, 90, 0).at(0, 0, -3.4 - i * 3.4).turn(0, 0, j * 60 + (i % 2) * 30).at(o, 0, zc))));
    return [{ part: 'baseplate', mat: 'satin', solid: hull(prism(c.outline, 0.01).at(0, 0, c.top - 0.7), prism(c.outline.map(([x, y]) => [x * 0.96, y * 0.95]), 0.01).at(0, 0, c.top - 0.01)).add(front.trim([0, 0, -1], -(c.top - 0.69))).cut(holes) }, { part: 'baseplate', mat: 'grit', solid: (aug ? union(back, aug) : back).cut(holes) }, { part: 'post', mat: 'grit', solid: cage }];
  },
  sphere(c) { const o = c.plate.post.at[0]; return [{ mat: 'polished', solid: dome(c, { recess: 1, flat: 1.2, edge: 2.2 }).cut(prism(oval(c.plate.sup + 1, c.plateD + 1, 3), 40).at(-c.centre[0], -c.centre[1], c.top - c.centre[2] + 0.4 - 40), cyl(c.R + 2, 2.8).at(o - c.centre[0], -c.centre[1], 0)) }]; },
  screw: (l, d) => screw(l, d, { head: 'ball', hd: 7, core: 0.66 }), screwMat: () => 'ti',
  stem(c) { // front outline from the drawing: straight lateral side, long concave medial sweep up to the 132.5 degree face
    const r = c.d / 2, p = 0.82 + 0.0165 * c.d, z0 = c.seat[2], half = z0 - Math.abs(c.tip - z0) * 0.44, face = 27 * p;
    const rows = [[z0 + 12 * p, -r - 0.4, 14 * p, 15 * p, 3.4], [z0 + 7 * p, -r - 0.5, 17 * p, 18 * p, 4, 0.1], [z0 - 11 * p, -r - 0.5, 16.6 * p, 19 * p, 4.4, 0.24], [z0 - 20 * p, -r - 0.4, 11.4 * p, 17 * p, 4, 0.22], [z0 - 34 * p, -r - 0.2, r + 1.5, 2 * r + 2, 3.2, 0.1], [half, -r, r, 2 * r], [c.tip + r * 0.6, -r * 0.98, r * 0.98, r * 1.96], [c.tip, -r * 0.62, r * 0.62, r * 1.24]];
    const all = underCut(c, silhouette(rows)), bore = onFace(c, union(ball(7.8).at(0, 0, -2.6), cyl(20, 2.4).at(0, 0, -20))), ring = onFace(c, lathe([[7.4, -1], [9.6, -1], [9.2, 0.7], [7.4, 0.7]])); void face;
    return [{ mat: 'grit', solid: above(all, half).cut(bore) }, { mat: 'polished', solid: ring }, { mat: 'polished', solid: below(all, half).cut(flutes(6, r, 1.5 + r * 0.08, 0.9 + r * 0.06, c.tip + r * 0.9, half - 5)) }];
  },
  tray(c) { const d = c.trayD, H = c.trayH; return [{ mat: 'polished', solid: dish(d, 0.8, H, { round: 1.6, recess: d - 3.6, deep: H - 3, floor: 2 }).cut(box(4, 4, 6).at(d / 2, 0, H - 2.4)).at(...c.q) }, { mat: 'polished', solid: ball(7.4).trim([0, 0, -1], -1).at(0, 0, 0).trim([0, 0, 1], -6.6) }]; },
  liner(c) { const d = Math.max(c.trayD + 4.4, 2 * Math.sqrt(Math.max(1, c.R ** 2 - (c.R - c.jump) ** 2)) + 4); return [{ mat: 'poly', solid: cup(c, { d, foot: { d: c.trayD - 0.4, h: 2.4 }, plug: { d: c.trayD - 4.2, h: Math.max(1, c.trayH - 3.2) } }) }]; },
};
