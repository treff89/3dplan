// Native version, bone separation, stems.
import { test, assert, K, RAD, dot, headFromShape, mvec, rotAxis, shapeFrame, near, cx, truth, an } from './shoulder.js';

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

test('a canal beside the shaft axis does not make the stem smaller: the stem follows it', () => {
  const at = (du, dw) => { const h = an.humerus, k = 0.65, canal = h.canal.map((c) => ({ ...c, inner: k * c.inner, ring: c.ring.map((p) => [k * p[0] + du, k * p[1] + dw]) })); // narrower than the synthetic bone, so that the stem fills it
    canal.u = h.canal.u; canal.w = h.canal.w; return { ...cx, an: { ...an, humerus: { ...h, canal } } }; };
  for (const id of ['isa-inlay', 'comprehensive', 'flex-pyc']) {
    const c0 = at(0, 0), c2 = at(2, 0), p0 = K.autoPlan(c0, id), p2 = K.autoPlan(c2, id), sys = p0.kind === 'hemi' ? K.sysP(p0.hum.sys) : K.sysH(p0.hum.sys), d = (p) => K.val(sys.stems.find((s) => s.id === p.hum.stem).distal);
    assert.ok(Math.abs(d(p2) - d(p0)) <= 1, `${id}: ${d(p0)} mm in a central canal, ${d(p2)} mm beside it`);
    const e = K.evaluate(c2, p2); assert.ok(e.stem.press < 0.9 && e.breach.mm < 1.5, `${id}: ${e.stem.press} mm into the cortex, ${e.breach.mm} mm out of the bone`); // moved or tilted, it lies in the canal and in the metaphysis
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
