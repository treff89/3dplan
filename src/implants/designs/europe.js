// Mathys Affinis Inverse, Medacta Shoulder System, and the PyroTITAN resurfacing head.
import { plugOf, tiltedBy, above, augment, ball, below, blade, box, crossHoles, cup, cyl, disc, dish, dome, flutes, goblet, hollow, hull, lathe, layered, onFace, oval, peg, prism, screw, screwHoles, shaft, silhouette, slot, thread, underCut, union } from './more.js';

export const affinis = {
  plate(c) { // 28 mm disc with a superior tab for the locking screw, raised rim, two ribbed pegs one above the other
    const r = 14, tab = hull(cyl(c.top, 5.5).at(12.4, 0, 0), box(4, 11, c.top).at(8, 0, 0)), holes = [c.holes.map((h) => (h.id === 'S' ? union(cyl(40, 2.4).at(h.x, h.y, -20), cyl(9, 3.7).at(h.x, h.y, c.top - 5.4)) : union(cyl(40, 2.5).at(h.x, h.y, -20), cyl(9, 4.4).at(h.x, h.y, c.top - 5)))), cyl(20, 2.8).at(0, 0, c.top - 12), lathe([[0, c.top - 2.6], [7, c.top - 2.6], [7, c.top - 1.8], [10.8, c.top - 1.8], [10.8, c.top + 1], [0, c.top + 1]])];
    return [{ part: 'baseplate', mat: 'polished', solid: union(disc(c.outline.map(([x, y]) => { const q = Math.hypot(x, y); return [(x / q) * r, (y / q) * r]; }), 0, c.top, { chamfer: 0.8 }), tab).cut(holes) }, { part: 'post', mat: 'ha', solid: union([6.5, -6.5].map((x) => peg(c.post.l, 6, { d2: 5.7, rings: 6, nose: 1 }).at(x, 0, 0))) }];
  },
  sphere: (c) => [{ mat: 'poly', solid: dome(c, { recess: 29.4, flat: 1, edge: 1.4, hole: 4.4 }).cut(box(13, 12, 30).at(15 - c.centre[0], 0, -30 + c.top - c.centre[2] + 0.6)) }, { mat: 'satin', solid: cyl(c.R - 6 - (c.top - c.centre[2]), 2.6).at(-c.centre[0], -c.centre[1], c.top - c.centre[2] - 2) }],
  screw: (l, d) => screw(l, d, { head: 'ball', hd: 6.8, core: 0.7 }), screwMat: () => 'gold',
  stem(c) {
    const D = c.metaD, r = c.d / 2, L = -c.tip, cem = c.stem.cemented, coat = c.tip + L * 0.34, top = goblet(c, { rim: D, wall: 9, join: c.seat[2] - 40, w: 2 * r + 1.6, mid: 0.36, pinch: 0.5 }).cut(hollow(c, D - 4, 10, { floor: D - 10 }), onFace(c, [90, 270].map((a) => box(4, 7, 3).at(D / 2 - 1, 0, -2.4).turn(0, 0, a)))), S = shaft(c.seat[2] - 39.6, c.tip, r + 0.8, r * 0.88), slotCut = [0, 180].map((a) => prism(slot(L * 0.36, r * 0.55), 5).turn(0, 90, 0).at(r * 0.86, 0, c.tip + L * 0.5).turn(0, 0, a));
    return [{ mat: 'grit', solid: underCut(c, top) }, ...(cem ? [{ mat: 'grit', solid: S.cut(slotCut) }] : [{ mat: 'grit', solid: above(S, coat) }, { mat: 'polished', solid: below(S, coat) }])];
  },
  tray: (c) => (c.trayH > 0.5 ? [{ mat: 'polished', solid: dish(c.metaD, 0, c.trayH, { round: 0.5, recess: c.metaD - 4, deep: 6 }).add(cyl(7, c.metaD / 2 - 2.6).at(0, 0, -7)) }] : []),
  liner: (c) => [{ mat: 'polished', solid: cup(c, { d: c.metaD + 0.4, z0: c.trayH, chamfer: 0.4, rimRound: 0.8, least: -99, plug: c.trayH > 0.5 ? { d: c.metaD - 4.6, h: 5.6 } : plugOf(c.metaD - 4, 10, c.metaD - 10) }) }],
};
export const medacta = {
  follows: true, // the cup is a part of its own and moves with an eccentric one
  plate(c) { // dished face with a raised lip; deep round seats that run into the centre on the two-screw sizes
    const r = c.plateD / 2, sag = 2, R = ((r - 1.6) ** 2 + sag * sag) / (2 * sag), holes = [c.holes.map((h) => union(cyl(60, 2.6).at(h.x, h.y, -30), ball(3.9, 32).at(h.x, h.y, c.top - 2.2), cyl(8, 3.9).at(h.x, h.y, c.top - 2.2))), cyl(20, 2.3).at(0, 0, c.top - 14), lathe([[0, c.top + 1], [4.4, c.top + 1], [3.4, c.top - 3.6], [0, c.top - 3.6]])], face = ball(R, 96).at(0, 0, c.top - sag + R);
    return [{ part: 'baseplate', mat: 'satin', solid: union([disc(c.outline, 0, c.top, { chamfer: 0.4, draft: 0.2 }), c.wedge ? augment(c) : null].filter(Boolean)).cut(face, holes) }, c.plate.threaded ? { part: 'post', mat: 'ti', solid: union(thread(c.post.l, c.post.d, { core: 7, pitch: 2.8, tip: 8, n: 28 }), cyl(1.4, 4.6).at(0, 0, -1)) } : { part: 'post', mat: 'ha', solid: lathe([[0, 0.3], [4, 0.3], ...Array.from({ length: 5 }, (_, i) => { const z = -2.4 - i * Math.min(2.6, (c.post.l - 4) / 5); return [[4, z], [3.55, z - 0.45], [4, z - 0.9]]; }).flat(), [4, -c.post.l + 0.8], [3.2, -c.post.l], [0, -c.post.l]]) }];
  },
  sphere: (c) => [{ mat: 'polished', solid: dome(c, { recess: c.plateD + 0.8, flat: 1.6, edge: 0.8, hole: 4.6 }) }], screw: (l, d) => screw(l, d, { head: 'ball', hd: 7, core: 0.74, pitch: 1.3 }),
  stem(c) {
    const r = c.d / 2, p = 0.85 + 0.018 * c.d, s = c.seat, D = c.metaD, L = -c.tip, J = s[2] - 9, coat = J - L * 0.27, cem = c.stem.cemented;
    const st = silhouette([[J + 9 * p, -7 * p, 12 * p, 12 * p, 3], [J, -7.6 * p, 13.5 * p, 16 * p, 3.2, 0.1], [J - 8 * p, -7.6 * p, 10.6 * p, 15.6 * p, 3, 0.1], [coat, -r - 1.3, r + 1.4, 2 * r + 2.4, 2.6], [c.tip + L * 0.3, -r, r, 2 * r, 2.4], [c.tip + 1.6 * r, -r * 0.86, r * 0.86, 1.72 * r, 2.2], [c.tip + r * 0.5, -r * 0.55, r * 0.55, 1.1 * r], [c.tip, -r * 0.12, r * 0.12, 0.24 * r]]).trim([-c.k[0], 0, -c.k[2]], 9.5);
    const lean = tiltedBy(c, 15)[1], under = onFace(c, lean(cyl(60, 60).at(0, 0, -10.9))), cupBody = onFace(c, lean(union(lathe([[0, -11], [D / 2 - 4.6, -11], [D / 2 - 2.4, -9.8], [D / 2 - 0.6, -5.4], [D / 2, 0], [D / 2 - 2.3, 0], [D / 2 - 2.5, -4.6], [D / 2 - 4.4, -8.4], [0, -8.4]], 80), cyl(7, 4.2).at(0, 0, -17.4)).cut(box(5, 5, 3).at(-D / 2 + 1, 0, -2))).at(c.q[0], c.q[1], 0)); // the cup itself is inclined: 135 degree cut, 150 degree cup, and the liner adds 5 degrees either way
    return [{ part: 'body', mat: 'satin', solid: cupBody }, { mat: cem ? 'satin' : 'porous', solid: above(st, coat).cut(under) }, { mat: cem ? 'satin' : 'ti', solid: below(st, coat) }];
  },
  tray: (c) => (c.trayH > 0.5 ? [{ mat: 'satin', solid: dish(c.metaD, 0, c.trayH, { round: 0.6, recess: c.metaD - 4.6, deep: 5 }) }] : []),
  liner(c) { const [t, back] = tiltedBy(c, 15); return [{ mat: 'poly', solid: back(cup(t, { d: c.metaD + 1.6, z0: c.trayH, chamfer: 1.4, plug: c.trayH > 0.5 ? { d: c.metaD - 5, h: 4.6 } : { shape: [[0, -8.2], [c.metaD / 2 - 4.6, -8.2], [c.metaD / 2 - 2.7, -4.6], [c.metaD / 2 - 2.5, 0.4], [0, 0.4]] }, least: -99 })) }]; },
};
export const pyrotitan = {
  head(c) { // thin black cap with a skirt, flat floor inside and a large cruciform stem half as wide as the head
    const d = c.headD, H = c.headH, R = c.R, z0 = c.q[2], a = Math.asin(Math.min(1, (d / 2 - 0.4) / R)), p = [[0, H]], skirt = H * 0.5, wall = 2.5; for (let i = 1; i <= 26; i++) p.push([R * Math.sin((a * i) / 26), H - R + R * Math.cos((a * i) / 26)]); p.push([d / 2, 0.8], [d / 2 - 0.4, 0.1], [d / 2 - 1.4, -0.1], [d / 2 - wall, 0.6], [d / 2 - wall - 2.2, skirt - 1.6], [d / 2 - wall - 4, skirt], [0, skirt]);
    const w = d / 2, tip = -H, fin = hull(box(w, 2.3, 0.1).at(0, 0, skirt + 0.5), cyl(2.3, w * 0.47, w * 0.47, 40).turn(90, 0, 0).at(0, 1.15, tip + w * 0.47)); return [{ mat: 'pyro', solid: union(lathe(p, 80), fin, fin.turn(0, 0, 90), lathe([[0, skirt + 0.5], [5, skirt + 0.5], [2.6, skirt - 3], [2.2, tip + w * 0.4], [0, tip + w * 0.3]])).at(c.q[0], c.q[1], z0) }];
  },
};
