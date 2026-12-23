// Zimmer Biomet Identity Reverse: short straight-sided stem, porous wedge that widens evenly to all sides up to a 45 degree face, smooth round shaft; round tray with
// a side tab for sutures, set into the bone (inlay) or on the cut; wedge or uniform bearing. Outlines traced on the brochure photograph and the maker's white paper.
import { above, below, blade, bladeHoleSet, body, box, cup, cyl, hull, lathe, onFace, oval, prism, silhouette, slot, underCut, union } from './more.js';

export default {
  stem(c) { // z from the point of the stem, where the shaft axis meets the face
    const d = c.d, r = d / 2, W = 18.5 + (d - 4) * 0.65, D0 = 14 + (d - 4) * 0.94, m = W - r, coat = -(c.stem.variant === 'long' ? 39 : 35), t = (z) => Math.max(0, 1 + z / 33), deep = (z) => d + (D0 - d) * t(z), S = c.sys.sunk.v, up = -S / c.k[2], L = c.tip - up, mid = (x) => r + ((x - 8.1) / 9.8) * (m - r);
    const rows = [[4, -r - 0.2, m, D0, 3.4], [-m * 0.98, -r - 0.15, m, deep(-m * 0.98), 3.3, 0.1], [-21, -r - 0.1, mid(15.2), deep(-21), 3.1, 0.1], [-25, -r - 0.1, mid(13), deep(-25), 2.9, 0.08], [-29, -r - 0.05, mid(11), deep(-29), 2.6], [-32, -r, mid(9.9), d + 0.2, 2.2], [-36, -r, mid(8.7), d], [-42, -r, r, d]].filter(([z]) => z > L + r + 2);
    const tip = [[L + r, -r, r, d], [L + r * 0.6, -r * 0.92, r * 0.92, d * 0.92], [L + r * 0.27, -r * 0.69, r * 0.69, d * 0.69], [L + r * 0.07, -r * 0.36, r * 0.36, d * 0.36], [L, -r * 0.08, r * 0.08, d * 0.08]], all = silhouette([...rows, ...tip]).at(0, 0, up).trim([0.44, 0, -0.9], -0.9 * up).trim([-c.k[0], 0, -c.k[2]], S); // the stem lies a little below the cut; its top slopes down to the side
    const key = onFace(c, union(cyl(13, 5, 5.6).at(0, 0, -12.6 - S), prism(slot(17, 4.6), 5).at(0, 0, -4.6 - S))), s = all.cut(key), face = onFace(c, box(90, 90, 1.2).at(0, 0, -1.2 - S)).and(s), nose = above(s, up - 4.6), rest = below(underCut(c, s, 1.2 + S), up - 4.6);
    const holes = c.stem.variant === 'long' ? [[m * 0.75, -m * 0.75 - 6], [-r * 0.5, -8], [-r * 0.5, -14]].map(([x, z]) => cyl(80, 1.4).turn(90, 0, 0).at(x, 40, z + up)) : [];
    return [{ mat: 'polished', solid: union(face, nose) }, { mat: 'porous', solid: above(rest, up + coat).cut(holes) }, { mat: 'satin', solid: below(rest, up + coat) }];
  },
  tray(c) {
    const r = c.trayD / 2, H = c.trayH, z0 = Math.min(0.6, H - 8.5), floor = H - 5.6, dishy = lathe([[0, z0], [7, z0], [r - 2.6, z0 + 2.6], [r - 0.7, z0 + 3.4], [r, z0 + 4.6], [r, H], [r - 2.2, H], [r - 2.2, floor], [0, floor]], 80).at(...c.q), x = c.q[0];
    const lat = x - r, tab = blade([[lat + 0.4, H - 1], [lat + 0.4, H - 6.5], [lat + 7, Math.max(0.4, z0 - 3.5)], [lat + 11, Math.max(0.4, z0 - 2)], [lat + 11, H - 1]], 5).cut([[lat + 3.4, H - 4.6]].map(([a, z]) => cyl(20, 1.1).turn(90, 0, 0).at(a, 10, z))), slot0 = box(3, 7, 3).at(x + r, 0, H - 2.2);
    return [{ mat: 'satin', solid: union(dishy, tab.trim([0, 0, 1], 0.4)).cut(slot0, cyl(20, r - 2.2).at(x, 0, floor)) }, { mat: 'satin', solid: hull(cyl(0.4, 6.6).at(0, 0, z0 + 0.6), cyl(0.4, 5.4).at(0, 0, Math.max(-6.4, z0 - 4))).add(cyl(z0 + 18.4, 4.9, 5.4).at(0, 0, -18.4)) }];
  },
  liner: (c) => [{ mat: 'poly', solid: cup(c, { d: c.trayD, chamfer: 0.6, rimRound: 1.6, plug: { d: c.trayD - 4.8, h: 5.4 }, least: -99 }) }],
};
export { body, oval };
