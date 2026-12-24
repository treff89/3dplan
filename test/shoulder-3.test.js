// Plates, spheres, liners and the automatic plan.
import { test, assert, K, clearance, fits, glenoidSystem, lowestCut, placeGlenoid, plans, near, autoPlan, refitPlate, evalGlenoid, placeHumerus, sysG, cx, an } from './shoulder.js';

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
