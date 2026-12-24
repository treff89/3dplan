// Regression tests of the planning chain on the synthetic shoulder of phantom.js (no patient data).
import test from 'node:test';
import assert from 'node:assert/strict';
import { phantom } from './phantom.js';
import { cadReady } from '../src/implants/cad.js';
import * as K from '../src/shoulder/case.js';
import { placeGlenoid, lowestCut } from '../src/shoulder/plan.js';
import { fits } from '../src/implants/catalogue.js';
import { romContext, romTable, elevationTable, contactSite, armLimits, armMatrix, clearance, poseSwing, swingAngles, ARM } from '../src/shoulder/rom.js';
const { autoPlan, refitPlate, evalGlenoid, placeHumerus, sysG } = K;
import { glenoid as glenoidSystem } from '../src/implants/catalogue.js';
import { edgeCheck, meshStats } from '../src/core/meshops.js';
import { shapeFrame, headFromShape } from '../src/shoulder/version.js';
import { sub, dot, unit, dist, perpTo, mvec, rotAxis, angle, RAD } from '../src/shoulder/vec.js';

await cadReady(); // the real implant shapes
const seg = phantom(), cx = K.buildCase(seg), { truth } = seg, an = cx.an;
const plans = new Map(), planFor = (id) => structuredClone(plans.get(id) ?? plans.set(id, K.autoPlan(cx, id)).get(id));
const near = (v, want, tol, what) => assert.ok(Math.abs(v - want) <= tol, `${what}: ${v.toFixed(2)}, expected ${want.toFixed(2)} +- ${tol}`);
const between = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${v}, expected ${lo}..${hi}`);
const finite = (o, path) => {
  if (typeof o === 'number') assert.ok(Number.isFinite(o), `${path} is ${o}`);
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) finite(v, `${path}.${k}`);
};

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
  assert.ok(dev < 2, `centre of rotation off by ${dev}`);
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
  const plan = planFor('isa-inlay'), hum = (d) => ({ ...plan, hum: { ...plan.hum, ...d } });
  const h0 = K.placeHumerus(cx, plan), h1 = K.placeHumerus(cx, hum({ retro: plan.hum.retro + 10 })), turn = rotAxis(h0.axis, 10 * RAD);
  for (const k of ['m', 'f']) assert.ok(dist(mvec(turn, h0[k]), h1[k]) < 1e-6, `${k} did not turn 10 deg about the shaft`);
  // right shoulder: retroversion turns the medial-facing head backwards
  assert.ok(dot(sub(h1.m, h0.m), an.frame.A) < 0, 'more retroversion turns the head posterior');

  const sys = K.sysH(plan.hum.sys), liners = K.insertsFor(plan, sys, 2 * h0.R);
  assert.ok(liners.length > 1);
  const d = (l) => K.evaluate(cx, hum({ insert: l.id })).distalisation;
  assert.ok(d(liners.at(-1)) > d(liners[0]), 'a thicker liner lengthens the arm');
});

const MOTIONS = ['abd', 'add', 'scap', 'flex', 'ext', 'er0', 'ir0', 'er60', 'ir60', 'irb'];
const rom = (plan, opts = {}) => K.runRom(cx, plan, K.evaluate(cx, plan), opts, { maps: false }).out.table;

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

test('native version: predicted without the elbow, the same on every orientation of the bone', () => {
  const v = cx.version, h = cx.an.humerus;
  assert.equal(v.method, 'estimated');
  assert.ok(v.deg > 10 && v.deg < 50, `version ${v.deg}`); // an average bone must come out near the average of about 30 degrees
  assert.ok(v.sd >= 6 && v.sd < 15);
  assert.ok(Math.abs(dot(v.tea, h.axis)) < 1e-6);
  // turning the whole bone about its shaft turns the predicted elbow axis with it
  const a = 40 * RAD, R = rotAxis([0, 0, 1], a), P = h.fit.verts, Q = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) Q.set(mvec(R, [P[i], P[i + 1], P[i + 2]]), i);
  const f = shapeFrame(Q, mvec(R, h.head.c), h.head.r, mvec(R, h.axis), mvec(R, h.axisPoint));
  assert.ok(dot(headFromShape(f).n, mvec(R, headFromShape(h.shape).n)) > 0.9999);
});

test('a head that touches the glenoid is separated along the joint line', async () => {
  const { splitJoint } = await import('../src/shoulder/segment.js'), mm = 0.8, d = [90, 90, 90], n = d[0] * d[1] * d[2], hu = new Int16Array(n), lab = new Uint8Array(n), truth = new Uint8Array(n), c = [30, 45, 45], R = 24 / mm;
  for (let k = 0, v = 0; k < d[2]; k++) for (let j = 0; j < d[1]; j++) for (let i = 0; i < d[0]; i++, v++) {
    const e = Math.hypot(i - c[0], j - c[1], k - c[2]), head = e < R, joint = e >= R && e < R + 1.5 / mm, gl = e >= R + 1.5 / mm && i > c[0] && Math.hypot(j - c[1], k - c[2]) < 17 / mm && i < 84;
    hu[v] = head ? (e > R - 2 / mm ? 500 : 60) : joint ? 40 : gl ? (e < R + 3.5 / mm || Math.hypot(j - c[1], k - c[2]) > 15 / mm || i > 80 ? 450 : 30) : 20; truth[v] = head ? 2 : gl ? 1 : 0;
    // the faulty label: the humerus takes the joint space and the glenoid's own cortex, the marrow behind it is missed
    lab[v] = head || ((joint || (gl && e < R + 3.5 / mm)) && i > c[0] && Math.hypot(j - c[1], k - c[2]) < 17 / mm) ? 2 : gl && hu[v] > 200 ? 1 : 0;
  }
  const bad = (l) => { let s = 0; for (let v = 0; v < n; v++) if (truth[v] === 1 && l[v] === 2) s++; return s; }, before = bad(lab), g = { grid: 0, dims: d, voxel: mm, origin: [0, 0, 0], hu }, r = splitJoint(lab, g);
  assert.ok(r && Math.abs(r.r - 24) < 2, `radius ${r && r.r}`); assert.ok(before > 3000 && bad(lab) < 0.15 * before, `${before} -> ${bad(lab)}`);
  let lost = 0, all = 0; for (let v = 0; v < n; v++) if (truth[v] === 2) { all++; if (lab[v] !== 2) lost++; } assert.ok(lost < 0.02 * all, `lost ${lost}/${all}`);
});

test('the elbow is found when the outline of the humerus runs on into the forearm', async () => {
  const { distalEnd, elbowFromPoints } = await import('../src/shoulder/version.js'), { VERSION } = await import('../src/shoulder/version-data.js'), E = VERSION.elbow, b64 = Buffer.from(E.m.d, 'base64'), m = Array.from({ length: b64.length / 2 }, (_, i) => b64.readInt16LE(2 * i) * E.m.s);
  const f = { C: [0, 0, 0], a: [0, 0, 1], X: [1, 0, 0], Y: [0, 1, 0], r: 24 }, w = 58, bottom = -285, near = [], put = (x, y, h) => near.push([[x, y, h], h]);
  // the average elbow: in each band the corners where neighbouring tangents of the outline meet
  for (let b = 0; b < E.bands; b++) for (let k = 0; k < E.dirs; k++) { const t = (2 * Math.PI * k) / E.dirs, d = (2 * Math.PI) / E.dirs, u = m[b * E.dirs + k] * w, v = m[b * E.dirs + ((k + 1) % E.dirs)] * w, x = (u * Math.sin(t + d) - v * Math.sin(t)) / Math.sin(d), y = (v * Math.cos(t) - u * Math.cos(t + d)) / Math.sin(d); for (let h = 0.5; h < E.step; h += 1) put(x, y, bottom + b * E.step + h); }
  for (let h = bottom + E.bands * E.step; h < -100; h += 1) for (let k = 0; k < 24; k++) put(11 * Math.cos(k / 3.82), 11 * Math.sin(k / 3.82), h);
  const clean = distalEnd(near, f), whole = near.slice(); assert.ok(Math.abs(clean - bottom) < 6, `clean ${clean}`);
  for (let h = bottom - 60; h < bottom; h += 1) for (let k = 0; k < 24; k++) whole.push([[9 * Math.cos(k / 3.82) + 12, 9 * Math.sin(k / 3.82), h], h]);
  const end = distalEnd(whole, f), at = (e) => elbowFromPoints(whole.filter(([, h]) => h >= e && h < e + 66).map(([p]) => p), f); assert.equal(at(bottom - 60), null, 'without the search the elbow is missed');
  assert.ok(Math.abs(end - bottom) < 8, `with forearm ${end}`); assert.ok(at(end) && Math.abs(at(end).az) < 12, `axis ${at(end) && at(end).az}`);
});

test('a canal beside the shaft axis does not make the stem smaller: the stem moves into it', () => {
  const at = (du, dw) => { const h = an.humerus, k = 0.65, canal = h.canal.map((c) => ({ ...c, inner: k * c.inner, ring: c.ring.map((p) => [k * p[0] + du, k * p[1] + dw]) })); // narrower than the synthetic bone, so that the stem fills it
    canal.u = h.canal.u; canal.w = h.canal.w; return { ...cx, an: { ...an, humerus: { ...h, canal } } }; };
  for (const id of ['isa-inlay', 'comprehensive', 'flex-pyc']) {
    const c0 = at(0, 0), c2 = at(2, 0), p0 = K.autoPlan(c0, id), p2 = K.autoPlan(c2, id), sys = p0.kind === 'hemi' ? K.sysP(p0.hum.sys) : K.sysH(p0.hum.sys), d = (p) => K.val(sys.stems.find((s) => s.id === p.hum.stem).distal), stay = { ...p2, hum: { ...p2.hum, ml: p0.hum.ml, ap: p0.hum.ap } };
    assert.ok(Math.abs(d(p2) - d(p0)) <= 1, `${id}: ${d(p0)} mm in a central canal, ${d(p2)} mm beside it`);
    const moved = [p2.hum.ml - p0.hum.ml, p2.hum.ap - p0.hum.ap]; assert.ok(Math.hypot(...moved) >= 1 && Math.hypot(...moved) <= 3.2, `${id} moved ${moved}`);
    const tight = (p) => K.evaluate(c2, p).stem.tight; assert.ok(tight(p2) < 1.06 && tight(p2) < tight(stay), `${id}: ${tight(p2)}, unmoved ${tight(stay)}`);
  }
});
test('"Best-fitting size" agrees with the automatic plan', () => {
  for (const id of ['isa-inlay', 'isa-onlay', 'aetos', 'perform', 'flex-pyc']) { const p = K.autoPlan(cx, id), sys = p.kind === 'hemi' ? K.sysP(p.hum.sys) : K.sysH(p.hum.sys); assert.equal(K.bestStem(cx, p, sys), p.hum.stem, id); }
});
test('a stemless implant is never chosen automatically, nor judged by the filling of the canal', () => {
  const p = K.autoPlan(cx, 'aetos'); assert.ok(!/^sl/.test(p.hum.stem)); const q = structuredClone(p); q.hum.stem = 'sl2'; const { out } = K.evaluatePlan(cx, q, { meshes: false }); assert.ok(!out.m.canalFill || !Number.isFinite(out.m.canalFill.value));
});

test('tilting the stem moves its tip, not the joint', () => {
  for (const id of ['isa-inlay', 'flex-pyc']) {
    const p = K.autoPlan(cx, id); p.hum.varus = 0; p.hum.flex = 0; const at = (d) => K.evaluate(cx, { ...p, hum: { ...p.hum, ...d } }), tip = (h) => h.o.map((v, i) => v - h.axis[i] * h.stem.len), e0 = at({}), h0 = e0.h, back = K.unit(K.cross(h0.shaft, h0.m)), want = h0.stem.len * Math.sin(5 * K.RAD);
    const v = at({ varus: 5 }).h, f = at({ flex: 5 }).h, dv = K.sub(tip(v), tip(h0)), df = K.sub(tip(f), tip(h0));
    assert.ok(Math.abs(-K.dot(dv, h0.m) - want) < 1.5, `${id}: varus takes the tip ${K.dot(dv, h0.m)} mm medial`); assert.ok(Math.abs(K.dot(df, back) - want) < 1.5, `${id}: the tip goes ${K.dot(df, back)} mm back`);
    for (const h of [v, f]) assert.ok(K.len(K.sub(h.centre, h0.centre)) < 3.2, `${id}: joint moved ${K.len(K.sub(h.centre, h0.centre))}`);
    const e10 = at({ varus: 10 }); assert.ok(e10.breach.mm + 10 * Math.max(0, e10.stem.tight - 1) > e0.breach.mm + 10 * Math.max(0, e0.stem.tight - 1) + 1, `${id}: a tilted stem presses on the cortex or leaves the bone`);
  }
});

test('the contact picture agrees with the seating and shows gaps where the plate stands off', () => {
  const p = K.autoPlan(cx, 'isa-inlay'), at = (d) => K.evaluatePlan(cx, { ...p, glen: { ...p.glen, ...d } }).out, o = at({}), c = o.contact; assert.ok(Math.abs(c.pct - o.m.seating.value) < 6, `${c.pct} ${o.m.seating.value}`);
  assert.equal(c.v.length, c.n * c.n); assert.ok(c.edge.every((q) => Math.abs(Math.hypot(...q) - 13) < 0.01)); assert.equal(c.v[0], 127, 'corners are outside the plate');
  const lifted = at({ depth: p.glen.depth - 6 }).contact, tilted = at({ version: p.glen.version + 15, plate: 'std' }).contact; assert.ok(lifted.pct < 5 && lifted.deepest > 2 && lifted.deepest < 9, `lifted ${lifted.pct} ${lifted.deepest}`); assert.ok(tilted.pct < c.pct);
  const deep = at({ depth: p.glen.depth + 3 }).contact; assert.ok(Math.max(...deep.v.filter((q) => q !== 127)) >= 25, 'deeper reaming is shown');
});
test('an oval plate is measured along its own outline', async () => {
  const { plateEdge } = await import('../src/implants/geometry.js'), eq = glenoidSystem('equinoxe').baseplates[0], e = plateEdge(eq); assert.ok(Math.abs(2 * e(1, 0) - K.val(eq.h)) < 1e-9 && Math.abs(2 * e(0, 1) - K.val(eq.w)) < 1e-9);
  const { out } = K.evaluatePlan(cx, K.autoPlan(cx, 'equinoxe')); assert.ok(out.contact.pct > 50 && out.meshes.some((m) => m.part === 'baseplate' && m.positions.every(Number.isFinite)));
});

test('another baseplate is put in its best place, and gets a sphere that fits', () => {
  for (const [pre, plates] of [['flex-perform', ['25half', '25full']], ['comprehensive', ['aug-sm', 'aug-md', 'aug-lg']], ['univers', ['h25', 'h25x', 'f20']], ['equinoxe', ['sm', 'sup10', 'csb-combo']], ['smr', ['w15']], ['rsp-altivate', ['m65w']]]) {
    const plan = autoPlan(cx, pre);
    for (const id of plates) {
      const naive = structuredClone(plan); naive.glen.plate = id; const p = refitPlate(cx, structuredClone(naive)), a = evalGlenoid(cx, naive), b = evalGlenoid(cx, p), sys = sysG(p.glen.sys), pl = sys.baseplates.find((x) => x.id === id), sph = sys.spheres.find((x) => x.id === p.glen.sphere);
      assert.equal(p.glen.plate, id); assert.ok(b.seat.pct > 78, `${pre} ${id}: ${b.seat.pct.toFixed(0)}% on bone`); assert.ok(b.seat.pct >= a.seat.pct - 6 || b.seat.reamMl < a.seat.reamMl, `${pre} ${id}: not worse than before`);
      assert.ok(fits(pl, sph), `${pre} ${id}: ${sph.id} fits`); assert.ok(p.glen.version >= -10 && p.glen.version <= 3 && p.glen.tilt >= -10 && p.glen.tilt <= 0); if (pl.wedge && pl.wedge.dir != null) assert.equal(placeGlenoid(cx, p).augDir, pl.wedge.dir);
    }
  }
});

test('screws that lock in one direction run parallel, and offset trays move the way they are made', () => {
  const p = autoPlan(cx, 'rsp-altivate'), g = placeGlenoid(cx, p); for (const s of g.screws) assert.ok(s.angle < 0.01, `${s.id} ${s.angle}`);
  p.glen.screws.SA.kind = 'free'; p.glen.screws.SA.up = 8; assert.ok(Math.abs(placeGlenoid(cx, p).screws.find((s) => s.id === 'SA').angle - 8) < 0.5);
  const c = autoPlan(cx, 'comprehensive'); assert.equal(c.hum.tray, '0-0'); assert.match(c.hum.stem, /^u/); const at = (tray) => { const q = structuredClone(c); q.hum.tray = tray; return placeHumerus(cx, q); }, h0 = at('0-0'), h6 = at('0-6'), d = h6.centre.map((v, i) => v - h0.centre[i]), along = d.reduce((s, v, i) => s + v * h0.e[i], 0);
  assert.ok(Math.abs(along + 6) < 0.01, `the tray goes up and lateral: ${along}`);
});

test('an arm that would be too long gets a lower cut, but not beyond the lesser tuberosity or 8 mm', () => {
  for (const id of ['flex-perform', 'comprehensive', 'equinoxe', 'delta-xtend', 'isa-inlay']) {
    const p = autoPlan(cx, id), low = lowestCut(cx, p), long = K.evaluate(cx, p).distalisation; assert.ok(low >= 5 && low <= 8, `${id} limit ${low}`); assert.ok(p.hum.cut <= 0 && -p.hum.cut <= low, `${id} cut ${p.hum.cut}, limit ${low}`);
    if (long > 26) assert.ok(-p.hum.cut >= 3, `${id}: ${long.toFixed(1)} mm longer with a cut of ${p.hum.cut}`);
    if (p.hum.cut < 0) { const q = structuredClone(p); q.hum.cut = 0; assert.ok(K.evaluate(cx, q).distalisation > long + 0.9 * -p.hum.cut, `${id}: the lower cut shortens the arm`); }
  }
});

test('PRIMA: centre of rotation, pegs, connectors and liners as in the technique guide', () => {
  const G = sysG('prima'), H = K.sysH('prima'), v = K.val, want = { 0: 5, 10: 7.7, 15: 9, 20: 10.2 }, p = autoPlan(cx, 'prima');
  for (const b of G.baseplates) { const deg = b.wedge ? v(b.wedge.deg) : 0, q = structuredClone(p); q.glen.plate = b.id; q.glen.sphere = '40-5'; const g = placeGlenoid(cx, q), depth = g.centre.reduce((s, x, i) => s + (x - g.b[i]) * g.n[i], 0) + (deg ? (v(b.d) / 2) * Math.tan((deg * Math.PI) / 180) : 0); near(depth, want[deg], 0.06, `${b.id} centre of rotation`); }
  const by = (id) => G.baseplates.find((b) => b.id === id), sph = (id) => G.spheres.find((s) => s.id === id); assert.ok(fits(by('25m15'), sph('40-5')) && !fits(by('25m15'), sph('40-7')) && fits(by('28m10'), sph('v44-7')) && !fits(by('28m10'), sph('v44-9')) && fits(by('28m'), sph('v44-9')));
  const q = structuredClone(p); q.glen.plate = '28m'; q.glen.central = 30; q.glen.post = 17; assert.ok(placeGlenoid(cx, q).central); q.glen.post = 25; assert.equal(placeGlenoid(cx, q).central, null, 'long pegs have no hole for a central screw');
  q.glen.sphere = 'v44-5'; K.autoHumerus(cx, q, H); const ins = H.inserts.find((i) => i.id === q.hum.insert); assert.ok(ins.metal && v(ins.d) === 44, `metal insert for a polyethylene ball: ${ins.id}`); assert.equal(q.hum.tray, 'n');
});

test('Perform fracture stems: printed length from the collar to the tip, and liners of the right size', () => {
  const H = K.sysH('perform'), p = autoPlan(cx, 'perform'); assert.notEqual(H.stems.find((s) => s.id === p.hum.stem).variant, 'fracture', 'never chosen automatically');
  const list = H.stems.filter((s) => s.variant === 'fracture'); assert.equal(list.length, 22);
  for (const s of list) { const q = structuredClone(p); q.hum.stem = s.id; const h = placeHumerus(cx, q), top = K.val(s.prox) * Math.SQRT1_2 / 2 - K.val(s.seatX); near(h.stem.len + top, K.val(s.len), 0.05, s.id); q.hum.insert = '36-0-3/4'; const l = K.insertsFor(q, H, 36); assert.ok(l.length && l.every((i) => i.meta === s.meta), s.id); }
});

test('a plan saved with the one-piece 15 degree PRIMA plate of version 1.4 opens with the modular one', async () => {
  const { cleanPlan } = await import('../src/app/planfile.js'), p = autoPlan(cx, 'prima'); p.glen.plate = '25s15'; assert.equal(cleanPlan(JSON.parse(JSON.stringify(p))).glen.plate, '25m15');
});

test('SMR and PRIMA: metal 36 to start with; a larger ball is a polyethylene one on a metal liner', () => {
  const as = (ball) => (id) => { const p = autoPlan(cx, id, ball ? { ball } : {}), G = sysG(p.glen.sys), H = K.sysH(p.hum.sys); return { ball: G.spheres.find((s) => s.id === p.glen.sphere), plate: G.baseplates.find((b) => b.id === p.glen.plate), liner: H.inserts.find((i) => i.id === p.hum.insert) }; };
  for (const [size, d, poly] of [[36, 36, false], [39, 40, true], [42, 44, true]]) for (const id of ['smr', 'prima']) {
    const { ball, plate, liner } = as(size)(id), what = `${id}, size ${size}: ${ball.id} on ${plate.id} with ${liner.id}`;
    assert.equal(K.val(ball.d), d, what); assert.equal(Boolean(ball.poly), poly, what); assert.equal(Boolean(liner.metal), poly, what); assert.equal(K.val(liner.d), d, what); assert.ok(fits(plate, ball), what); if (plate.id === 'l') assert.equal(d, 44, what);
  }
  for (const id of ['equinoxe', 'medacta', 'univers', 'comprehensive', 'perform']) { const { ball, plate } = as(42)(id); assert.ok(!ball.poly && fits(plate, ball), `${id}: ${ball.id} on ${plate.id}`); }
});

test('automatic plans: clearance below the glenoid, small ball, little but enough lateralisation, short stem', () => {
  const small = { ...cx, demo: {}, an: { ...cx.an, glenoid: { ...cx.an.glenoid, height: 36 } } };
  for (const { id, tag } of K.PRESETS) { if (tag !== 'reverse') continue; const p = autoPlan(small, id), G = sysG(p.glen.sys), H = K.sysH(p.hum.sys), v = K.val, s = G.spheres.find((x) => x.id === p.glen.sphere), pl = G.baseplates.find((b) => b.id === p.glen.plate), e = evalGlenoid(cx, p), st = H.stems.find((x) => x.id === p.hum.stem);
    assert.ok(e.overhang >= 2.9, `${id}: clearance ${e.overhang.toFixed(1)} mm`); assert.ok(v(s.d) <= 38, `${id}: ball ${s.id}`);
    if (e.lateralFace < 3.9) assert.ok(!G.spheres.some((x) => v(x.d) === v(s.d) && Boolean(x.poly) === Boolean(s.poly) && fits(pl, x) && v(x.ecc) === v(s.ecc) && v(x.cor) > v(s.cor) && v(x.cor) <= 8), `${id}: ${s.id} gives only ${e.lateralFace.toFixed(1)} mm`);
    assert.ok(!['stemless', 'long', 'fracture'].includes(st.variant) && !st.cemented, `${id}: ${st.id}`); }
  const fam = (id) => { const p = autoPlan(small, id); return K.sysH(p.hum.sys).stems.find((x) => x.id === p.hum.stem).variant; }; assert.equal(fam('comprehensive'), 'micro'); assert.equal(fam('identity'), 'micro'); assert.equal(fam('equinoxe'), 'preserve'); assert.equal(fam('univers'), 'short'); assert.equal(fam('global-unite'), 'standard', 'a fracture system keeps its length');
});

test('a larger ball is only tried in a large frame', () => {
  const as = (height, heightCm) => K.largeFrame({ ...cx, demo: { heightCm }, an: { ...cx.an, glenoid: { ...cx.an.glenoid, height } } }); assert.equal(as(36), false); assert.equal(as(39), false); assert.equal(as(42), true); assert.equal(as(36, 190), true); assert.equal(as(36, 170), false); assert.equal(as(42, 160), false);
});

test('combinations that the maker excludes give a warning', () => {
  const p = autoPlan(cx, 'smr'), text = (q) => K.evaluatePlan(cx, q).out.warnings.join(' '); assert.doesNotMatch(text(p), /maker does not combine|needs a/);
  const q = structuredClone(p); q.glen.plate = 'l'; q.glen.sphere = '40'; q.hum.insert = '40-0'; assert.match(text(q), /maker does not combine/); q.glen.sphere = '44hp'; q.hum.insert = 'hp44s'; assert.doesNotMatch(text(q), /maker does not combine|needs a/); q.glen.sphere = '40hp'; q.hum.insert = '40-0'; assert.match(text(q), /polyethylene glenosphere needs a metal liner/);
});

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
