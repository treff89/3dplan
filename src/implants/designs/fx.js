// FX Solutions / FX Shoulder: dished 24 mm baseplate with a ringed post; V135 (tulip-shaped 120 mm stem with suture fin, wide cup taper) and Humelock II
// (onlay fracture platform with a small socket, distal locking holes). The one-piece cup always sits on top of the stem face.
import { above, augment, augmentSkin, below, bladeHoleSet, crossHoles, cup, cyl, disc, dome, goblet, hollow, hull, lathe, onFace, peg, prism, screw, screwHoles, shaft, slot, spacerDisc, underCut, union, ball } from './more.js';

export const fxGlenoid = {
  plate(c) { // rim 6.6 mm high, face dished to 3 mm; the holes are scalloped locking seats
    const r = c.plateD / 2, sag = 3.6, R = (r * r * 0.81 + sag * sag) / (2 * sag), dishCut = ball(R, 72).at(0, 0, c.top - sag + R), holes = [screwHoles(c, { seat: 6.6, deep: 0, lobes: 0, d: 5.2 }), c.holes.map((h) => union(cyl(9, 2.7), [0, 60, 120, 180, 240, 300].map((a) => cyl(9, 0.95, 0.95, 10).at(2.5, 0, 0).turn(0, 0, a + 30))).at(h.x, h.y, c.top - 7)), cyl(60, 2.5).at(0, 0, -40)];
    const body = disc(c.outline, 0.9, c.top, { chamfer: 0.5, draft: 0.35 }).cut(dishCut, holes), back = union(prism(c.outline, 0.95).cut([4.8, 7, 9.2].map((q) => lathe([[q, -1], [q + 0.7, -1], [q + 0.7, 0.35], [q, 0.35]]))), c.holes.map((h) => cyl(1.6, 3.6).at(h.x, h.y, -1))).cut(holes), aug = augment(c);
    return [{ part: 'baseplate', mat: 'satin', solid: body }, { part: 'baseplate', mat: aug ? 'satin' : 'ha', solid: back }, ...(aug ? [{ part: 'baseplate', mat: 'satin', solid: aug.cut(augmentSkin(c, 0.8)).cut(holes) }, { part: 'baseplate', mat: 'ha', solid: augmentSkin(c, 0.8).cut(holes) }] : []), { part: 'post', mat: 'ha', solid: union(peg(17, 7.5, { d2: 6.5, rings: 4, bore: 4.9, nose: 0.6 }), c.post.l > 18 ? peg(c.post.l - 17, 6.6, { d2: 6, rings: c.post.l > 25 ? 3 : 2, nose: 0.6 }).at(0, 0, -17) : null) }].filter(Boolean);
  },
  centralSeat: (c) => c.top - 4,
  sphere: (c) => [{ mat: 'polished', solid: dome(c, { recess: c.plateD + 0.8, edge: 0.8 }).add(cyl(c.R - 6 - (c.top - c.centre[2] - 1), 2.4).at(-c.centre[0], -c.centre[1], c.top - c.centre[2] - 1)) }],
  screw: (l, d, kind) => screw(l, d, { head: kind === 'central' ? 'flat' : 'lock', hd: kind === 'central' ? 6 : 5.6, core: 0.6, pitch: 2 }),
};
/** Square with round corners. */
const rounded = (a, b, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({ length: 5 }, (_, i) => { const t = ((q * 90 + i * 22.5) * Math.PI) / 180; return [sx * (a / 2 - r) + r * Math.cos(t), sy * (b / 2 - r) + r * Math.sin(t)]; }));
const index = (c, d) => union([-1.2, 1.2].map((q) => prism([[0, 0], [0.5, 0], [0.5, 0.6], [0, 0.6]], 8).at(d / 2 - 0.35, q, c.trayH + 1)));
export const fxV135 = {
  ...fxGlenoid,
  stem(c) {
    const D = c.metaD, r = c.d / 2, rev = /^h/.test(c.stem.id), mini = /^n/.test(c.stem.id), coat = mini ? c.tip + 21.5 : -48, neckW = Math.max(11.5, 2 * r + 1.6), cem = c.stem.cemented;
    let top = goblet(c, { rim: D, wall: 3.6, join: coat, w: neckW, d: neckW * 0.96, mid: rev ? 0.36 : 0.42, pinch: rev ? 0.5 : 0.56 });
    if (!rev) { const z = c.seat[2] + D * 0.5 * c.k[0], x = c.seat[0] - D * 0.5 * c.k[2]; // straight lateral shoulder with suture holes
      top = union(top, bladeHoleSet([[-neckW * 0.42, z - 32], [-neckW * 0.5 - 1.6, z - 22], [Math.min(x, -neckW * 0.5) - 1.8, z - 5], [x - 0.6, z - 0.9], [x + 9, z - 10]], 6)).cut(crossHoles([[z - 5, 2.8, Math.min(x, -neckW * 0.5) + 1], [z - 10, 2.8, Math.min(x, -neckW * 0.5) + 0.8], [z - 15, 2.8, -neckW * 0.5 + 0.9], [z - 10.5, 2.4, x + 5.4]]), onFace(c, prism(slot(9, 3), 60).at(0, 0, -30).turn(90, 0, 0).at(D * 0.36, 0, -7))); }
    top = top.cut(hollow(c, 24.4, 9, { floor: 22.5, bore: 8, boreH: 6 }));
    if (mini) { const w = r * 1.94, end = prism(rounded(w, w, 0.34 * w), 0.01), tail = hull(prism(rounded(neckW - 0.6, neckW - 0.6, 0.36 * neckW), 0.01).at(0, 0, coat + 0.3), end.at(0, 0, c.tip + 4), prism(rounded(w * 0.86, w * 0.86, 0.34 * w), 0.01).at(0, 0, c.tip + 1.2), prism(rounded(w * 0.6, w * 0.6, 0.28 * w), 0.01).at(0, 0, c.tip)); return [{ mat: 'ha', solid: underCut(c, top, 0.9) }, { mat: 'satin', solid: onFace(c, lathe([[12.2, -0.9], [D / 2, -0.9], [D / 2, 0], [12.2, 0]])) }, { mat: 'grit', solid: tail }]; }
    const holes = Math.abs(c.tip) > 150 ? [[c.tip + 18, 4.8], [c.tip + 34, 4.8], [c.tip + 52, 4.8]] : [[-77, 4.8], [-97, 4.8]], tail = shaft(coat + 0.3, c.tip, Math.min(neckW / 2 - 0.4, r + 0.6), r * 0.97).cut(crossHoles(holes)), ring = onFace(c, lathe([[12.2, -0.9], [D / 2, -0.9], [D / 2, 0], [12.2, 0]]));
    return [{ mat: cem ? 'grit' : 'ha', solid: underCut(c, top, 0.9) }, { mat: 'satin', solid: ring }, { mat: cem ? 'satin' : 'grit', solid: tail }];
  },
  tray: (c) => (c.trayH > 0.5 ? [{ mat: 'satin', solid: cyl(c.trayH, c.metaD / 2).add(cyl(6, 11.6, 12).at(0, 0, -6)) }] : []),
  liner: (c) => [{ mat: 'poly', solid: cup(c, { d: c.metaD - 0.5, chamfer: 0.6 }).cut(index(c, c.metaD - 0.5)) }, { mat: 'grit', solid: cyl(6.5, 11.4, 12).at(c.q[0], c.q[1], c.trayH - 6.5) }],
};
export const humelock2 = {
  ...fxGlenoid,
  stem(c) {
    const r = c.d / 2, cem = c.stem.cemented, coat = -48, w = Math.max(10.5, 2 * r + 0.6), D = 23, top = goblet(c, { rim: D, wall: 3, join: coat + 4, w: w * 1.02, mid: 0.4, pinch: 0.72 }).cut(onFace(c, cyl(14, 4.8, 5.1).at(0, 0, -13.5)), crossHoles([[c.seat[2] - 11, 6.4, c.seat[0] * 0.62], [c.seat[2] - 19, 2.4, c.seat[0] * 0.2], [c.seat[2] - 24, 2.4, 0]]));
    const long = Math.abs(c.tip) > 150, tail = shaft(coat + 4.3, c.tip, w / 2 * 1.02, r * 0.98).cut(crossHoles(long ? [[c.tip + 16, 4.8], [c.tip + 34, 4.8]] : [[-72, 5], [-93, 5], [-103, 3]])); return [{ mat: cem ? 'grit' : 'ha', solid: underCut(c, top, 0.8) }, { mat: 'satin', solid: onFace(c, lathe([[5.1, -0.8], [D / 2, -0.8], [D / 2, 0], [5.1, 0]])) }, { mat: cem ? 'satin' : 'grit', solid: tail }];
  },
  tray: (c) => (c.trayH > 0.5 ? [{ mat: 'satin', solid: cyl(c.trayH, c.metaD / 2).add(cyl(9, 4.8, 5).at(0, 0, -9)) }] : []),
  liner: (c) => [{ mat: 'poly', solid: cup(c, { d: c.metaD, chamfer: 0.6, z0: c.trayH + 1.2 }).cut(index(c, c.metaD)) }, { mat: 'satin', solid: union(cyl(1.25, c.metaD / 2 - 0.2), cyl(10, 4.7, 5).at(0, 0, -10), cyl(4, 1.4).at(7.5, 0, -4)).at(c.q[0], c.q[1], c.trayH) }],
};
