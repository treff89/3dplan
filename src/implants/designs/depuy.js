// DePuy Synthes Delta Xtend (metaglene, modular HA stem with epiphysis, polished monobloc stem, polyethylene cup) and Global Unite with its porous
// reverse fracture epiphysis. After the section and dimensioned drawings of the Delta Xtend technique (0612-53-505) and the Unite brochure.
import { plugOf, above, augment, ball, below, bladeHoleSet, crossHoles, cup, cyl, disc, dish, dome, flutes, goblet, hollow, hull, lathe, onFace, oval, peg, prism, screw, screwHoles, shaft, silhouette, slot, spacerDisc, underCut, union, blade, box } from './more.js';

export const xtendGlenoid = {
  plate(c) { // flat front, gently convex back, 6.9 mm at the rim and 9 mm at the peg
    const holes = [screwHoles(c, { seat: 7.6, deep: 3.4 }), cyl(5, 3.4, 3.4, 6).at(0, 0, c.top - 3.6), cyl(60, 1.9).at(0, 0, -40)], front = disc(c.outline, 0.8 + c.lat, c.top, { chamfer: 0.5 }), r = c.plateD / 2, Rb = (r * r + 2.1 * 2.1) / 4.2, aug = augment(c), back = aug ? union(prism(c.outline, 0.8 + c.lat), aug) : union(prism(c.outline, 0.8 + c.lat), ball(Rb, 128).at(0, 0, Rb - 2.1).trim([0, 0, -1], -0.1));
    const cs = c.plate.post.type === 'screw', L = c.post.l || 0; return [{ part: 'baseplate', mat: 'satin', solid: front.cut(holes) }, { part: 'baseplate', mat: 'ha', solid: back.cut(holes) }, L ? { part: 'post', mat: 'ha', solid: union(lathe([[0, 0], [6.4, 0], [5, -1.6], [4.05, -3.6], [0, -3.6]]), lathe([[0, 0], [4.05, 0], [4.05, -L * 0.45], ...[0, 1, 2, 3, 4].flatMap((i) => [[4.05, -L * 0.45 - i * 1.5], [3.6, -L * 0.45 - i * 1.5 - 0.5], [4.05, -L * 0.45 - i * 1.5 - 1]]).filter((p) => -p[1] < L - 1), [4.05, -L + 0.8], [3.4, -L], [0, -L]])).cut(cyl(L + 4, 1.9).at(0, 0, -L - 2)) } : null].filter(Boolean).map((p) => (cs ? p : p));
  },
  sphere: (c) => [{ mat: 'polished', solid: dome(c, { recess: c.plateD + 0.7, flat: 1.4, edge: 0.9, hole: 3.4 }) }, { mat: 'satin', solid: cyl(c.R - 5 - (c.top - c.centre[2]), 1.7).at(-c.centre[0], -c.centre[1], c.top - c.centre[2]) }],
  screw: (l, d, kind) => screw(l, d, { head: 'ball', hd: 7.2, core: kind === 'central' ? 0.62 : 0.66, pitch: 1.9 }), screwMat: () => 'polished',
};
export const xtend = {
  ...xtendGlenoid, follows: true, // the epiphysis is a part of its own and may be eccentric
  stem(c) {
    const r = c.d / 2, mono = c.stem.cemented, D = c.metaD, s = c.seat;
    if (mono) { const J = s[2] - 22, w = 2 * r * 0.95, bowl = goblet(c, { rim: D, wall: 8, join: J - 14, w: w + 1.2, mid: 0.36, pinch: 0.42 }).cut(hollow(c, D - 3.6, 9, { floor: D - 8 })), fin = bladeHoleSet([[-w * 0.4, J + 6], [-w * 0.5 - 6.5, J + 8], [-w * 0.5 - 5, J - 6], [-w * 0.5 - 0.6, J - 22], [0, J - 22]], 2, 0, [[-w * 0.5 - 3.6, J + 3.4], [-w * 0.5 - 3, J - 2], [-w * 0.5 - 2.4, J - 7.4]], 2.2); return [{ mat: 'polished', solid: union(underCut(c, bowl), fin) }, { mat: 'polished', solid: shaft(J - 13.7, c.tip, w / 2 + 0.6, r * 0.8).cut(flutes(4, r * 0.95, 1.4, 0.6, c.tip + 10, J - 34, 45)) }]; }
    const J = s[2] - 14.5, p = 0.9 + 0.035 * (c.d - 10), neck = J - 28, coat = J - Math.abs(c.tip - J) * 0.4; // flat top at J; the epiphysis sits on it
    const off = (s) => s.at(c.q[0], c.q[1], 0), bowl = hull(onFace(c, off(cyl(7, D / 2 - 1.2, D / 2).at(0, 0, -7))), prism(oval(19, 17, 2.4), 0.5).at(1.5, 0, J)).cut(onFace(c, off(cyl(10, (D - 8) / 2, (D - 3.6) / 2).at(0, 0, -9))), onFace(c, cyl(5, 3.5).at(0, 0, -13.5)), onFace(c, [0, 180].map((a) => off(box(3, 5, 3).at(D / 2 - 1, 0, -2).turn(0, 0, a + 90))))), ring = onFace(c, off(lathe([[D / 2 - 2, -1.6], [D / 2, -1.6], [D / 2, 0], [D / 2 - 2, 0]], 72)));
    const st = silhouette([[J, -6.6 * p, 13.6 * p, 15 * p, 3], [J - 4, -6.5 * p, 12.2 * p, 14.8 * p, 2.8], [J - 12, -6.3 * p, 8.8 * p, 13.8 * p, 2.5], [neck, -6 * p, 6.1 * p, 12.4 * p, 2.2], [coat, -r * 1.06, r * 1.06, 2.12 * r], [c.tip + r, -r * 0.84, r * 0.84, 1.68 * r], [c.tip + r * 0.35, -r * 0.62, r * 0.62, 1.24 * r], [c.tip, -r * 0.2, r * 0.2, 0.4 * r]]), fins = [90, 180, 270].map((a) => blade([[2, J - 1], [8.6 * p, J - 1], [7.4 * p, J - 18], [4, J - 24]], 1.6, a));
    return [{ part: 'body', mat: 'ha', solid: underCut(c, bowl, 1.5) }, { part: 'body', mat: 'polished', solid: ring }, { mat: 'ha', solid: union(above(st, coat), fins, cyl(1.6, 1.8).at(-4 * p, 0, J - 0.4)) }, { mat: 'polished', solid: below(st, coat).cut(flutes(6, r * 0.98, 1.5, 0.75, c.tip + r + 2, coat - 5)) }];
  },
  tray: (c) => (c.trayH > 0.5 ? [{ mat: 'satin', solid: dish(c.metaD - 0.6, 0.8, c.trayH, { round: 0.6, recess: c.metaD - 6, deep: 5 }).add(cyl(7, c.metaD / 2 - 3.4).at(0, 0, -6)) }] : []),
  liner(c) { const d = Math.max(c.metaD, 2 * Math.sqrt(c.R ** 2 - (c.R - c.jump) ** 2) + 3.4); return [{ mat: 'poly', solid: cup(c, { d, z0: c.trayH + 0.8, chamfer: 0.9, rimRound: 1.8, plug: c.trayH > 0.5 ? { d: c.metaD - 6.4, h: 5.6 } : plugOf(c.metaD - 3.6, 9, c.metaD - 8, -0.8, 0.3), least: -99 }) }]; },
};
export const unite = {
  ...xtendGlenoid, liner: xtend.liner, tray: xtend.tray,
  stem(c) { // stem with an inverted trapezoid, beaded; epiphysis with a collar of twelve suture holes
    const r = c.d / 2, D = c.metaD, J = c.seat[2] - 17, L = J - c.tip, h = Math.min(33, L * 0.5), w = 0.5 * c.d + 5.2, ring = lathe([[D / 2 - 3, -3], [D / 2 + 3.5, -3], [D / 2 + 3.5, 0], [D / 2 - 3, 0]], 72).cut(Array.from({ length: 12 }, (_, i) => cyl(8, 1).at(D / 2 + 1.7, 0, -5).turn(0, 0, i * 30 + 15)));
    const bowl = hull(onFace(c, cyl(4, D / 2 - 1, D / 2).at(0, 0, -5)), cyl(0.5, 10.5).at(1, 0, J)).cut(hollow(c, D - 3.6, 9, { floor: D - 8 }), [0, 1, 2, 3, 4, 5].map((i) => onFace(c, prism(slot(5, 3.4), 14).turn(0, 90, 0).at(D / 2 - 7, 0, -7).turn(0, 0, i * 60 + 30))));
    const top = hull(prism(oval(2 * w, 1.72 * w, 5), 0.1).at(0, 0, J - 0.1), prism(oval(2 * r + 1.6, 2 * r + 1, 3), 0.1).at(0, 0, J - h)); return [{ part: 'body', mat: 'porous', solid: underCut(c, bowl, 2.8) }, { part: 'body', mat: 'polished', solid: onFace(c, ring) }, { part: 'body', mat: 'satin', solid: cyl(7, 4.6).at(0, 0, J - 1) }, { mat: 'porous', solid: union(top, cyl(1.4, 2).at(-w * 0.55, 0, J - 0.1)) }, { mat: 'satin', solid: shaft(J - h + 0.3, c.tip, r + 0.4, r * 0.96).cut(flutes(4, r, 1.7, 0.9, c.tip + r + 2, J - h - 6, 45)) }];
  },
};
