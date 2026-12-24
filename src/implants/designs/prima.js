// Lima PRIMA. Humeral side after US 12,245,946 (figures 3 and 19): cup with a rough porous wall carried by four struts with open windows between them, tapered smooth
// shaft with one groove; a metal tray whose dome sits in the cup and whose flange rests on its rim; insert with a central spigot. Metal insert after the maker's pictures: dish 44 mm wide
// standing clear of the collar, boss of 28 mm, slim pin.
// Glenoid side after the technique guide B-1974-23-012-1 (annexes 1 to 3): drum with a sloping edge, four lugs between the screw holes, porous dome, smooth rings round the holes,
// porous peg (one piece, or on a taper; the two long pegs are stepped); sphere on a stout connector, metal or polyethylene.
import { above, ball, below, blade, box, cup, cyl, dome, domed, hull, lathe, onFace, screw, screwHoles, silhouette, slot, prism, underCut, union } from './more.js';

export default {
  plate(c) {
    const T = c.top, r = c.r, k = r / 12.5, sag = c.plate.backSag, z0 = -sag - (c.wedge ? r * Math.tan((c.wedge.deg * Math.PI) / 180) : 0), lug = T + c.plate.lug, spin = c.holes.length ? (Math.atan2(c.holes[0].y, c.holes[0].x) * 180) / Math.PI : 0;
    const drum = union(domed(c, c.backR, sag), cyl(T, r, r, 96)).and(lathe([[0, -60], [r, -60], [r, T - 1.1], [r - 0.5 * k, T], [0, T]], 96)), crown = lathe([[8.6 * k, T - 0.6], [r - 0.45 * k, T - 0.6], [r - 0.5 * k, T], [9.6 * k, lug], [8.1 * k, lug], [8.1 * k, T + 1.2]], 96).cut([0, 90, 180, 270].map((a) => union(box(30, 8.2 * k, 30).at(15, 0, T + 1.6), cyl(30, 4.1 * k).turn(0, 90, 0).at(0, 0, T + 4.1 * k)).turn(0, 0, a + spin)));
    const open = union(lathe([[0, T + 1], [4.7, T + 1], [4.2, T - 3.4], [2.9, T - 4], [2.9, -80], [0, -80]], 48), screwHoles(c, { seat: 6.8, deep: 2.6, d: c.screwD + 1.2 })), all = drum.cut(open), skin = union(domed(c, c.backR, sag).at(0, 0, 0.9), cyl(T + 2, r + 1).at(0, 0, 1)), rings = union(c.holes.map((h) => cyl(80, 4.3).at(h.x, h.y, -79)), cyl(80, c.post.d / 2 + 1).at(0, 0, -79)), rim = lathe([[r - 1.1, -80], [r + 1, -80], [r + 1, 80], [r - 1.1, 80]], 96);
    const back = all.cut(skin).cut(rings, rim), out = [{ part: 'baseplate', mat: 'satin', solid: union(all.cut(back), crown) }, { part: 'baseplate', mat: 'porous', solid: back }], L = c.post.l, d = c.post.d / 2, tip = { 12: 4.7, 17: 4.45 }[L] || (L < 11 ? 4.1 : 4.35), long = L > 20, q = long ? [[d, -0.46 * L], [tip + 0.25, -0.61 * L]] : [];
    if (L) out.push({ part: 'post', mat: 'porous', solid: lathe([[0, 1.6], [d - 0.1, 1.6], [d, 0], ...q, [tip + 0.2, 1.1 - L], [tip - 0.6, -L], [0, -L]], 48).cut(long ? [] : cyl(80, 2.9).at(0, 0, -78)).at(0, 0, z0) });
    return out;
  },
  centralSeat: (c) => c.top - 4,
  sphere(c) { // the shell covers the lugs; the connector's taper goes into the middle of the plate
    const z = -c.centre[2], up = Math.min(c.R - 4.5, z + c.top + (c.plate.lug || 4) + 0.7), poly = c.sphere.poly, at = (s) => s.at(-c.centre[0], -c.centre[1], 0);
    return [{ mat: poly ? 'poly' : 'polished', solid: dome(c, { recess: c.plateD + 1, ceiling: up, flat: 1, edge: 1, hole: 5 }) }, { mat: 'polished', solid: at(lathe([[2.4, z + c.top - 3], [4.1, z + c.top - 3], [4.6, z + c.top + 0.6], [7.2, z + c.top + 0.9], [7.6, up + 0.2], [2.4, up + 0.2]], 48)) }];
  },
  screw: (l, d, kind) => screw(l, d, kind === 'central' ? { head: 'flat', hd: 8, core: 0.6, pitch: 2.6 } : { head: 'ball', hd: 6.8, core: 0.66 }),
  stem(c) { // numbers from stem 3: cup 34 mm outside, 67.4 mm from the middle of the cup to the tip; z from the point where the stem axis meets the cut
    const p = (c.prox || 32) / 32, D = 34 * p, s = c.seat, L = c.tip, X = (x) => s[0] + (x - 10.7) * p, q = -L / 78.4, Z = (z) => z * (z > -30 ? p : p + (q - p) * Math.min(1, (-30 - z) / 20));
    const rows = [[-3, -6, 9, 15, 2.6], [-9, -7.2, 13, 19, 2.6], [-14.9, -8, 15, 20.5, 2.6], [-24.6, -8.6, 13.6, 19.5, 2.6], [-29.8, -8, 9.1, 17.6, 2.5], [-32.9, -7.7, 6.9, 16, 2.4], [-44.7, -6.45, 6.05, 13, 2.2], [-56, -5.3, 5.2, 10.8], [-62.7, -4.65, 4.7, 9.5]].map(([z, l, m, d, n = 2]) => [Z(z), l * p, m * p, d * p, n]);
    const tip = [[-74.6, 3.75], [-76.2, 2.95], [-77.6, 1.75], [-78.4, 0.35]].map(([z, r]) => [L + (z + 78.4) * p, -r * p, r * p, 2 * r * p]), solid = underCut(c, silhouette([...rows, ...tip]), 7.4 * p), g0 = Z(-63.4);
    const windows = [42, 138, -42, -138].map((a) => { const m = Math.abs(a) < 90 ? 1 : 0; return hull(ball(4.6 * p, 24).at((m ? 13 : 11) * p, 0, Z(m ? -22 : -17)), ball(3.4 * p, 24).at(10 * p, 0, Z(-30)), ball(0.8, 12).at(6.6 * p, 0, Z(-50))).turn(0, 0, a); }), bowl = onFace(c, union(cyl(9 * p, 14.4 * p, 15.2 * p, 72).at(0, 0, -8.6 * p), ball(15.6 * p, 64).trim([0, 0, 1], -20).at(0, 0, 1.6 * p).trim([0, 0, -1], 6 * p), cyl(12, 3).at(0, 0, -24 * p)));
    const ring = (r0, r1, z0, z1, r2 = r1) => onFace(c, lathe([[r0, z0], [r1, z0], [r2, z1], [r0 + 0.4, z1]], 80)), R = D / 2, groove = lathe([[r3(p), g0 + 0.5], [9, g0 + 0.5], [9, g0 - 0.5], [r3(p), g0 - 0.5]], 40);
    const body = solid.cut(windows, bowl), split = Z(-52);
    return [{ mat: 'porous', solid: ring(R - 2.2, R - 0.5, -7 * p, -1, R) }, { mat: 'satin', solid: union(ring(R - 2.2, R + 0.1, -1, 0.5), ring(R - 3, R - 0.9, -8 * p, -7 * p)) }, { mat: 'grit', solid: above(body, split) }, { mat: 'polished', solid: below(body, split).cut(groove) }];
  },
  tray(c) { // flange 41.8 mm; dome nests in the cup; ribs of different height on the flange key the insert
    if (c.tray && c.tray.metal) return []; // a metal insert goes straight into the stem
    const H = c.trayH, f = Math.max(41, 2 * (c.metaD / 2 + 3.4)) / 2, lift = H - 2.5, ri = 13.4, q = c.metaD / 32; return [{ mat: 'satin', solid: lathe([[0, -9.8 * q], [5, -9.8 * q], [9.4 * q, -8.4 * q], [12.4 * q, -5.8 * q], [13.6 * q, -4.4 * q], [13.9 * q, 0.55], [f, 0.55], [f, 0.55 + lift + 1.95], [f - 1, H], [ri + 2, H], [ri, H - 2.6], [ri, Math.min(-1, H - 7)], [5.5, Math.min(-1, H - 7)], [5.5, -6.6 * q], [0, -6.6 * q]], 80).at(c.q[0], c.q[1], 0) }, { mat: 'ti', solid: union(cyl(1.6, 5.2).at(0, 0, -6.6 * q), cyl(9, 2.9).at(0, 0, -15 * q)) }];
  },
  liner: (c) => c.insert.metal ? [{ mat: 'polished', solid: cup(c, { d: 43.9, z0: c.trayH + 1, chamfer: 1.6, rimRound: 1, least: 1.2, plug: { d: Math.min(27.7, 0.86 * c.metaD), h: 5 } }).add(cyl(10.5, 2.7).at(c.q[0], c.q[1], c.trayH - 14.6)) }] : [{ mat: 'poly', solid: cup(c, { d: Math.max(41, 2 * (c.metaD / 2 + 3.4)) - 0.2, chamfer: 0.4, rimRound: 1.6, least: -99, plug: { d: 26.4, h: 2.4 } }).add(cyl(Math.min(7, c.trayH + 4) , 11.6).at(c.q[0], c.q[1], Math.min(-0.9, c.trayH - 6.9)).cut(ball(c.R, 72).at(...c.centre))) }],
};
/** Depth of the groove round the shaft. */
const r3 = (p) => 4.25 * p;
export { blade, prism, slot };
