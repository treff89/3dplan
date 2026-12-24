// What a change does, in words; changes worth making; and how a plan holds up when the plate ends up a little elsewhere.
import { sysG, sysH, val } from './plan.js';
import { AUTO, biggerSpheres, changes, judge, tune } from './optimise.js';
import { autoPlan, largeFrame, posturePlan } from './case.js';

const r0 = Math.round, byId = (l, id) => l.find((x) => x.id === id) || l[0], pct = (a, b) => (100 * (a - b)) / Math.max(1e-6, Math.abs(b));
/** Numbers of one assessment that the page shows. */
export function slim(a, { lines = false } = {}) {
  const l = a.load, g = Object.fromEntries(Object.entries(l.groups).map(([k, x]) => [k, { stretch: x.stretch, before: x.before, longer: x.longer, rest: x.rest, effort: x.effort }]));
  return {
    score: a.score, parts: a.parts, motion: a.motion, over: a.over, lat: a.lat, long: a.long, out: a.out, seat: a.seat, ream: a.ream, groups: g, deltoid: l.deltoid,
    bone: { ratio: l.bone.ratio, zone: l.bone.zone, zones: l.bone.zones, hu: l.bone.hu }, joint: { force: l.joint.force, before: l.joint.forceBefore, rest: l.joint.rest, angle: l.joint.safe ? Math.max(...l.joint.safe.map((q) => q.angle)) : null, edge: l.joint.safe ? l.joint.safe[0].edge : null },
    ...(lines ? { lines: l.lines.map(({ o, ...x }) => x), strain: l.strain, paths: l.path.slice(0, l.lines.length) } : {}),
  };
}
/** Differences that matter between two assessments, largest first: [{ k, text, good, w }]. good: null = neither better nor worse in itself. */
export function effects(a, b) {
  const out = [], add = (k, d, least, w, text, good) => { if (Math.abs(d) >= least) out.push({ k, text, good, w: Math.abs(d) * w }); }, s = (v, u) => `${v > 0 ? '+' : '−'}${Math.abs(v)}${u}`, m = b.motion, n = a.motion;
  for (const [k, t, w, top] of [['elevation', 'elevation', 1, 150], ['er', 'external rotation', 0.9, 70], ['irb', 'rotation behind the back', 0.7, 100], ['ext', 'extension', 0.5, 60], ['add', 'adduction', 0.5, 40]]) { const d = Math.min(m[k], top) - Math.min(n[k], top); add(k, d, 3, w, `${s(r0(d), '°')} ${t}`, d > 0); }
  const tasks = m.tasks.done - n.tasks.done; add('tasks', tasks, 1, 8, `${tasks > 0 ? 'reaches' : 'loses'} ${Math.abs(tasks)} daily ${Math.abs(tasks) > 1 ? 'tasks' : 'task'}`, tasks > 0);
  const D = b.load || b, A = a.load || a, dt = pct(D.deltoid.rest, A.deltoid.rest), high = Math.max(D.deltoid.front, A.deltoid.front) > 1.24, bone = pct(D.bone.ratio, A.bone.ratio), long = b.long - a.long;
  add('tension', dt, 8, 0.35, `${s(r0(dt), '%')} resting deltoid tension`, high ? dt < 0 : dt > 0); add('bone', bone, 3, 1.4, `${s(r0(bone), '%')} load on the acromion and spine`, bone < 0); add('long', long, 1, 2, `${s(Math.round(long * 10) / 10, ' mm')} arm length`, b.long > 25 || a.long > 25 ? long < 0 : null);
  const over = b.over - a.over; add('over', over, 0.7, 2, `${s(Math.round(over * 10) / 10, ' mm')} clearance below`, Math.min(a.over, b.over) < 3.5 ? over > 0 : null);
  if (Number.isFinite(b.ream) && Number.isFinite(a.ream)) add('ream', b.ream - a.ream, 0.8, 2, `${s(Math.round((b.ream - a.ream) * 10) / 10, ' mm')} reaming`, b.ream < a.ream); if (Number.isFinite(b.seat) && Number.isFinite(a.seat)) add('seat', b.seat - a.seat, 5, 0.6, `${s(r0(b.seat - a.seat), '%')} of the baseplate on bone`, b.seat > a.seat);
  const j = (x) => (x.joint ? x.joint.angle : x.load.joint.safe ? Math.max(...x.load.joint.safe.map((q) => q.angle)) : NaN), ja = j(b) - j(a); add('stable', ja, 5, 0.8, ja < 0 ? 'joint force closer to the middle of the cup' : 'joint force closer to the edge of the cup', ja < 0);
  return out.sort((x, y) => y.w - x.w);
}
const signed = (v, u = '') => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 10) / 10)}${u}`;
/** A change in the words of the controls. */
export function nameChange(plan, c) {
  const G = sysG(plan.glen.sys), H = sysH(plan.hum.sys), p = c.plan;
  if (c.what === 'sphere') return `Glenosphere ${byId(G.spheres, p.glen.sphere).label}`; if (c.what === 'height') { const d = p.glen.si - plan.glen.si; return `Baseplate ${signed(Math.abs(d))} mm ${d > 0 ? 'higher' : 'lower'}`.replace('+', ''); }
  if (c.what === 'neck') return `Neck angle ${p.hum.face !== plan.hum.face ? byId(H.faceDeg, p.hum.face).label : byId(H.inserts, p.hum.insert).label}`; if (c.what === 'thickness') return [p.hum.tray !== plan.hum.tray ? byId(H.trays, p.hum.tray).label : null, p.hum.insert !== plan.hum.insert ? `liner ${byId(H.inserts, p.hum.insert).label}` : null].filter(Boolean).join(', ').replace(/^l/, 'L');
  if (c.what === 'cut') return `Cut ${Math.abs(p.hum.cut - plan.hum.cut)} mm ${p.hum.cut < plan.hum.cut ? 'lower' : 'higher'}`; if (c.what === 'version') return `Stem retroversion ${p.hum.retro}°`; if (c.what === 'tray') return `Tray ${byId(H.trays, p.hum.tray).label}`; return c.what;
}
/** Nearby single changes, tried one by one: what each gives and takes. */
export function suggestions(cx, plan, o = {}, onStep = () => {}) {
  if (plan.kind !== 'reverse') return { base: null, list: [], slips: [] };
  const base = judge(cx, plan, o), G = sysG(plan.glen.sys), H = sysH(plan.hum.sys), ball = byId(G.spheres, plan.glen.sphere), now = byId(H.inserts, plan.hum.insert), tray = byId(H.trays, plan.hum.tray), h = val(now.h) + (val(tray.h) || 0), all = [];
  const near = (l, f, n) => l.sort((a, b) => f(a) - f(b)).slice(0, n);
  all.push(...near(changes(cx, plan, 'sphere'), (c) => { const s = byId(G.spheres, c.value); return 0.6 * Math.abs(val(s.d) - val(ball.d)) + Math.abs(val(s.cor) - val(ball.cor)) + Math.abs(val(s.ecc) - val(ball.ecc)); }, 6));
  all.push(...changes(cx, plan, 'height').filter((c) => Math.abs(c.plan.glen.si - plan.glen.si) < 2.1), ...changes(cx, plan, 'neck').slice(0, 2), ...near(changes(cx, plan, 'thickness'), (c) => Math.abs(val(byId(H.inserts, c.plan.hum.insert).h) + (val(byId(H.trays, c.plan.hum.tray).h) || 0) - h), 2), ...changes(cx, plan, 'cut').filter((c) => Math.abs(c.plan.hum.cut - plan.hum.cut) < 3.2), ...changes(cx, plan, 'version').filter((c) => Math.abs(c.plan.hum.retro - plan.hum.retro) < 11));
  const slips = [['Plate 3 mm higher', (p) => { p.glen.si += 3; }], ['Plate tilted 5° further up', (p) => { p.glen.tilt += 5; }], ['Plate 5° more retroverted', (p) => { p.glen.version -= 5; }], ['Stem 10° less retroverted', (p) => { p.hum.retro -= 10; }]], N = all.length + slips.length; let n = 0;
  const list = []; for (const c of all) { onStep(++n / N); try { const a = judge(cx, c.plan, o); list.push({ what: c.what, name: nameChange(plan, c), gain: a.total - base.total, effects: effects(base, a).slice(0, 5), plan: c.plan }); } catch { /* cannot be placed */ } }
  const out = []; for (const [name, f] of slips) { onStep(++n / N); const p = structuredClone(plan); f(p); try { const a = judge(cx, p, o); out.push({ name, gain: a.total - base.total, effects: effects(base, a).filter((x) => x.good === false).slice(0, 3), over: a.over, long: a.long, er: a.motion.er, elevation: a.motion.elevation }); } catch { /* skip */ } }
  return { base: slim(base), list: list.sort((a, b) => b.gain - a.gain), slips: out };
}
/** The steps of a search in words. */
const explain = (plan, log) => { let at = plan; return log.map((s) => { const x = { name: nameChange(at, { what: s.what, value: s.value, plan: s.plan }), gain: s.gain, effects: effects(s.from, s.to).slice(0, 4) }; at = s.plan; return x; }); };
/** Full search from this plan: the plan, what was changed and why. */
export function fineTune(cx, plan, o = {}, onStep = () => {}) {
  const T = tune(cx, plan, { ...o, onStep: (n) => onStep(Math.min(0.97, n / 60)) }); return { plan: T.plan, from: slim(T.first), to: slim(T.a), effects: effects(T.first, T.a).slice(0, 6), steps: explain(plan, T.log), tried: T.n };
}
/** Automatic plan with its reasons, and a larger sphere if that would help far more than the usual small one: { plan, tuned, prompt }. */
export function autoBest(cx, presetId, prefs = {}, onStep = () => {}) {
  const first = autoPlan(cx, presetId, prefs); first.rom = first.rom || posturePlan(cx); if (first.kind !== 'reverse') return { plan: first, tuned: null, prompt: null };
  const large = largeFrame(cx), T = tune(cx, first, { ...AUTO, large, onStep: (n) => onStep(Math.min(0.95, n / 22)) }), now = sysG(T.plan.glen.sys).spheres, D = val(byId(now, T.plan.glen.sphere).d); let prompt = null;
  if (!large) for (const c of biggerSpheres(cx, T.plan)) { const a = judge(cx, c.plan, { large: true }), gain = a.score - T.a.score; if (gain >= PROMPT && (!prompt || gain > prompt.gain)) prompt = { name: nameChange(T.plan, c), gain, effects: effects(T.a, a).slice(0, 5), plan: c.plan, d: D }; }
  return { plan: T.plan, tuned: { steps: explain(first, T.log), tried: T.n, auto: true }, prompt };
}
/** Gain of the score (points of 1) at which a larger sphere is brought up although the small one is preferred. */
const PROMPT = 0.03;
