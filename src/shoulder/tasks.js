// Daily tasks: can the hand get to the back of the head, the opposite shoulder, the back pocket or the small of the back without contact?
// The hand is placed on the target, the elbow may swing about the line from shoulder to hand (as it does in life), and the scapula first takes its usual share.
// If every elbow position touches, the scapula has to move further; the smallest extra movement that clears the joint is the result
// (after Terrier et al. 2013, 10.1016/j.jse.2012.09.014, who express impingement in tasks as the scapular compensation needed).
import { add, sub, mul, dot, cross, unit, len, perpTo, mmul, colsOf, RAD, DEG } from './vec.js';
import { thoraxFrame, clearance, contactSite } from './rom.js';

/** Hand targets for a body height of 1.70 m, mm from the centre of a right shoulder: lateral, forward, up. mid: middle of the body. */
const MID = -180;
export const TASKS = [
  { id: 'mouth', label: 'Hand to mouth', at: [MID, 130, 170], el: [20, 90] },
  { id: 'hair', label: 'Back of the head', at: [MID + 20, -55, 260], el: [80, 145] },
  { id: 'opposite', label: 'Opposite shoulder', at: [MID - 165, 70, 10], el: [40, 110], ir: 10 },
  { id: 'shelf', label: 'Shelf overhead', at: [-20, 330, 420], el: [95, 150] },
  { id: 'pocket', label: 'Back pocket', at: [MID + 80, -125, -400], el: [5, 70], back: true },
  { id: 'lumbar', label: 'Small of the back', at: [MID + 10, -120, -300], el: [5, 80], back: true },
  { id: 'bra', label: 'Upper lumbar spine', at: [MID + 10, -125, -215], el: [5, 90], back: true, hard: true },
];
const ARM = { upper: 0.186, fore: 0.146 + 0.05 }; // share of body height (elbow to the middle of the hand)
/** Trunk as an elliptical cylinder; the elbow and forearm have to stay outside. */
const inTrunk = (p, s) => p[2] < -25 * s && p[2] > -430 * s && ((p[0] - MID * s) / (150 * s)) ** 2 + (p[1] / (105 * s)) ** 2 < 0.92;

/** Arm rotation (thorax axes) with the hand on t and the elbow at swing angle phi; null if the arm cannot make it. */
export function reach(t, phi, s = 1) {
  const a = ARM.upper * 1700 * s, f = ARM.fore * 1700 * s, d = len(t), c = (d * d - a * a - f * f) / (2 * a * f); if (c > 1 || c < Math.cos(150 * RAD)) return null;
  const e = unit(t), x = (d * d + a * a - f * f) / (2 * d), r = Math.sqrt(Math.max(0, a * a - x * x)), down = unit(perpTo([0, 0, -1], e)), side = cross(e, down);
  const E = add(mul(e, x), add(mul(down, r * Math.cos(phi)), mul(side, r * Math.sin(phi)))), u = unit(E), v = sub(t, E), b = perpTo(v, u); if (len(b) < 4) return null;
  const ant = unit(b), up = mul(u, -1), lat = cross(ant, up), el = Math.acos(Math.max(-1, Math.min(1, -u[2]))) * DEG;
  return { A: colsOf(lat, ant, up), el, plane: Math.atan2(u[1], u[0]) * DEG, E, flex: Math.acos(c) * DEG, mid: add(mul(E, 0.6), mul(t, 0.4)) };
}
/** Elbow positions a person could use for the task. */
export function swings(task, s = 1, n = 24) {
  const t = mul(task.at, s), out = [];
  for (let k = 0; k < n; k++) { const phi = (2 * Math.PI * k) / n, q = reach(t, phi, s); if (!q || q.el < task.el[0] || q.el > task.el[1]) continue; if (inTrunk(q.E, s) || inTrunk(mul(q.E, 0.75), s) || (!task.back && inTrunk(q.mid, s))) continue; if (task.back ? q.E[1] > 40 * s || q.E[0] < -40 * s : q.E[1] < -120 * s) continue; out.push({ ...q, phi }); }
  return out;
}
const EXTRA = [[1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [0.7, -0.7, 0], [0.7, 0, 0.7], [0.7, 0, -0.7], [0, 0.7, 0.7], [0, -0.7, 0.7], [0, 0.7, -0.7], [0, -0.7, -0.7]]; // upward rotation, internal rotation, forward tilt
/** All tasks. extra: degrees the scapula has to move beyond its usual share (0 = free, null = not reached with 30 degrees). */
export function taskTable(R, { tasks = TASKS, max = 30, step = 5, n = 24 } = {}) {
  const o = R.o, an = R.cx.an, d = R.cx.demo || {}, s = d.heightCm ? d.heightCm / 170 : 1, rest = Math.max(0, o.hara || 0), tol = -0.3;
  const rows = tasks.map((task) => {
    const Q = swings(task, s, n).map((q) => { const share = Math.max(0, q.el - rest) / (1 + (o.shr || 1.9)); return { ...q, up: o.up + (task.back ? 0 : share), ir: o.ir + (task.ir || 0), N: mmul(q.A, R.N) }; });
    const pose = (q, v = [0, 0, 0], k = 0) => mmul(thoraxFrame(an, { ...o, up: q.up + v[0] * k, ir: q.ir + v[1] * k, tilt: o.tilt + v[2] * k }), q.N), ok = (M) => clearance(R, M, tol).d >= tol;
    if (!Q.length) return { id: task.id, label: task.label, hard: !!task.hard, extra: null, free: 0, n: 0 };
    const open = Q.filter((q) => ok(pose(q))); if (open.length) { const q = open[open.length >> 1]; return { id: task.id, label: task.label, hard: !!task.hard, extra: 0, free: open.length / Q.length, n: Q.length, el: q.el, plane: q.plane, M: pose(q) }; }
    const M0 = pose(Q[Q.length >> 1]), site = contactSite(R, M0, clearance(R, M0).i);
    for (let k = step; k <= max; k += step) for (const v of EXTRA) for (const q of Q) { const M = pose(q, v, k); if (ok(M)) return { id: task.id, label: task.label, hard: !!task.hard, extra: k, how: v, free: 0, n: Q.length, el: q.el, plane: q.plane, site, M }; }
    return { id: task.id, label: task.label, hard: !!task.hard, extra: null, free: 0, n: Q.length, site, M: M0 };
  });
  const score = rows.reduce((a, r) => a + (r.extra === null ? 0 : 1 - r.extra / (max + step)), 0) / rows.length;
  return { rows, score, done: rows.filter((r) => r.extra !== null && r.extra <= 10).length, n: rows.length };
}
