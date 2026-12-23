// Zimmer Trabecular Metal Reverse: base plate with a tantalum pad and peg and a tall hollow taper boss holding two screws; one-piece stem with its own
// round cup on a dark porous cone, a small suture fin and a slotted smooth shaft.
import { bladeHoleSet, box, cup, cyl, disc, dish, dome, goblet, hollow, lathe, onFace, peg, prism, screw, screwHoles, shaft, slot, underCut, union, ball } from './more.js';

export default {
  plate(c) {
    const pad = 2.5, flange = 4.5, holes = [screwHoles({ ...c, top: flange + 1.6 }, { seat: 6.6, deep: 2.2, d: 5.2 })], boss = lathe([[8.6, flange - 0.5], [11.2, flange - 0.5], [10.7, c.top], [8.6, c.top]], 64), floor = cyl(1.7, 10.8).at(0, 0, flange - 0.1).cut(holes);
    return [{ part: 'baseplate', mat: 'tm', solid: cyl(pad, c.plateD / 2).cut(holes) }, { part: 'baseplate', mat: 'polished', solid: union(disc(c.outline, pad, flange, { chamfer: 0.4 }).cut(holes, [0, 90, 180, 270].map((a) => box(3, 3, 5).at(c.plateD / 2 + 0.4, 0, pad).turn(0, 0, a + 45))), boss, floor) }, { part: 'post', mat: 'tm', solid: union(cyl(c.post.l - c.post.d / 2 + 0.5, c.post.d / 2).at(0, 0, -(c.post.l - c.post.d / 2)), ball(c.post.d / 2).at(0, 0, -(c.post.l - c.post.d / 2))) }];
  },
  sphere: (c) => [{ mat: 'polished', solid: dome(c, { recess: 22.8, ceiling: c.top - c.centre[2] + 0.8, edge: 1.6, flat: Math.max(1, c.centre[2] - 5.2) }) }],
  screw: (l, d) => screw(l, d, { head: 'ball', hd: 6.4, core: 0.74, pitch: 1.2 }),
  stem(c) {
    const D = c.metaD, r = c.d / 2, coat = -46, w = Math.max(13.5, 2 * r + 2.4), top = goblet(c, { rim: D, wall: 3.2, join: coat, w, mid: 0.3, pinch: 0.52 }), rim = onFace(c, lathe([[D / 2 - 2, -4.6], [D / 2 - 0.2, -4.6], [D / 2, -3.4], [D / 2 - 0.9, -3], [D / 2 - 0.9, -2.1], [D / 2, -1.7], [D / 2, 0], [D / 2 - 2, 0]], 72)), z = c.seat[2];
    const fin = bladeHoleSet([[-4, z - 2], [-12, z - 1], [-12.5, z - 10], [-5, z - 22]], 3.2, 0, [[-10, z - 5], [-9.4, z - 10]], 2.2), S = shaft(coat + 0.3, c.tip, r, r, { dome: 0.8 }).cut(prism(slot(Math.abs(c.tip - coat) * 0.72, r * 0.62), 6).turn(0, 90, 0).at(r * 0.72, 0, (c.tip + coat) / 2 + 2));
    return [{ mat: 'tm', solid: union(underCut(c, top, 4), fin).cut(hollow(c, D - 4, 7.5, { floor: D - 8, bore: 10, boreH: 5 })) }, { mat: 'polished', solid: rim }, { mat: 'satin', solid: S }];
  },
  tray: (c) => (c.trayH > 0.5 ? [{ mat: 'polished', solid: dish(c.metaD, 0, c.trayH, { round: 0.6, recess: c.metaD - 4, deep: 6 }).add(cyl(6, c.metaD / 2 - 3.4, c.metaD / 2 - 2.4).at(0, 0, -6)) }] : []),
  liner: (c) => [{ mat: 'poly', solid: cup(c, { d: c.metaD + 0.6, z0: c.trayH, chamfer: 0.8, plug: { d: c.metaD - 5, h: 5.5 } }) }],
};
