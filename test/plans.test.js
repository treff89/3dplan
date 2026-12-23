import test from 'node:test'; import assert from 'node:assert/strict';
import { withPatient, sameImplant, shareSteps, planNames, stable, MAX_PLANS } from '../src/app/plans.js'; import { toFile, fromFile, cleanPlan } from '../src/app/planfile.js';

const summary = { side: 'R', voxel: 0.8, glenoid: { height: 36 }, humerus: { headD: 46 } }, rom = { posture: 'B', ir: 40, tilt: 25, up: -10, hara: 12 };
const make = (preset, more = {}) => ({ ...cleanPlan({ preset, nativeRetro: 26, rom }), ...more });

test('the patient settings of one plan are taken over by the others, the implant is not', () => {
  const a = make('isa-inlay'), b = make('aetos', { nativeRetro: 40, nativeManual: true, rom: { ...a.rom, hara: 20 } }), c = withPatient(a, b);
  assert.equal(c.nativeRetro, 40); assert.equal(c.nativeManual, true); assert.equal(c.rom.hara, 20); assert.equal(c.preset, 'isa-inlay'); assert.deepEqual(c.glen, a.glen); assert.deepEqual(c.hum, a.hum); assert.equal(a.rom.hara, 12, 'the original is left alone');
  assert.ok(!('nativeManual' in withPatient(b, a)));
});
test('the head of a hemiarthroplasty keeps its place on the bone when the native version is corrected', () => {
  const h = make('flex-pyc'), r = h.hum.retro, c = withPatient(h, make('isa-inlay', { nativeRetro: 36 })); assert.equal(c.hum.retro, r + 10); assert.equal(withPatient(c, h).hum.retro, r);
});
test('undo steps follow the patient settings, and steps without effect are dropped', () => {
  const p0 = make('isa-inlay'), p1 = structuredClone(p0), src = make('aetos', { rom: { ...p0.rom, hara: 25 } }); p1.rom.hara = 5; const p2 = structuredClone(p1); p2.glen.version = 4; const now = withPatient(p2, src), u = shareSteps([p0, p1, p2], now, src);
  assert.equal(u.length, 1); assert.equal(u[0].rom.hara, 25); assert.equal(u[0].glen.version, p0.glen.version);
});
test('equal plans are recognised whatever the order of their settings', () => {
  const a = make('isa-inlay'), b = Object.fromEntries(Object.entries(make('isa-inlay', { rom: { ...rom, hara: 30 } })).reverse()); assert.ok(sameImplant(a, b)); assert.notEqual(stable(a), stable(b)); const c = structuredClone(a); c.glen.tilt += 1; assert.ok(!sameImplant(a, c)); assert.ok(!sameImplant(a, make('aetos')));
});
test('plans with the same system are numbered', () => { assert.deepEqual(planNames([make('aetos'), make('isa-inlay'), make('aetos')]), ['S+N AETOS (1)', 'MoveUp isa Inlay', 'S+N AETOS (2)']); });
test('all plans of a scan are saved in one file and come back in order', () => {
  const [a, b, c] = ['isa-inlay', 'aetos', 'flex-pyc'].map((x) => make(x)), r = fromFile(toFile({ plan: b, others: [a, c], at: 1, summary })); assert.deepEqual(r.plans, [a, b, c]); assert.equal(r.at, 1); assert.deepEqual(r.plan, b);
  const one = fromFile(toFile({ plan: a, summary })); assert.deepEqual(one.plans, [a]); assert.equal(one.at, 0);
});
test('a damaged list of further plans does not stop the file from opening', () => {
  const j = JSON.parse(toFile({ plan: make('aetos'), others: [{ preset: 'gone' }, make('isa-inlay'), null], at: 2, summary })), r = fromFile(JSON.stringify(j)); assert.deepEqual(r.plans.map((p) => p.preset), ['isa-inlay', 'aetos']); assert.equal(r.plans[r.at].preset, 'aetos');
  j.others = Array.from({ length: 50 }, () => make('isa-inlay')); j.at = 1e9; const m = fromFile(JSON.stringify(j)); assert.equal(m.plans.length, MAX_PLANS); assert.equal(m.plans[m.at].preset, 'aetos'); j.others = 'x'; assert.equal(fromFile(JSON.stringify(j)).plans.length, 1);
});
