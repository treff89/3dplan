// Zimmer Biomet Comprehensive Reverse: an onlay. A 44 or 40 mm metal tray with its own taper sits on the small oblique face of a porous-coated,
// round tapered stem; a 12 degree wedge bearing snaps into the tray. Flat porous baseplate with a central boss around the 6.5 mm screw.
import { augment, blade, box, cup, cyl, disc, dish, dome, lathe, onFace, oval, prism, screw, screwHoles, silhouette, slot, spacerDisc, underCut, above, below, union, bladeHoleSet } from './more.js';

export default {
  plate(c) { // measured on the manufacturer's section: plate 4.5 mm, boss 11.3 then 9.5 mm wide and 12.5 mm deep with a wide fillet
    const L = c.plateD > 26 ? 12.5 : 9.7, a = c.plateD > 26 ? 5.65 : 5.15, holes = [screwHoles(c, { seat: 7.5, deep: 2.6, d: 5 }), cyl(60, 3.4).at(0, 0, -40), lathe([[0, c.top + 1], [5.5, c.top + 1], [4.7, -3.6], [3.4, -4.8], [0, -4.8]])];
    const boss = lathe([[0, 0.5], [a + 4.2, 0.5], [a + 3, -0.6], [a + 1.2, -1.6], [a + 0.3, -3.1], [a, -4.6], [a, -L * 0.53], [a - 0.9, -L * 0.6], [a - 0.9, -L], [0, -L]], 48);
    return [{ part: 'baseplate', mat: 'satin', solid: disc(c.outline, 1.2 + c.lat, c.top, { chamfer: 0.4 }).cut(holes) }, { part: 'baseplate', mat: 'porous', solid: union(prism(c.outline, 1.2 + c.lat), augment(c)).cut(holes) }, { part: 'post', mat: 'porous', solid: boss.cut(holes) }];
  },
  centralSeat: () => -2.6,
  sphere: (c) => [{ mat: 'polished', solid: dome(c, { recess: c.plateD + 1.2, flat: 1.5 }) }],
  screw: (l, d, kind) => screw(l, d, kind === 'central' ? { head: 'flat', hd: 8.6, core: 0.6, pitch: 2.6 } : { head: 'lock', hd: 7.2 }), screwMat: (kind) => (kind === 'central' ? 'ti' : 'blue'),
  stem(c) { // front outline measured on the dimensioned drawing (122 mm from the tip to the neck axis)
    const v = c.stem.variant, p = 1 + (c.d - 10) * 0.03, z0 = c.neck, L = c.tip, d = c.d, coat = z0 - (v === 'short' ? 21 : 13) * p, w = (f) => d * 0.5 + (7.9 * p - d * 0.5) * f;
    const rows = [[z0 + 16.5, -4.5 * p, 13 * p, 11 * p, 2.6], [z0 + 13, -8.4 * p, 16 * p, 15 * p, 3], [z0 + 3, -8.4 * p, 15.2 * p, 17 * p, 3, 0.12], [z0 - 5, -8.3 * p, 10.8 * p, 16.4 * p, 2.8, 0.1], [z0 - 13, -8 * p, 8.4 * p, 15.4 * p, 2.4], [z0 - 34, -w(0.55), w(0.45), 2 * w(0.5)], [L + 14, -d * 0.49, d * 0.49, d * 0.98], [L + d * 0.42, -d * 0.48, d * 0.48, d * 0.96], [L + d * 0.12, -d * 0.33, d * 0.33, d * 0.66], [L, -d * 0.1, d * 0.1, d * 0.2]];
    let s = underCut(c, silhouette(rows), 1.3); const bore = onFace(c, cyl(14, 4.7, 5).at(0, 0, -12.5)), face = onFace(c, prism(oval(19.6 * p, 17.5 * p, 3.6), 1.3).at(-0.3, 0, -1.3)).cut(bore), notch = box(5, 3.4, 6).at(-6.4 * p, 0, z0 + 11.5); s = s.cut(bore, notch);
    const out = [{ mat: 'porous', solid: above(s, coat) }, { mat: 'polished', solid: below(s, coat) }, { mat: 'polished', solid: face }]; if (v === 'fracture' || v === 'long') out.push({ mat: 'satin', solid: bladeHoleSet([[-7 * p, z0 + 10], [-13 * p, z0 + 7], [-13 * p, z0 - 6], [-7 * p, z0 - 11]], 2.4, 0, [[-10.6 * p, z0 + 4], [-10.6 * p, z0 - 0.5], [-10.6 * p, z0 - 5]], 2) }); return out;
  },
  tray(c) { const d = c.trayD, H = c.trayH, mini = d < 42; let s = dish(d, 0, H, { round: 3, recess: 35.6, deep: 4.4 }); if (!mini) s = s.cut([0, 180].map((a) => prism(slot(5, 2.4), 4).at(0, 0, -2).turn(90, 0, 0).at(0, -d / 2, H - 3.2).turn(0, 0, a)), [60, 120, 240, 300].map((a) => prism(slot(2.6, 2), 4).at(0, 0, -2).turn(90, 0, 0).at(0, -d / 2, H - 3.2).turn(0, 0, a)));
    const ring = lathe([[17.9, H - 0.2], [d / 2, H - 0.2], [d / 2, H + 1.3], [17.9, H + 1.3]]), tab = (a, w) => ring.and(box(w, 30, 20).at(0, d / 2, H - 5).turn(0, 0, a)); return [{ mat: 'satin', solid: union(s, mini ? tab(-90, 9) : [45, 135, 225, 315].map((a) => tab(a, 7))).at(...c.q) }, { mat: 'satin', solid: cyl(10.5, 4.6, 4.9).at(0, 0, -10.5) }]; },
  liner: (c) => [{ mat: 'poly', solid: cup(c, { d: c.trayD, plug: { d: 35, h: 4.2 } }) }],
};
