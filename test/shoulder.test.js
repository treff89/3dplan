// Anatomy, implant shapes and signs on the synthetic shoulder.
import { test, assert, K, RAD, angle, dist, dot, edgeCheck, glenoidSystem, meshStats, mvec, perpTo, rotAxis, sub, unit, near, between, finite, MOTIONS, rom, cx, truth, an, planFor } from './shoulder.js';

test('anatomy: glenoid landmarks and angles', () => {
  const g = an.glenoid, t = truth.glenoid;
  assert.ok(dist(g.faceCentre, t.faceCentre) < 2, `face centre off by ${dist(g.faceCentre, t.faceCentre)}`);
  assert.ok(dist(g.centre, t.centre) < 2, `glenoid centre off by ${dist(g.centre, t.centre)}`);
  near(g.version, t.version, 2, 'version');
  near(g.inclination, t.inclination, 2.5, 'inclination');
});

test('anatomy: humeral head and shaft', () => {
  const h = an.humerus;
  assert.ok(dist(h.head.c, truth.head.c) < 1, `head centre off by ${dist(h.head.c, truth.head.c)}`);
  near(h.head.r, truth.head.r, 1, 'head radius');
  assert.ok(angle(h.axis, truth.axis) < 1.5, `shaft axis off by ${angle(h.axis, truth.axis)} deg`);
});

// The spherical cap of articularCap() can run on over a smooth neck; the direction predicted from the shape keeps it in check.
test('anatomy: neck-shaft angle', () => {
  between(an.humerus.nsa, 128, 140, 'neck-shaft angle');
});

for (const p of K.PRESETS) {
  test(`preset ${p.id}`, () => {
    const plan = planFor(p.id), { ev, out } = K.evaluatePlan(cx, plan, { meshes: false });
    finite(out.m, 'm'); finite(out.pose, 'pose'); finite(out.sites, 'sites'); finite(plan, 'plan');
    if (p.tag === 'hemi') {
      if (p.id !== 'flex-pyc') assert.ok(ev.hemi.corDev < 4, `centre of rotation off by ${ev.hemi.corDev}`);
    } else {
      assert.ok(Math.abs(plan.glen.version) <= 10, `version ${plan.glen.version}`);
      between(plan.glen.tilt, -10, 0, 'tilt');
      assert.ok(ev.ge.overhang >= 2, `overhang ${ev.ge.overhang}`);
      assert.ok(ev.ge.seat.pct > 50, `seating ${ev.ge.seat.pct}`);
      assert.equal(ev.sizeMatch, true);
      between(ev.distalisation, 0, 40, 'distalisation');
    }
    const copy = JSON.parse(JSON.stringify(plan));
    // compared as JSON: a plan may hold -0, which comes back as 0
    assert.equal(JSON.stringify(K.evaluatePlan(cx, copy, { meshes: false }).out), JSON.stringify(out));
  });
}

test('hemi flex-pyc: centre of rotation', () => {
  const dev = K.evaluate(cx, planFor('flex-pyc')).hemi.corDev;
  assert.ok(dev < 4, `centre of rotation off by ${dev}`);
});

// tests the head search on its own, with the neck direction taken from the model
test('hemi flex-pyc: the head is recentred when the neck direction is right', () => {
  const h = an.humerus, n = truth.headN;
  const sound = { ...cx, an: { ...an, humerus: { ...h, neck: { ...h.neck, n }, headDir: unit(perpTo(n, h.axis)), nsa: truth.nsa } } };
  const dev = K.evaluate(sound, K.autoPlan(sound, 'flex-pyc')).hemi.corDev;
  assert.ok(dev < 2.5, `centre of rotation off by ${dev}`); // 3 mm is the published limit; the stem also has to stay in the middle of the canal
});

test('implant meshes are closed and have positive volume', () => {
  for (const id of ['isa-inlay', 'isa-onlay', 'delta-xtend', 'flex-pyc', 'pyrotitan']) {
    const meshes = K.evaluatePlan(cx, planFor(id)).out.meshes.filter((m) => !m.bone);
    assert.ok(meshes.length, `${id}: no implant meshes`);
    for (const m of meshes) {
      const e = edgeCheck(m.indices, m.positions.length / 3);
      assert.deepEqual([e.boundaryEdges, e.nonManifoldEdges], [0, 0], `${id} ${m.part} is open`);
      assert.ok(meshStats(m.positions, m.indices).volumeMm3 > 0, `${id} ${m.part} is inside out`);
    }
  }
});

test('signs: glenoid version, tilt and depth', () => {
  const plan = planFor('isa-inlay'), g = (d) => K.evalGlenoid(cx, { ...plan, glen: { ...plan.glen, ...d } }).g;
  const base = g({}), up = unit(perpTo(an.frame.U, an.fossa));
  assert.ok(dot(sub(g({ version: plan.glen.version + 8 }).n, base.n), an.frame.A) > 0.1, 'anteversion turns the axis anterior');
  assert.ok(dot(sub(g({ tilt: plan.glen.tilt + 8 }).n, base.n), up) > 0.1, 'tilt turns the axis superior');
  near(dot(sub(g({ depth: plan.glen.depth + 2 }).centre, base.centre), an.fossa), -2, 0.3, 'lateral shift for 2 mm more depth');
});

test('signs: humeral retroversion and liner thickness', () => {
  const auto = planFor('isa-inlay'), plan = { ...auto, hum: { ...auto.hum, varus: 0, flex: 0 } }, hum = (d) => ({ ...plan, hum: { ...plan.hum, ...d } }); // upright: a tilted stem turns about the shaft, not about itself
  const h0 = K.placeHumerus(cx, plan), h1 = K.placeHumerus(cx, hum({ retro: plan.hum.retro + 10 })), turn = rotAxis(h0.axis, 10 * RAD);
  for (const k of ['m', 'f']) assert.ok(dist(mvec(turn, h0[k]), h1[k]) < 1e-6, `${k} did not turn 10 deg about the shaft`);
  // right shoulder: retroversion turns the medial-facing head backwards
  assert.ok(dot(sub(h1.m, h0.m), an.frame.A) < 0, 'more retroversion turns the head posterior');

  const sys = K.sysH(plan.hum.sys), liners = K.insertsFor(plan, sys, 2 * h0.R);
  assert.ok(liners.length > 1);
  const d = (l) => K.evaluate(cx, hum({ insert: l.id })).distalisation;
  assert.ok(d(liners.at(-1)) > d(liners[0]), 'a thicker liner lengthens the arm');
});


for (const [id, small] of [['isa-inlay', '36'], ['delta-xtend', '38']]) {
  test(`motion ${id}`, () => {
    const plan = planFor(id), t = rom(plan);
    for (const k of MOTIONS) assert.ok(Number.isFinite(t[k].angle), `${k} is ${t[k].angle}`);
    between(t.abd.angle, 40, 150, 'abduction');
    assert.ok(t.add.angle >= 0, `adduction ${t.add.angle}`);
    const up = rom(plan, { rhythm: true }).abd.angle;
    assert.ok(up > t.abd.angle, `scapular rhythm: abduction ${t.abd.angle} -> ${up}`);

    const hs = K.sysH(plan.hum.sys), spheres = glenoidSystem(plan.glen.sys).spheres, largest = spheres.reduce((a, s) => (K.val(s.d) > K.val(a.d) ? s : a));
    const arc = (sphere) => {
      const p = { ...plan, glen: { ...plan.glen, sphere: sphere.id }, hum: { ...plan.hum } };
      p.hum.insert = K.insertsFor(p, hs, K.val(sphere.d))[0].id;
      const r = rom(p);
      return r.abd.angle + r.add.angle;
    };
    const a = arc(spheres.find((s) => s.id === small)), b = arc(largest);
    assert.ok(b >= a - 3, `abduction + adduction: ${b} with ${largest.id}, ${a} with ${small}`);
  });
}
