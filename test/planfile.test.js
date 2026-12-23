import test from 'node:test'; import assert from 'node:assert/strict';
import { toFile, fromFile, cleanPlan, mismatch, fingerprint } from '../src/app/planfile.js'; import { PRESETS, glenoid, humerus } from '../src/implants/catalogue.js';

const summary = { side: 'R', voxel: 0.8, glenoid: { height: 36 }, humerus: { headD: 46 } };
const plan = (id = 'isa-inlay') => { const p = PRESETS.find((x) => x.id === id), g = glenoid(p.glenoid), h = humerus(p.humerus); return { v: 1, preset: id, kind: 'reverse', nativeRetro: 31, glen: { sys: g.key, plate: g.baseplates[0].id, sphere: g.spheres[0].id, version: -4, tilt: 2, roll: 0, ap: 0, si: -2.5, depth: 1, augDir: 90, eccRoll: 0, post: 25, central: null, screws: { S: { on: true, up: 10, ant: 0, l: 32 } } }, hum: { sys: h.key, stem: h.stems[2].id, tray: h.trays[0] ? h.trays[0].id : undefined, insert: h.inserts[0].id, face: h.faceDeg[0].id, retro: 20, varus: 1.5, flex: -2, cut: -1, ml: 1, ap: 0, trayDir: 0, spacer: 0 }, rom: { posture: 'B', ir: 41, tilt: 20, up: -10, hara: 12, rhythm: true, shr: 2, count: 'rest' } }; };

test('a saved plan reads back unchanged', () => {
  const p = plan(), r = fromFile(toFile({ plan: p, summary, notes: 'check the coracoid' }));
  assert.deepEqual(r.plan, JSON.parse(JSON.stringify(p))); assert.equal(r.notes, 'check the coracoid'); assert.equal(mismatch(r.scan, summary), null);
});
test('the file holds nothing that identifies the patient', () => {
  const t = toFile({ plan: plan(), summary: { ...summary, patient: { name: 'DOE^JANE', id: '12345', birth: '19500101' } }, notes: '', series: { sliceMm: 1, description: 'JANE' } });
  for (const x of ['DOE', 'JANE', '12345', '19500101']) assert.ok(!t.includes(x), x);
});
test('damaged or foreign values are replaced or refused', () => {
  const p = plan(); p.glen.version = 'x'; p.glen.tilt = 1e9; p.glen.sphere = '<img src=x>'; p.hum.stem = 'nope'; p.extra = 'x'; p.glen.screws.Z = { on: true }; p.rom.posture = '__proto__';
  const c = cleanPlan(p); assert.equal(c.glen.version, 0); assert.equal(c.glen.tilt, 45); assert.ok(!JSON.stringify(c).includes('<img')); assert.ok(!('extra' in c)); assert.ok(!('Z' in c.glen.screws)); assert.equal(c.rom.posture, 'A');
  assert.throws(() => fromFile('no json'), /not a saved plan/); assert.throws(() => fromFile('{"format":"other"}'), /not a plan saved/); assert.throws(() => cleanPlan({ preset: 'zzz' }), /does not know/);
});
test('a plan for another shoulder is noticed', () => {
  assert.match(mismatch({ ...fingerprint(summary), side: 'L' }, summary), /left shoulder/); assert.match(mismatch({ ...fingerprint(summary), headDiameter: 52 }, summary), /another scan/); assert.match(mismatch(null, summary), /check that it is this one/);
});
test('every system survives a round trip', () => { for (const q of PRESETS.filter((x) => x.tag === 'reverse')) { const p = plan(q.id); assert.equal(cleanPlan(p).preset, q.id); } });
test('a plan saved before the stem could be tilted opens with a straight stem', () => { const p = plan(); delete p.hum.varus; delete p.hum.flex; const c = cleanPlan(p); assert.equal(c.hum.varus, 0); assert.equal(c.hum.flex, 0); });
