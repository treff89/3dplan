// The muscle, bone load and task model against hand calculations, and the plan advice on the synthetic shoulder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { phantom } from './phantom.js';
import { cadReady } from '../src/implants/cad.js';
import { buildCase, autoPlan, largeFrame, posturePlan, evaluate } from '../src/shoulder/case.js';
import { BODY, activeForce, passiveForce, beamStrain, share, fineDeltoid, spineBeam } from '../src/shoulder/load.js';
import { TASKS, reach, swings } from '../src/shoulder/tasks.js';
import { assess, cuffStrength, WEIGHTS } from '../src/shoulder/balance.js';
import { CUFFS } from '../src/shoulder/cuffs.js';
import { autoBest, effects, slim, suggestions, fineTune } from '../src/shoulder/advice.js';
import { cross, dot, len, sub, add, mul } from '../src/shoulder/vec.js';
import { faceFits, glenoid, humerus, val, PRESETS } from '../src/implants/catalogue.js';
import { OPTIMA } from '../src/evidence/optima.js';
import { ref } from '../src/evidence/evidence.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, expected ${b}`);
assert.ok(await cadReady());
const cx = buildCase(phantom()), plan = autoPlan(cx, 'perform'); plan.rom = posturePlan(cx); const base = assess(cx, plan);

test('muscle curves: best at 1, no passive tension below it, full strength at the stated stretch', () => {
  assert.equal(activeForce(1), 1); assert.ok(activeForce(1.3) < 0.7 && activeForce(0.7) < 0.7); assert.equal(passiveForce(0.95), 0); near(passiveForce(1 + BODY.passiveE), 1, 1e-9, 'passive'); assert.ok(passiveForce(1.4) > passiveForce(1.2));
});

test('bone as a beam: strain of a rectangular cantilever', () => {
  const b = 10, h = 6, E = 10000, d = 0.5, pts = []; for (let x = -b / 2 + d / 2; x < b / 2; x += d) for (let y = -h / 2 + d / 2; y < h / 2; y += d) pts.push([x, y, E, 800]); const s2 = (i) => pts.reduce((s, p) => s + E * d * d * p[i] ** 2, 0);
  const q = { s: 0, c: [0, 0, 0], t: [0, 0, 1], e1: [1, 0, 0], e2: [0, 1, 0], EA: E * b * h, xx: s2(0), yy: s2(1), xy: 0, pts }, B = { S: [q] };
  const F = 50, L = 40, [bend] = beamStrain(B, [{ o: [0, 0, L], F: [0, F, 0], s: 10 }]), I = (b * h ** 3) / 12; near(bend, (1e6 * F * L * (h / 2)) / (E * I), 0.12 * bend, 'bending'); // read just inside the surface
  const [pull] = beamStrain(B, [{ o: [0, 0, L], F: [0, 0, 600], s: 10 }]); near(pull, (1e6 * 600) / (E * b * h), 1e-3 * pull, 'tension'); assert.equal(beamStrain(B, [{ o: [0, 0, L], F: [0, F, 0], s: -1 }])[0], 0, 'loads nearer the base do not count');
});

test('sharing: the forces balance the moment, only pull, and the stronger muscle does more', () => {
  const lines = [{ r: [30, 0, 0], c: 400 }, { r: [28, 5, 0], c: 200 }, { r: [-20, 0, 5], c: 300 }, { r: [0, -20, 10], c: 300 }, { r: [0, 5, -25], c: 300 }], b = [6000, 0, 0], { F, miss } = share(lines, b);
  assert.ok(F.every((f) => f >= 0)); assert.ok(miss < 0.02 * len(b), `rest ${miss}`); assert.ok(F[0] > F[1]);
});

test('reaching: the hand arrives, and the elevations are those of people', () => {
  for (const t of TASKS) { const Q = swings(t); assert.ok(Q.length >= 4, t.id); for (const q of Q) { near(len(q.E), 0.186 * 1700, 1e-6, 'upper arm'); near(len(sub(t.at, q.E)), 0.196 * 1700, 1e-6, 'forearm'); const up = [q.A[2], q.A[5], q.A[8]], ant = [q.A[1], q.A[4], q.A[7]], lat = [q.A[0], q.A[3], q.A[6]]; near(dot(cross(lat, ant), up), 1, 1e-9, 'right-handed'); near(len(sub(mul(up, -0.186 * 1700), q.E)), 0, 1e-6, 'axis'); assert.ok(dot(ant, sub(t.at, q.E)) > 0, 'the elbow bends forwards'); } }
  const el = (id) => swings(TASKS.find((t) => t.id === id)).map((q) => q.el), within = (id, lo, hi) => assert.ok(el(id).some((x) => x >= lo && x <= hi), id); within('hair', 109, 129); within('opposite', 34, 58); // measured in people: 119 ± 10 and 46 ± 12 degrees
  assert.equal(reach([0, 0, -900], 0), null); void add;
});

test('fine deltoid and the beam on the synthetic shoulder', () => {
  const D = fineDeltoid(cx, 26); assert.equal(D.lines.length, 32); assert.ok(D.lines.every((l) => l.o.every(Number.isFinite) && l.fmax > 0)); near(D.lines.filter((l) => l.g === 'deltoid_middle').reduce((s, l) => s + l.fmax, 0), BODY.pcsa.deltoid_middle * BODY.sigma, 1, 'strength'); assert.ok(spineBeam(cx).S.length > 8);
});

test('the assessment is complete and reacts in the right direction', () => {
  assert.ok(base.score > 0 && base.score <= 1); for (const [k, v] of Object.entries(base.parts)) assert.ok(v >= 0 && v <= 1, k); near(Object.values(WEIGHTS).reduce((a, b) => a + b, 0), 1, 1e-9, 'weights');
  const H = humerus('perform'), now = H.inserts.find((i) => i.id === plan.hum.insert), thick = H.inserts.filter((i) => val(i.d) === val(now.d) && i.meta === now.meta && !i.constrained).sort((a, b) => val(b.h) - val(a.h))[0];
  const t = assess(cx, { ...plan, hum: { ...plan.hum, insert: thick.id } }), c = assess(cx, { ...plan, hum: { ...plan.hum, cut: plan.hum.cut - 4 } });
  assert.ok(t.load.deltoid.front > base.load.deltoid.front && t.load.deltoid.rest > base.load.deltoid.rest, 'a thicker liner stretches the deltoid'); assert.ok(c.load.deltoid.front < base.load.deltoid.front && c.long < base.long, 'a lower cut relaxes it'); assert.ok(c.load.bone.ratio < t.load.bone.ratio, 'and spares the acromion');
});

test('cuff settings', () => { assert.equal(cuffStrength({ demo: {} }).supraspinatus, 0); assert.equal(cuffStrength({ demo: { cuff: 'intact' } }).supraspinatus, 1); assert.equal(cuffStrength({ demo: { cuff: 'massive' } }).subscapularis, 0); assert.ok(Object.values(CUFFS).every((c) => c.label && Object.keys(c.s).length === 4)); });

test('advice: names, effects and steps read well', () => {
  assert.deepEqual(effects(base, base), []); const S = suggestions(cx, plan); assert.ok(S.list.length >= 8); assert.equal(S.slips.length, 4); for (let i = 1; i < S.list.length; i++) assert.ok(S.list[i - 1].gain >= S.list[i].gain);
  for (const x of S.list) { assert.ok(x.name && !/undefined|NaN/.test(x.name), x.name); assert.ok(x.effects.every((e) => e.text && !/undefined|NaN|Infinity/.test(e.text)), JSON.stringify(x.effects)); assert.ok(evaluate(cx, x.plan)); }
  const T = fineTune(cx, plan, { rounds: 1, groups: ['neck', 'version'] }); assert.ok(T.tried > 3); assert.ok(T.plan.hum && T.steps.every((s) => s.name && s.gain > 0)); assert.doesNotMatch(JSON.stringify(slim(base, { lines: true })), /null,null/);
});

test('the automatic search improves the plan, keeps the small sphere and gives its reasons', () => {
  const p0 = autoPlan(cx, 'flex-perform'), B = autoBest(cx, 'flex-perform'), d = (p) => val(glenoid(p.glen.sys).spheres.find((s) => s.id === p.glen.sphere).d); if (!largeFrame(cx)) assert.ok(d(B.plan) <= Math.max(38, d(p0))); assert.ok(B.tuned.tried >= 5); for (const s of B.tuned.steps) assert.ok(s.name && s.gain >= 0.006);
  const a = assess(cx, { ...p0, rom: posturePlan(cx) }), b = assess(cx, B.plan); assert.ok(b.score >= a.score - 0.02); if (B.prompt) assert.ok(d(B.prompt.plan) > d(B.plan) && B.prompt.name);
});

test('neck angles that exist only for some spheres and stems', () => {
  const smr = humerus('smr').faceDeg.find((f) => f.id === '140'), dx = humerus('delta-xtend'), f145 = dx.faceDeg.find((f) => f.id === '145'); assert.ok(faceFits(smr, 36) && !faceFits(smr, 44)); assert.ok(!faceFits(f145, 38, dx.stems.find((s) => s.cemented)) && faceFits(f145, 38, dx.stems.find((s) => s.id === '12')));
  const p = autoPlan(cx, 'delta-xtend'), at = (face) => evaluate(cx, { ...p, hum: { ...p.hum, face } }).h; assert.equal(at('155').cutDeg, 155); assert.equal(at('145').cutDeg, 145);
});

test('best configurations: every reverse system has one, with known references', () => {
  for (const p of PRESETS.filter((x) => x.tag === 'reverse')) { const o = OPTIMA[p.id]; assert.ok(o && o.text.length > 40, p.id); for (const n of o.notes || []) for (const d of n.refs || []) assert.ok(ref(d).cite, `${p.id} ${d}`); }
});
