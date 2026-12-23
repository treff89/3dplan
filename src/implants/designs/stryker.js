// Tornier / Stryker. Perform Reversed glenoid (smooth taper rim over an open porous titanium lattice, 11 mm boss), Aequalis Reversed II glenoid, Perform humeral
// stem (collar with bowl, half-bowl porous metaphysis, medial fin; sections after US 12,370,051), Ascend Flex (curved short stem, onlay tray, pyrocarbon head).
import { above, augment, below, ball, blade, box, cup, cyl, disc, dish, dome, flutes, goblet, hollow, hull, lathe, layered, onFace, oval, peg, prism, screw, screwHoles, shaft, silhouette, slot, spacerDisc, thread, underCut, union } from './more.js';

const pegSlots = (c) => [35, 215].map((a) => prism(slot(4.4, 2.2), 4).turn(0, 0, 90).at(c.plateD * 0.35, 0, c.top - 2.4).turn(0, 0, a));
const performScrew = (l, d, kind) => (kind === 'central' ? union(thread(l - 8, d, { core: d * 0.62, pitch: 2.4 }).at(0, 0, -8), cyl(8.3, d * 0.36).at(0, 0, -8.2), cyl(3, d * 0.42).at(0, 0, -0.6)).cut(cyl(4, 1.9, 1.9, 6).at(0, 0, -1)) : screw(l, d, { head: 'ball', hd: 6.6, core: 0.68 }));
export const performGlenoid = {
  plate(c) {
    const taper = 12.5, z0 = 1.5 + c.lat, holes = [screwHoles(c, { seat: 7, deep: 2.6, d: 5.5 }), cyl(60, 3.3).at(0, 0, -40)], rim = lathe([[0, z0], [taper, z0], [taper - 0.35, c.top - 0.6], [taper - 0.9, c.top], [10.2, c.top], [10, c.top - 0.5], [0, c.top - 0.5]], 72).cut(holes, pegSlots(c)), aug = augment(c), lock = c.holes.filter((h) => h.id === 'S' || h.id === 'I').map((h) => lathe([[2.75, c.top - 3.2], [3.4, c.top - 3.2], [3.4, c.top - 0.7], [2.75, c.top - 0.7]], 28).at(h.x, h.y, 0));
    const ph = c.post.l > 0 && !c.central ? c.post.l : 0, boss = lathe([[0, 0.3], [5.9, 0.3], [5.5, -1], [5.2, -8.4], [0, -8.4]]), nose = lathe([[0, -8.4], [4.6, -8.4], [4.3, -10], [0, -10]]); return [{ part: 'baseplate', mat: 'satin', solid: rim }, { part: 'baseplate', mat: 'gold', solid: union(lock) }, { part: 'baseplate', mat: 'porous', solid: union(prism(c.outline, z0), aug).cut(holes) }, { part: 'post', mat: 'porous', solid: boss.cut(cyl(20, 3.2).at(0, 0, -15)) }, { part: 'post', mat: 'satin', solid: nose.cut(cyl(20, 3.2).at(0, 0, -20)) }, ph ? { part: 'post', mat: 'porous', solid: cyl(ph, 4).at(0, 0, -10 - ph) } : null].filter(Boolean);
  },
  sphere: (c) => [{ mat: 'polished', solid: dome(c, { recess: 25.6, flat: 1.4, edge: 1.1, hex: 3.6 }) }], centralSeat: (c) => c.top - 1.4, screw: performScrew, screwMat: (k) => (k === 'central' ? 'blue' : 'ti'),
};
export const aequalis = {
  plate: (c) => [...layered(c, [screwHoles(c, { seat: 7, deep: 2.8 }), cyl(12, 3).at(0, 0, c.top - 9), pegSlots(c)], { back: 'grit', chamfer: 0.7 }), { part: 'post', mat: 'grit', solid: peg(c.post.l, c.post.d, { rings: 9, nose: 1.4 }) }],
  sphere: (c) => [{ mat: 'polished', solid: dome(c, { recess: c.plateD + 0.6, flat: 1, hex: 3.6 }) }], screw: (l, d) => screw(l, d, { head: 'ball', hd: 6.4, core: 0.66 }),
};
export const perform = {
  stem(c) {
    const D = c.prox || 38, r = c.d / 2, L = -c.tip, long = c.stem.variant !== 'short', s = c.seat, q = D / 38, zl = s[2] - 14 * q, a = D * 0.185, mid = c.tip + L * 0.42;
    // half-bowl under the collar: hull of the collar and the waist, flat laterally
    const waist = prism(oval(2.35 * a, 2.1 * a, 2.8), 0.5).at(0.6, 0, zl - 6 * q), bowl = hull(onFace(c, cyl(4.5, D / 2 - 0.8, D / 2).at(0, 0, -5.7)), waist).trim([1, 0, 0], -a - 1.7), grooves = [1, -1].map((e) => onFace(c, box(D * 1.2, 3, 2.2).at(2, e * (D * 0.42), -11.5 * q)));
    const shaftBody = silhouette([[zl + 1, -a - 1.6, a + 1.6, 2.1 * a, 2.8], [zl - 6 * q, -a - 0.9, a + 1.1, 2.05 * a, 2.7], [mid + L * 0.1, -a * 0.35 - r * 0.72, a * 0.3 + r * 0.72, a * 0.7 + r * 1.35, 3], [mid - L * 0.12, -r * 1.06, r * 1.06, 2.12 * r, 2.2], [c.tip + r, -r, r, 2 * r], [c.tip + r * 0.4, -r * 0.8, r * 0.8, 1.6 * r], [c.tip, -r * 0.25, r * 0.25, r * 0.5]]), fin = blade([[a * 0.5, zl], [a + 6.5 * q, zl + 2], [a + 3 * q, zl - 9 * q], [r + 0.4, mid - 2], [r * 0.5, mid - 2]], 1.6), tail = long ? shaftBody.cut(flutes(4, r * 1.05, 1.4, 0.8, c.tip + r + 3, c.tip + L * 0.45, 45)) : shaftBody;
    const well = onFace(c, union(cyl(5, D * 0.33, D * 0.36).at(0, 0, -3.4), cyl(14, 4).at(0, 0, -14), [1, -1].map((e) => prism(slot(8, 3), 9).turn(0, 0, 90).at(e * 8.5, 0, -10)))), ring = onFace(c, cyl(1.5, D / 2).at(0, 0, -1.5));
    return [{ mat: 'porous', solid: underCut(c, bowl, 1.4).cut(well, grooves) }, { mat: 'satin', solid: ring.cut(well, onFace(c, union([0, 90, 180, 270].map((e) => box(4, 6, 3).at(D * 0.36, 0, -1.5).turn(0, 0, e))))) }, { mat: 'grit', solid: union(tail, fin) }];
  },
  tray: (c) => (c.trayH > 0.5 ? [{ mat: 'satin', solid: dish(c.prox || c.metaD, 0, c.trayH, { round: 1, recess: (c.prox || c.metaD) * 0.72, deep: 3.4 }).add(cyl(4, 4)) }] : []),
  liner(c) { const d = Math.max(2 * Math.sqrt(c.R ** 2 - (c.R - c.jump) ** 2) + 4.2, c.prox || 34), b = Math.min(d - 2.5, (c.prox || 38) - 1); return [{ mat: 'poly', solid: cup(c, { d, foot: { d: b, h: 7 }, plug: { d: (c.prox || 38) * 0.66, h: 3.2 } }) }]; },
};
const bananaFace = (a, b) => [[-0.5, -0.27], [-0.4, -0.42], [-0.15, -0.5], [0.2, -0.46], [0.43, -0.32], [0.5, -0.12], [0.5, 0.12], [0.43, 0.32], [0.2, 0.46], [-0.15, 0.5], [-0.4, 0.42], [-0.5, 0.27]].map(([x, y]) => [x * a, y * b]);
export const flexStem = {
  stem(c) { // no collar, no fins; coated upper 40 %, flat facets front and back, blunt round tip
    const r = c.d / 2, L = -c.tip, p = 0.86 + 0.02 * (c.d - 7), s = c.seat, long = L > 96, z = (f) => -L * f, A = 34 * p, B = 22 * p, w = r * (long ? 1 : 1.12);
    const rows = [[s[2] + 18 * p, -9 * p, 20 * p, 15 * p, 2.8], [s[2] + 8 * p, -10.6 * p, 21 * p, 20.5 * p, 2.9], [s[2] - 4 * p, -10.8 * p, 21 * p, 21.5 * p, 2.8], [s[2] - 13 * p, -10.2 * p, 14 * p, 20 * p, 2.6], [z(0.46), -9 * p, 8.2 * p, 17 * p, 2.5], [z(0.62), -r - 2, r + 1.4, 2 * r + 3, 2.6], [z(0.8), -w - 0.9, w - 0.3, 2 * w, 2.6], [c.tip + w * 0.8, -w * 0.95 - 0.8, w * 0.95 - 0.8, 1.8 * w, 2.4], [c.tip + w * 0.2, -w * 0.62 - 0.8, w * 0.62 - 0.8, 1.2 * w], [c.tip, -w * 0.25 - 0.8, w * 0.25 - 0.8, 0.5 * w]];
    let all = underCut(c, silhouette(rows)); const tiltF = Math.atan((9 * p - w * 0.84) / (L * 0.5)) / (Math.PI / 180), f = [1, -1].map((e) => box(60, 20, L * 0.75).at(0, e * 10, 0).turn(-e * tiltF, 0, 0).at(0, e * w * 0.84, c.tip)); const groove = [1, -1].map((e) => onFace(c, box(60, 2.4, 1.6).at(0, e * B * 0.5, -17 * p)));
    const bore = onFace(c, union(cyl(15, 4.4, 5).at(0, 0, -14.5), [1, -1].map((e) => prism([[0, -3.4], [3.6, 0], [0, 3.4]], 8).scale(1.1).at(e > 0 ? 8.6 * p : -12.6 * p, 0, -7)))), coat = [-0.42, 0, 0.907], zc = z(0.42) * 0.907;
    all = all.cut(f); const plate = onFace(c, prism(bananaFace(A, B), 1).at(-0.4, 0, -1)).and(all).cut(bore), low = underCut(c, all, 1).cut(bore); const cem = c.stem.cemented;
    return [{ mat: 'satin', solid: plate }, { mat: cem ? 'satin' : 'porous', solid: low.cut(groove).trim(coat, zc) }, { mat: cem ? 'polished' : 'grit', solid: low.trim(coat.map((v) => -v), -zc) }];
  },
  tray(c) { const d = c.trayD, H = c.trayH, holes = Array.from({ length: 6 }, (_, i) => cyl(4, 0.9, 0.9, 12).turn(0, 90, 0).at(d / 2 - 2, 0, H - 2.8).turn(0, 0, i * 60 + 15)); return [{ mat: 'polished', solid: dish(d, 0, H, { round: 1.2, recess: d - 4.6, deep: 3.6 }).cut(holes).at(...c.q) }, { mat: 'polished', solid: cyl(13, 4.2, 5).at(0, 0, -13) }]; },
  liner: (c) => [{ mat: 'poly', solid: cup(c, { d: c.trayD - 0.6, plug: { d: c.trayD - 5, h: 3.4 } }) }],
  head(c) { // black dome with a rolled edge on a bright cobalt chrome plate and tapered peg
    const d = c.headD, H = c.headH, R = c.R, z0 = c.q[2], p = [[0, H]]; const a = Math.asin(Math.min(1, (d / 2 - 0.6) / R)); for (let i = 1; i <= 26; i++) p.push([R * Math.sin((a * i) / 26), H - R + R * Math.cos((a * i) / 26)]); p.push([d / 2, 1.6], [d / 2 - 0.4, 0.9], [d / 2 - 1.4, 0.6], [0, 0.6]);
    return [{ mat: 'pyro', solid: lathe(p, 80).at(c.q[0], c.q[1], z0) }, { mat: 'polished', solid: lathe([[0, 0], [d * 0.435 - 0.3, 0], [d * 0.435, 0.3], [d * 0.435, 1.4], [0, 1.4]], 72).at(c.q[0], c.q[1], z0) }, { mat: 'polished', solid: cyl(d * 0.27, d * 0.088, d * 0.1).at(0, 0, z0 - d * 0.27) }];
  },
};
