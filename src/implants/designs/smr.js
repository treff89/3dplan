// LimaCorporate SMR: a modular humerus. Finned stem with a spigot, trumpet-shaped reverse body on it, liner in the body; the glenoid has a truncated
// oval metal back with two screws and one large ridged peg. Outlines after the dimensioned drawings of the TT and SMR technique guides.
import { above, below, blade, domed, hull, cup, cyl, disc, dish, dome, flutes, goblet, lathe, layered, onFace, oval, peg, prism, screw, screwHoles, seatHole, shaft, underCut, union, box, body } from './more.js';

/** Round metal back with a thin rim and a domed porous back, one round post and four holes (SMR Augmented 360, PRIMA). */
export function roundBack(c, { sag, Rb, seat = 7.4, rings = true }) {
  const top = c.top, holes = [screwHoles(c, { seat, deep: 2.4, d: c.screwD + 0.4 }), lathe([[0, top + 1], [4.4, top + 1], [3.8, top - 5], [0, top - 5]])], z0 = -sag - (c.wedge ? c.r * Math.tan((c.wedge.deg * Math.PI) / 180) : 0), under = domed(c, Rb, sag).trim([0, 0, -1], -(top - 1)), out = [{ part: 'baseplate', mat: 'satin', solid: disc(c.outline, top - 1.05, top, { chamfer: 0.4 }).cut(holes) }, { part: 'baseplate', mat: 'satin', solid: under.trim([0, 0, 1], top - 2.4).cut(holes) }, { part: 'baseplate', mat: 'porous', solid: under.trim([0, 0, -1], -(top - 2.4)).cut(holes) }];
  if (c.post.l) { const L = c.post.l, D = c.post.d, tip = Math.min(L * 0.42, 11); out.push({ part: 'post', mat: 'porous', solid: (rings ? peg(L - tip, D, { d2: D * 0.96, rings: Math.max(2, Math.round((L - tip) / 1.8)), nose: 0.4 }) : cyl(L - tip, D / 2).at(0, 0, tip - L)).add(cyl(1.2, D * 0.42)).cut(cyl(L * 2, 2.2).at(0, 0, -2 * L + 1)).at(0, 0, z0) }, { part: 'post', mat: 'satin', solid: lathe([[0, tip - L + 0.1], [D * 0.42, tip - L + 0.1], [D * 0.27, 0.8 - L], [D * 0.2, -L], [0, -L]]).cut(cyl(L * 2, 2.2).at(0, 0, -2 * L + 1)).at(0, 0, z0) }); }
  return out;
}
export default {
  plate(c) {
    if (c.plate.dome) return roundBack(c, { sag: c.plate.backSag, Rb: c.backR });
    const big = c.holes[0].x > 9, holes = [screwHoles(c, { seat: 7.6, deep: 3.4, d: 6.9 }), lathe([[0, c.top + 1], [4.4, c.top + 1], [3.7, c.top - 6], [0, c.top - 6]])], face = prism(oval(c.plate.sup - 5, c.plateD - 4.4, 3), 3).at(0, 0, c.top - 1.3).cut(cyl(9, 5.5).at(0, 0, c.top - 5));
    const neck = lathe([[0, 0.5], [9.5, 0.5], [8.4, -0.8], [6.8, -2.6], [6, -3.4], [0, -3.4]]), dome2 = lathe([[0, 0.3], [Math.min(c.plateD, 28) / 2 - 1.2, 0.3], [9.4, -0.9], [0, -0.9]]); const D = c.post.d, L = c.post.l + 3.4;
    const pg = peg(L * 0.72, D, { d2: D * 0.94, rings: Math.round(L * 0.72 / 1.7), nose: 0.5 }).add(lathe([[0, -L * 0.7], [D * 0.45, -L * 0.7], [D * 0.27, -L], [0, -L]])).cut(cyl(L, 2.4).at(0, 0, -L - 1)); void big;
    return [...layered(c, holes, { back: 'ha', skinT: 1.4, chamfer: 1.1, face }), { part: 'baseplate', mat: 'ha', solid: union(dome2, neck).cut(holes) }, { part: 'post', mat: 'ha', solid: pg }];
  },
  sphere(c) { const hp = /hp/.test(c.sphere.id), s = dome(c, { recess: 26, ceiling: c.top - c.centre[2] + 1.5, flat: hp ? 0 : 1, edge: 1 }), hub = lathe([[5.2, -c.R * 0.02], [8.4, -c.R * 0.02], [8.4, c.R - 5], [5.2, c.R - 5]]).at(-c.centre[0], -c.centre[1], 0); return [{ mat: hp ? 'poly' : 'polished', solid: s.cut(cyl(c.R + 2, 2.6).at(-c.centre[0], -c.centre[1], 0)) }, { mat: 'satin', solid: hub }]; },
  screw: (l, d) => screw(l, d, { head: 'ball', hd: 7.4, core: 0.62, pitch: 2.4 }),
  stem(c) { // stem frame: the body's lower face lies c.sys.above below the cut
    const J = -c.sys.above.v, D = c.d, L = J - c.tip, v = c.stem.variant, sleeve = Math.max(7.3, D * 0.46), rim = 38.6, R0 = D / 2;
    const slim = onFace(c, lathe([[0, -11.6], [8, -11.6], [12.4, -8.6], [15.6, -5.2], [17.2, -3.4], [rim / 2 - 0.2, -3], [rim / 2, 0], [0, 0]], 80).at(-1.6, 0, 0)), neck = J + 14.5, bend = [0.2, 0.5, 0.8].map((f) => cyl(0.3, sleeve + 8 * f * f).at(-1.2 * f, 0, neck + 8.5 * f)); // trumpet: round neck, steep on the lateral side, overhanging medially
    const bowl = union(hull(slim, bend[2], bend[1]), hull(bend[1], bend[0]), hull(bend[0], cyl(neck - J, sleeve).at(0, 0, J)));
    const b = bowl.cut(onFace(c, union(lathe([[0, -9.6], [7.4, -9.6], [11.6, -7], [14.6, -4], [16.6, -2.6], [17.4, 0.1], [0, 0.1]], 80).at(-1.6, 0, 0), cyl(22, 4.6).at(-6, 0, -28), [0, 90, 180, 270].map((a) => box(3, 60, 1.6).turn(0, 0, a + 45).at(-1.6, 0, -1.5)))));
    const parts = [{ part: 'body', mat: 'ha', solid: b }], spig = union(cyl(2.4, R0 * 0.62).at(0, 0, J - 1), cyl(11, 4.9, 4.7).at(0, 0, J));
    if (v === 'cemented') parts.push({ mat: 'satin', solid: spig }, { mat: 'satin', solid: shaft(J - 0.6, c.tip, R0 * 0.94, R0 * 0.55).cut(flutes(3, R0 * 0.72, 1.6, 1, c.tip + 10, J - 16, 30)) });
    else if (v === 'long') parts.push({ mat: 'satin', solid: spig }, { mat: 'grit', solid: shaft(J - 0.6, c.tip, R0 * 0.96, R0 * 0.5).cut(flutes(10, R0 * 0.78, 0.9, 0.7, c.tip + 14, J - 8)) });
    else { const fin = v === 'short' ? 0.94 : Math.min(30 / L, 0.94), z1 = J - L * fin, core = v === 'short' ? shaft(J - 0.6, c.tip, R0 * 0.86, R0 * 0.52, { dome: 0.7 }) : shaft(J - 0.6, J - L * 0.6, R0 * 0.86, R0 * 0.6, { dome: 0.05 }), fins = blade([[R0 * 0.5, J - 0.6], [R0, J - 0.6], [R0 * (v === 'short' ? 0.62 : 0.8), z1], [R0 * 0.45, z1 - 2]], 1.5).around(8, 22.5); parts.push({ mat: 'polished', solid: spig }, { mat: 'grit', solid: union(core, fins) }); if (v !== 'short') parts.push({ mat: 'polished', solid: shaft(J - L * 0.56, c.tip, R0 * 0.52, R0 * 0.46).cut(flutes(4, R0 * 0.49, 1.5, 0.9, c.tip + 6, J - L * 0.62, 45)) }); }
    return parts;
  },
  tray: (c) => (c.trayH > 0.5 ? [{ mat: 'satin', solid: dish(38.6, 0, c.trayH, { round: 0.6, recess: 34, deep: 5 }).add(cyl(5, 15.4, 16.6).at(0, 0, -5)) }] : []),
  liner(c) { const hp = /^hp/.test(c.insert.id); return [{ mat: hp ? 'polished' : 'poly', solid: cup(c, { d: hp ? Math.max(39, 2 * c.R - 1) : 39, z0: c.trayH + 0.2, chamfer: 1, plug: c.trayH > 0.5 ? { d: 33.8, h: 4.6 } : { dx: -1.6, shape: [[0, -9.7], [7.2, -9.7], [11.4, -7.1], [14.4, -4.1], [16.4, -2.7], [17.2, 0.4], [0, 0.4]] }, least: c.trayH > 0.5 ? -99 : 3 }) }]; },
};
