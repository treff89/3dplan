// Motion and the arm set by hand.
import { test, assert, K, ARM, armLimits, armMatrix, clearance, contactSite, elevationTable, poseSwing, romContext, romTable, swingAngles, near, autoPlan, cx, an } from './shoulder.js';

test('elevation with the arm rotated: agrees with the neutral test, and rises with lateralisation and a lower glenosphere', () => {
  const p = autoPlan(cx, 'fx-v135'), run = (f) => { const q = structuredClone(p); f(q); const ev = K.evaluate(cx, q), R = romContext(cx, q, ev, {}); return { E: elevationTable(R), T: romTable(R), R }; }, a = run(() => {});
  assert.equal(a.E.rows.length, 3); for (const r of a.E.rows) { assert.equal(r.cells.length, 9); for (const c of r.cells) assert.ok(c.angle == null || (c.angle >= 0 && c.angle <= 150), `${r.id} ${c.er}: ${c.angle}`); }
  const mid = (id) => a.E.rows.find((r) => r.id === id).cells.find((c) => c.er === 0).angle; near(mid('abd'), a.T.abd.angle, 1, 'neutral abduction'); near(mid('flex'), a.T.flex.angle, 1, 'neutral flexion');
  assert.equal(Object.values(a.E.count).reduce((s, x) => s + x, 0), 27); assert.ok(a.E.early >= 0 && a.E.early <= 27);
  const low = run((q) => { q.glen.si -= 3; }).E.mean.all, high = run((q) => { q.glen.si += 3; }).E.mean.all, lat = run((q) => { q.glen.depth -= 4; }).E.mean.all; assert.ok(low > high, `lower ${low}, higher ${high}`); assert.ok(lat > a.E.mean.all, `4 mm further lateral ${lat}, before ${a.E.mean.all}`);
});

test('contact on the front upper rim of the glenoid is not called the coracoid', () => {
  const p = autoPlan(cx, 'perform'), R = romContext(cx, p, K.evaluate(cx, p), {}), g = an.glenoid, at = (x, y, z) => { const n = K.unit(K.cross(g.up, g.ant)), q = g.faceCentre.map((v, i) => v + g.ant[i] * x + g.up[i] * y + n[i] * z); R.body.P.set(q.map((v, i) => v - R.C[i]), 0); return contactSite(R, [1, 0, 0, 0, 1, 0, 0, 0, 1], 0).fixed; };
  assert.equal(at(g.width * 0.42, g.height * 0.4, 0), 'glenoid rim'); assert.equal(at(0, -g.height * 0.55, 0), 'scapular neck');
  const tip = (l) => { R.body.P.set(an.lm[l].map((v, i) => v - R.C[i]), 0); return contactSite(R, [1, 0, 0, 0, 1, 0, 0, 0, 1], 0).fixed; }; assert.equal(tip('CP'), 'coracoid'); assert.equal(tip('AL'), 'acromion');
});

test('the marks on the arm sliders are where contact starts, and agree with the motion table', () => {
  const p = autoPlan(cx, 'delta-xtend'), R = romContext(cx, p, K.evaluate(cx, p), { hara: 12 }), T = romTable(R), rest = armLimits(R, { el: 12, plane: 0, er: 0 }), here = (q) => q.runs[q.at];
  assert.ok(rest.el.free && rest.er.free); assert.deepEqual(here(rest.el), [Math.max(ARM.el[0], T.add.raw), T.abd.raw]); assert.equal(here(rest.er)[0], Math.max(ARM.er[0], -T.ir0.raw)); assert.ok(T.er0.limit || here(rest.er)[1] === T.er0.raw);
  if (T.abd.site) assert.deepEqual(rest.el.sites[1], { fixed: T.abd.site.fixed, part: T.abd.site.part });
  for (const arm of [{ el: 70, plane: 40, er: -30 }, { el: 140, plane: 0, er: 0 }, { el: -30, plane: 60, er: 45 }]) for (const [k, q] of Object.entries(armLimits(R, arm))) {
    const [a, b] = ARM[k]; for (let x = a; x <= b; x += 3) assert.equal(clearance(R, armMatrix(R, { ...arm, [k]: x }), 0).d >= 0, q.runs.some(([l, h]) => x >= l && x <= h), `${k} ${x} from ${JSON.stringify(arm)}`);
    assert.equal(q.free, q.runs.some(([l, h]) => arm[k] >= l && arm[k] <= h)); assert.deepEqual(armLimits(R, arm, { axes: [k] })[k], q);
  }
});

test('flexion and extension read as the three slider angles leave the arm where it was', () => {
  const p = autoPlan(cx, 'isa-inlay'), R = romContext(cx, p, K.evaluate(cx, p), {});
  for (const h of [0, 12, 30]) for (const s of [-50, -20, 0, 15, 90, 140]) { const a = swingAngles(s, h, 10), A = poseSwing(R, s, h, 10), B = armMatrix(R, a); A.forEach((v, i) => assert.ok(Math.abs(v - B[i]) < 1e-9, `swing ${s} from ${h}`)); assert.ok(a.plane >= ARM.plane[0] - 1e-9 && a.plane <= ARM.plane[1], `plane ${a.plane}`); }
});
