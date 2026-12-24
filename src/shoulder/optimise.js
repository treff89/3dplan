// Search for the best configuration of one implant system in one shoulder: real catalogue parts and positions, judged by balance.js.
import { evaluate, recut, trayOff, raisePlate, plateRise, finishGlenoid, linerSet, lowestCut, insertsFor, sysG, sysH, val } from './plan.js';
import { faceFits, fits, trayTakes } from '../implants/catalogue.js';
import { assess } from './balance.js';

const byId = (l, id) => l.find((x) => x.id === id) || l[0];

/** What the score does not see: seat and reaming of the plate, a stem that leaves the bone, bone given away by a low cut. Points of the score. */
export function boneCost(plan, ev, cx = null) {
  let c = 0; if (ev.ge) c += 0.003 * Math.max(0, 88 - ev.ge.seat.pct) + 0.02 * Math.max(0, ev.ge.seat.reamMax - 3) + (ev.ge.post && ev.ge.post.inside < 0.95 ? 0.1 * (0.95 - ev.ge.post.inside) : 0);
  if (ev.breach) c += 0.03 * Math.max(0, ev.breach.top.mm - 0.8) + 0.04 * Math.max(0, ev.breach.shaft.mm - 0.8); if (ev.stem && Number.isFinite(ev.stem.press)) c += 0.04 * Math.max(0, ev.stem.press - 0.8); // unknown when the scan shows too little of the shaft
  if (cx && ev.h.onlay && ev.h.tray && ev.h.tray.id !== 'none') c += 0.006 * Math.max(0, trayOff(cx, ev.h) - 1.5); return c + 0.003 * Math.max(0, -(plan.hum.cut || 0)) + 0.004 * Math.max(0, plan.hum.cut || 0);
}
/** Arm lengthening (mm) that an automatic plan does not go beyond, or no further than it was. */
const LONG = 25;
/** The surgeon's standing preferences, as points of the score: clearance below of 2 to 3 mm or more, 4 mm lateral or more but not much, the smaller ball, the short stem. */
export function wishCost(cx, plan, ev, { large = false } = {}) {
  const g = ev.ge, D = 2 * g.g.R; return 0.06 * Math.max(0, 2 - g.overhang) + 0.012 * Math.max(0, 3 - g.overhang) + 0.012 * Math.max(0, 3.95 - g.lateralFace) + 0.004 * Math.max(0, g.lateralFace - 6) + (large ? 0.001 : 0.004) * Math.max(0, D - 36) + 0.0015 * (plan.hum.spacer || 0) + 0.006 * Math.max(0, ev.distalisation - LONG);
}
export const judge = (cx, plan, o = {}) => { const ev = evaluate(cx, plan), a = assess(cx, plan, ev, o), bone = boneCost(plan, ev, cx), wish = o.wishes === false ? 0 : wishCost(cx, plan, ev, o); return { ...a, ev, bone, wish, total: a.score - bone - wish }; };

/** Single changes to a plan, group by group: [{ what, value, plan }]. */
export function changes(cx, plan, what) {
  const G = sysG(plan.glen.sys), H = sysH(plan.hum.sys), out = [], add = (value, f) => { const p = structuredClone(plan); try { f(p); out.push({ what, value, plan: p }); } catch { /* not possible in this shoulder */ } };
  const plate = byId(G.baseplates, plan.glen.plate), ball = byId(G.spheres, plan.glen.sphere), D = val(ball.d), now = byId(H.inserts, plan.hum.insert), tray = byId(H.trays, plan.hum.tray);
  if (what === 'sphere') { // the plate stays; liner and tray follow the size
    const sizes = new Set(H.inserts.map((i) => `${val(i.d)}${i.metal ? 'p' : ''}`)); for (const s of G.spheres) if (s !== ball && fits(plate, s) && !s.special && sizes.has(`${val(s.d)}${s.poly ? 'p' : ''}`) && val(s.d) >= 32) add(s.id, (p) => { p.glen.sphere = s.id; linerSet(p, H, val(s.d)); });
  } else if (what === 'height') { const r = plateRise(cx, plan); for (const x of [0, 1.5, 3, 4.5]) if (Math.abs(x - r) > 0.4) add(x, (p) => raisePlate(cx, p, x)); if (Math.abs(r) > 0.4) for (const d of [-0.75, 0.75]) if (r + d >= 0) add(r + d, (p) => { p.glen.si += d; }); }
  else if (what === 'neck') { if (now.angle == null) for (const f of H.faceDeg) if (f.id !== plan.hum.face && faceFits(f, D, H.stems && byId(H.stems, plan.hum.stem))) add(f.id, (p) => { p.hum.face = f.id; }); if (now.angle != null && !H.matched) for (const i of H.inserts) if (val(i.d) === D && i.constrained === now.constrained && !i.special && !!i.metal === !!now.metal && i.meta === now.meta && val(i.plus) === val(now.plus) && val(i.angle) !== val(now.angle)) add(i.id, (p) => { p.hum.insert = i.id; }); }
  else if (what === 'thickness') { for (const t of H.trays) if (trayTakes(t, D, ball.poly) && !t.special && !t.only && val(t.d) === val(tray.d) && !t.inlay === !tray.inlay && (t.dir ?? 0) === (tray.dir ?? 0) && Math.abs((val(t.ecc) || 0) - (val(tray.ecc) || 0)) < 0.01) for (const i of insertsFor(plan, H, D)) if ((now.angle == null || val(i.angle) === val(now.angle)) && (t !== tray || i !== now)) add(`${t.id}/${i.id}`, (p) => { p.hum.tray = t.id; p.hum.insert = i.id; }); }
  else if (what === 'tray') { for (const t of H.trays) if (trayTakes(t, D, ball.poly) && !t.special && !t.only && val(t.d) === val(tray.d) && !t.inlay === !tray.inlay && Math.abs(val(t.h) - val(tray.h)) < (t.dir != null || tray.dir != null ? 3.5 : 0.1)) { if (t.dir != null) { if (t !== tray) add(t.id, (p) => { p.hum.tray = t.id; }); } else for (const a of val(t.ecc) ? [0, 45, 90, 135, 180, 225, 270, 315] : [0]) if (t !== tray || (val(t.ecc) && Math.abs(((plan.hum.trayDir - a + 540) % 360) - 180) > 20)) add(`${t.id}@${a}`, (p) => { p.hum.tray = t.id; p.hum.trayDir = a; }); } }
  else if (what === 'cut') { const low = lowestCut(cx, plan); for (const c of [1.5, 0, -1.5, -3, -4.5, -6, -7.5]) if (c >= -low && Math.abs(c - plan.hum.cut) > 0.7) add(c, (p) => recut(cx, p, c)); }
  else if (what === 'version') for (const r of [0, 10, 20, 30, 40]) if (Math.abs(r - plan.hum.retro) > 4) add(r, (p) => { p.hum.retro = r; recut(cx, p, p.hum.cut || 0); }); // the stem is fitted to the bone again
  return out;
}
/** Order of the automatic search: what gave most in the experiments comes first. */
export const AUTO_GROUPS = ['tray', 'neck', 'sphere', 'height', 'cut', 'version'];
export const GROUPS_OF_CHANGE = ['sphere', 'height', 'neck', 'thickness', 'cut', 'tray', 'version'];
/** The changes tried for an automatic plan: the ones that mattered in the experiments, and within the surgeon's preferences.
 *  The sphere stays the small one, except in a large skeleton; its offset and eccentricity may change. */
export function autoChanges(cx, plan, what, { large = false } = {}) {
  const G = sysG(plan.glen.sys), H = sysH(plan.hum.sys), ball = byId(G.spheres, plan.glen.sphere), D = val(ball.d), all = changes(cx, plan, what), top = (l, f, n) => l.sort((a, b) => f(a) - f(b)).slice(0, n);
  if (what === 'sphere') { const far = (s) => 0.4 * Math.abs(val(s.d) - D) + Math.abs(val(s.cor) - val(ball.cor)) + 0.7 * Math.abs(val(s.ecc) - val(ball.ecc)); return top(all.filter((c) => { const s = byId(G.spheres, c.value); return Math.abs(val(s.d) - D) < 0.6 || (large && val(s.d) > D && val(s.d) <= 44) || (val(s.d) > D && val(s.d) <= 38); }), (c) => far(byId(G.spheres, c.value)), large ? 9 : 6); }
  if (what === 'tray') { const e = Math.max(...H.trays.filter((t) => !t.special && !t.only && t.dir == null).map((t) => val(t.ecc) || 0)); return all.filter((c) => { const t = byId(H.trays, c.plan.hum.tray); if (t.cup) return false; /* chosen for its place in the bone */ return t.dir != null || !val(t.ecc) || (val(t.ecc) === e && [0, 45, 90, 315].includes(c.plan.hum.trayDir)); }); }
  if (what === 'cut') return all.filter((c) => Math.abs(c.plan.hum.cut - plan.hum.cut) < 3.3); if (what === 'version') return all.filter((c) => Math.abs(c.plan.hum.retro - plan.hum.retro) < 11); if (what === 'height') return top(all, (c) => Math.abs(c.plan.glen.si - plan.glen.si), 4);
  return all;
}
/** A small gain elsewhere is not worth motion that can be felt: more than 5 degrees of external rotation, 8 of the others, or a daily task. A large gain may cost twice that (k = 2). */
const keepsMotion = (a, b, k = 1) => { const m = a.motion, n = b.motion; return n.er >= Math.min(60, m.er) - 5 * k && n.irb >= Math.min(90, m.irb) - 8 * k && n.ext >= Math.min(50, m.ext) - 8 * k && n.elevation >= Math.min(130, m.elevation) - 8 * k && n.tasks.done >= m.tasks.done - (k - 1); };
/** A larger sphere has to free at least this much motion in all (degrees: elevation, external rotation to 60, extension to 50 and adduction to 30). */
const BIGGER = 20, freed = ({ motion: m }) => m.elevation + Math.min(m.er, 60) + Math.min(m.ext, 50) + Math.min(m.add, 30), radius = (a) => a.ev.ge.g.R;
/** How far the humeral component comes out of the bone (mm). */
const outside = (a) => (a.ev.breach ? a.ev.breach.mm : 0);
/** Settings of the automatic search. */
export const AUTO = { groups: AUTO_GROUPS, rounds: 1, gain: 0.006, from: autoChanges, accept: (a, b, start) => b.long <= Math.max(LONG, a.long + 0.2) && outside(b) <= Math.max(1, outside(a) + 0.2) && (radius(b) < radius(a) + 0.6 || freed(b) - freed(a) >= BIGGER) && ((b.total - a.total >= 0.03 && keepsMotion(start, b, 2)) || (keepsMotion(a, b) && keepsMotion(start, b))) };
/** The next larger spheres with offset and eccentricity closest to the present one, at most two. */
export function biggerSpheres(cx, plan) {
  const G = sysG(plan.glen.sys), b = byId(G.spheres, plan.glen.sphere), D = val(b.d), far = (s) => Math.abs(val(s.cor) - val(b.cor)) + 0.7 * Math.abs(val(s.ecc) - val(b.ecc)) + 0.1 * Math.abs(val(s.d) - 40); return changes(cx, plan, 'sphere').filter((c) => { const d = val(byId(G.spheres, c.value).d); return d > D + 1 && d >= 39 && d <= 44; }).sort((p, q) => far(byId(G.spheres, p.value)) - far(byId(G.spheres, q.value))).slice(0, 2);
}
/** Coordinate search: takes the best change of each group in turn until nothing gains more than `gain`. */
export function tune(cx, plan, { groups = GROUPS_OF_CHANGE, rounds = 2, gain = 0.004, limit = 400, from = changes, accept = null, onStep = null, onTry = null, ...o } = {}) {
  let best = { plan, a: judge(cx, plan, o) }; const first = best, log = []; let n = 1;
  for (let r = 0; r < rounds; r++) {
    const start = best.a.total; for (const what of groups) { let top = best; for (const c of from(cx, best.plan, what, o)) { if (n >= limit) break; const a = judge(cx, c.plan, o); n++; if (onStep) onStep(n, what); if (onTry) onTry(c, a, best.a); if (a.total > top.a.total && (!accept || accept(best.a, a, first.a))) top = { plan: c.plan, a, what, value: c.value }; } if (top !== best && top.a.total > best.a.total + gain) { log.push({ what, value: top.value, gain: top.a.total - best.a.total, plan: top.plan, from: best.a, to: top.a }); best = top; } }
    if (best.a.total < start + gain) break;
  }
  const p = structuredClone(best.plan); finishGlenoid(cx, p); return { plan: p, a: judge(cx, p, o), first: first.a, log, n };
}
