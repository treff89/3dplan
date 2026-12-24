// One view of a plan: motion with the share of the shoulder blade, muscle tension, load on the acromion and spine, stability and clearance.
// Each part gives 0 to 1. The score is their weighted mean; it is made to compare plans for the same patient, not patients with each other.
import { sub, dot, len, unit, mvec, DEG } from './vec.js';
import { evaluate } from './plan.js';
import { romContext, romTable, elevationTable } from './rom.js';
import { taskTable } from './tasks.js';
import { CUFFS } from './cuffs.js';
import { loadSetup, loadCase, spineBeam, HOLD } from './load.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (l) => l.reduce((a, b) => a + b, 0), avg = (l) => sum(l) / Math.max(1, l.length);
/** Gain towards a target: each further degree counts for less, and nothing counts beyond the target. */
const towards = (x, t) => 1 - (1 - clamp(x / t, 0, 1)) ** 1.6;

export function cuffStrength(cx) {
  const c = CUFFS[(cx.demo && cx.demo.cuff) || 'supra'] || CUFFS.supra, m = (cx.quality && cx.quality.muscles) || {}, out = {}; for (const [k, v] of Object.entries(c.s)) { const f = m[k] && Number.isFinite(m[k].fat) ? m[k].fat / 100 : 0; out[k] = v * clamp(1 - f, 0.1, 1); }
  const d = m.deltoid && Number.isFinite(m.deltoid.fat) ? m.deltoid.fat / 100 : 0; out.deltoid = clamp(1 - d, 0.3, 1); return out;
}

/** The model holds the bone at the base of the spine; the first millimetres next to that edge are not read. */
const FROM = 5;
/** Part of the day the arm spends in each position: hanging, then held at 30, 60 and 90 degrees. Loads on bone are weighed with it. */
export const DAY = [0.35, 0.3, 0.22, 0.13];
/** Zones after Levy: III spine and base behind the glenoid, II middle of the acromion, I in front of it. */
export function zones(cx) {
  const B = spineBeam(cx), lm = cx.an.lm, at = (p) => { let b = 0, m = 1e9; B.line.forEach((q, k) => { const d = len(sub(q, p)); if (d < m) { m = d; b = k; } }); return B.at[b]; }, a = at(lm.AA) - 4, b = at(lm.AL) + 4;
  return B.S.map((q) => (q.s < a ? 'III' : q.s < b ? 'II' : 'I'));
}
/** Muscle and bone state of the patient's own shoulder (with the same cuff), kept with the case. */
function own(cx, plan, o, lines, cuffOf) {
  const key = JSON.stringify([plan.nativeRetro ?? 26, o.ir, o.tilt, o.up, o.hara, o.shr, cuffOf, cx.demo && [cx.demo.heightCm, cx.demo.weightKg]]); if (!cx.own || cx.own.key !== key) cx.own = { key, X: loadCase(cx, plan, null, { o, lines, cuffOf }) }; return cx.own.X;
}
/** Tension, effort, bone load and joint force of a plan against the patient's own shoulder. */
export function loadReport(cx, plan, ev, posture = {}) {
  const { o, lines } = loadSetup(cx, { ...plan, rom: { ...(plan.rom || {}), ...posture } }), cuffOf = cuffStrength(cx), N = own(cx, plan, o, lines, cuffOf), Q = loadCase(cx, plan, ev, { o, lines, cuffOf, ref: N.ref }), all = [...lines.lines, ...lines.cuff], nD = lines.lines.length, Z = zones(cx);
  const part = (g) => { const ix = all.map((l, i) => (l.g === g ? i : -1)).filter((i) => i >= 0), w = ix.map((i) => all[i].fmax), W = sum(w), m = (f) => sum(ix.map((i, k) => w[k] * f(i))) / W; return { stretch: m((i) => Q.rest.lens[i]), before: m((i) => N.rest.lens[i]), longer: m((i) => Q.rest.L[i] - N.rest.L[i]), rest: sum(ix.map((i) => Q.rest.F[i])), effort: Math.max(...Q.hold.map((h) => Math.max(...ix.map((i) => h.act[i])))), force: Q.hold.map((h) => sum(ix.map((i) => h.F[i]))) }; };
  const groups = Object.fromEntries([...new Set(all.map((l) => l.g))].map((g) => [g, part(g)])), D = ['deltoid_anterior', 'deltoid_middle', 'deltoid_posterior'], wD = (f, l = D) => sum(l.map((g) => groups[g] ? f(groups[g]) * sum(all.filter((q) => q.g === g).map((q) => q.fmax)) : 0)) / sum(l.map((g) => sum(all.filter((q) => q.g === g).map((q) => q.fmax))));
  // bone: the largest strain along the acromion and spine over the day, and where it is
  const day = (X, k) => sum([X.rest, ...X.hold].map((s, i) => DAY[i] * s.strain[k])), at = spineBeam(cx).S, S = Z.map((z, k) => ({ z, k, s: at[k].s, now: day(Q, k), was: day(N, k) })).filter((q) => q.s >= FROM), top = (f, z = null) => S.reduce((m, q) => ((!z || q.z === z) && f(q) > f(m) ? q : m), { now: 0, was: 0, z: null }), peak = top((q) => q.now), was = top((q) => q.was).was;
  const byZone = Object.fromEntries(['I', 'II', 'III'].map((z) => [z, { now: top((q) => q.now, z).now, was: top((q) => q.was, z).was }]));
  // joint: direction of the force against the axis of the cup, and against the edge of its bowl
  let safe = null; if (ev.h.kind === 'reverse') { const edge = Math.acos(clamp((ev.h.R - ev.h.jump) / ev.h.R, -1, 1)) * DEG; safe = Q.hold.map((h) => { const a = Math.acos(clamp(dot(unit(h.joint), unit(mvec(h.M, ev.h.f))), -1, 1)) * DEG; return { el: h.el, angle: a, edge, force: len(h.joint) }; }); }
  const mean = (f) => avg(Q.hold.map(f)), meanN = (f) => avg(N.hold.map(f));
  return {
    groups, deltoid: { stretch: wD((g) => g.stretch), front: wD((g) => g.stretch, D.slice(0, 2)), before: wD((g) => g.before), longer: wD((g) => g.longer), rest: Q.rest.deltoid, restBefore: N.rest.deltoid, effort: mean((h) => sum(h.act.slice(0, nD).map((a, i) => a * lines.lines[i].fmax)) / sum(lines.lines.map((l) => l.fmax))), effortPeak: Math.max(...Q.hold.map((h) => Math.max(...h.act.slice(0, nD)))), force: mean((h) => h.deltoid), forceBefore: meanN((h) => h.deltoid) },
    bone: { ratio: peak.now / Math.max(1, was), zone: peak.z, zones: byZone, strain: peak.now, strainBefore: was, at: S.indexOf(peak), hu: Math.min(...['III', 'II', 'I'].map((z) => { const q = spineBeam(cx).S.filter((_, k) => Z[k] === z); return q.length ? q.reduce((s, x) => s + x.hu * x.area, 0) / q.reduce((s, x) => s + x.area, 0) : Infinity; })), rest: Math.max(...Q.rest.strain) / Math.max(1, Math.max(...N.rest.strain)) },
    joint: { force: mean((h) => len(h.joint)), forceBefore: meanN((h) => len(h.joint)), rest: len(Q.rest.joint), safe }, miss: mean((h) => h.miss) / 1000, holds: HOLD, lines: lines.lines.map((l, i) => ({ g: l.g, at: l.at, stretch: Q.rest.lens[i], before: N.rest.lens[i], force: Q.hold.map((h) => h.F[i]), rest: Q.rest.F[i], restBefore: N.rest.F[i], o: l.o })), strain: S.map(({ s, z, now, was: w }) => ({ s, z, now, was: w })), path: Q.rest.paths, body: N,
  };
}
/** Motion of the arm against the trunk, the shoulder blade taking its share. */
export function motionReport(cx, plan, ev, posture = {}, quick = true) {
  const R = romContext(cx, plan, ev, { ...posture, rhythm: true, ...(quick ? { coarse: true } : {}) }), t = romTable(R), up = elevationTable(R, { rots: [-30, 0, 30], planes: [['scap', 30], ['flex', 90]] }), tasks = taskTable(R);
  return { elevation: up.mean.all, er: t.er0.angle, er60: t.er60.angle, ir: t.ir0.angle, irb: t.irb.angle, ext: t.ext.angle, add: t.add.angle, rest: t.rest.clearance, tasks: { score: tasks.score, done: tasks.done, n: tasks.n, rows: tasks.rows.map(({ M, ...r }) => r) } };
}

/** Weights of the parts and the limits used. They were varied by a factor of two in the experiments (research/optimal-configurations.md). */
export const WEIGHTS = { motion: 0.38, tension: 0.19, bone: 0.19, stability: 0.11, clearance: 0.13 };
export const AIMS = { elevation: 140, er: 60, irb: 95, ext: 55, add: 35, // the simulation stops at bone and overestimates rotation, so there is some margin in these
  stretch: [1.08, 1.24], bone: [1.05, 2.1], overhang: 3.5, long: 25 };
export function scoreOf({ motion: m, load: l, over, lat, long }, W = WEIGHTS) {
  const p = {}; p.motion = 0.3 * towards(m.elevation - 40, AIMS.elevation - 40) + 0.17 * towards(m.er, AIMS.er) + 0.17 * towards(m.irb, AIMS.irb) + 0.08 * towards(m.ext, AIMS.ext) + 0.08 * towards(m.add, AIMS.add) + 0.2 * m.tasks.score;
  const [a, b] = AIMS.stretch, s = l.deltoid.front, off = s < a ? (a - s) / 0.12 : s > b ? (s - b) / 0.16 : 0, cuff = ['infraspinatus', 'subscapularis', 'teres_minor'].map((g) => l.groups[g]).filter(Boolean).map((g) => { const x = g.stretch - g.before; return clamp(x > 0.12 ? (x - 0.12) / 0.25 : x < -0.12 ? (-0.12 - x) / 0.25 : 0, 0, 1); });
  p.tension = 0.55 * (1 - clamp(off, 0, 1) ** 1.5) + 0.25 * (1 - clamp((l.deltoid.effort - 0.12) / 0.45, 0, 1)) + 0.2 * (1 - avg(cuff));
  p.bone = 1 - clamp((l.bone.ratio - AIMS.bone[0]) / (AIMS.bone[1] - AIMS.bone[0]), 0, 1); if (long > AIMS.long) p.bone = Math.max(0, p.bone - 0.03 * (long - AIMS.long));
  p.stability = l.joint.safe ? avg(l.joint.safe.map((q) => clamp(1.25 * (1 - q.angle / q.edge), 0, 1))) * 0.75 + 0.25 * clamp(l.joint.rest / 60, 0, 1) : 1;
  p.clearance = 0.8 * towards(over, AIMS.overhang) + 0.2 * clamp((lat ?? 4) / 4, 0, 1);
  return { parts: p, score: sum(Object.entries(W).map(([k, w]) => w * p[k])) / sum(Object.values(W)) };
}
/** Everything about one plan. ev: its evaluation, if there is one already. */
export function assess(cx, plan, ev = null, { posture = {}, quick = true, weights = WEIGHTS } = {}) {
  const e = ev || evaluate(cx, plan), motion = motionReport(cx, plan, e, posture, quick), load = loadReport(cx, plan, e, posture), x = { motion, load, over: e.ge ? e.ge.overhang : 5, lat: e.ge ? e.ge.lateralFace : 4, long: e.distalisation, out: e.lateralisation, seat: e.ge ? e.ge.seat.pct : null, ream: e.ge ? e.ge.seat.reamMax : null };
  return { ...x, ...scoreOf(x, weights) };
}
