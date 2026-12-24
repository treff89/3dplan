// Scans that are not what they should be: whole body, fracture, metal, cut off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { phantom } from './phantom.js';
import { cadReady } from '../src/implants/cad.js';
import * as K from '../src/shoulder/case.js';
import { bestPair, SCAP, HUM, OTHER } from '../src/shoulder/segment.js';
import { dropLoose, metal, cutAtTop } from '../src/shoulder/loose.js';
import { boneLeft } from '../src/shoulder/bonefield.js';
import { add, mul, dot, dist, sub, madd } from '../src/shoulder/vec.js';

await cadReady();
const fresh = () => { const s = phantom(); return { ...s, labels: s.labels.slice(), hu: s.hu.slice() }; }, base = phantom(), an = K.buildCase(phantom()).an, g = base.grid;
const each = (seg, f) => { const [nx, ny, nz] = g.dims; for (let z = 0, q = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, q++) f(q, [g.origin[0] + x * g.voxel, g.origin[1] + y * g.voxel, g.origin[2] + z * g.voxel]); return seg; };
const words = (seg) => K.summary(K.buildCase(seg)).scan.map((w) => w.text || w).join('\n');

test('in a scan of the whole body the shoulder is chosen, not the bigger hip', () => {
  const o = (vox, ...c) => ({ vox, c }), sc = [o(1059, 53, 168, 183), o(3297, 57, 200, 559), o(1846, 154, 229, 127), o(2998, 269, 196, 567)], hu = [o(6599, 54, 158, 68), o(2380, 37, 175, 615), o(1263, 224, 193, 143), o(2690, 289, 156, 39), o(2411, 290, 166, 621)], cl = [o(976, 98, 150, 595), o(872, 221, 142, 599)];
  assert.equal(bestPair(sc, hu, cl, 'R').s, sc[1]); assert.equal(bestPair(sc, hu, cl, 'R').h, hu[1]); assert.equal(bestPair(sc, hu, cl, 'L').s, sc[3]); assert.equal(bestPair(sc, hu, cl, 'L').h, hu[4]); assert.equal(bestPair([], hu, cl), null);
});
test('a sound shoulder has no loose pieces, metal or cut edge', () => {
  const s = fresh(); assert.equal(dropLoose(s, an.glenoid), 0); const m = metal(s); assert.ok(m.humerus === 0 && m.scapula === 0); assert.equal(cutAtTop(s, HUM), 0); assert.ok(!/loose|metal|socket|not straight|starts below/i.test(words(fresh())));
});
test('a loose piece of bone in front of the glenoid is left out and reported; the baseplate stays on the glenoid', () => {
  const G = an.glenoid, mid = add(madd(G.faceCentre, G.n, 7), mul(G.up, -6)), s = each(fresh(), () => {}); each(s, (q, p) => { const d = sub(p, mid), n = dot(d, G.n), r = dist(p, madd(mid, G.n, n)); if (Math.abs(n) < 4 && r < 8) { s.labels[q] = SCAP; s.hu[q] = 500; } else if (n > -5 && n < 6 && r < 10 && s.labels[q] !== SCAP) { s.labels[q] = 0; s.hu[q] = 40; } });
  const link = s.labels.slice(), cx = K.buildCase(s); assert.ok(s.loose > 0.5 && s.loose < 3, `${s.loose} ml`); assert.ok(link.some((l, q) => l === SCAP && s.labels[q] === OTHER)); assert.ok(dist(cx.an.glenoid.faceCentre, G.faceCentre) < 2);
  const p = K.autoPlan(cx, 'isa-inlay'); assert.ok(K.evaluate(cx, p).ge.seat.pct > 75); assert.match(K.summary(cx).scan.map((w) => w.text || w).join(' '), /Loose pieces of bone/);
});
test('metal, a dislocated head, a broken shaft and a scan that starts too low are reported', () => {
  const H = an.humerus, inShaft = madd(H.axisPoint, H.axis, dot(sub(H.neck.c, H.axisPoint), H.axis) - 50), m = fresh(); each(m, (q, p) => { if (dist(p, inShaft) < 6) m.hu[q] = 3000; }); assert.match(words(m), /Metal, or a vein.*in or beside the humerus/);
  const cx = K.buildCase(fresh()), say = (x) => K.summary({ ...cx, an: { ...cx.an, ...x } }).scan.map((w) => w.text || w).join(' ');
  assert.match(say({ headOffset: { post: 2, sup: -28, gap: 3 } }), /out of the socket.*below/); assert.match(say({ headOffset: { post: 0, sup: 14, gap: 0 } }), /14 mm too high/); assert.match(say({ humerus: { ...H, axisRms: 2.4 } }), /not straight/); assert.match(say({ quality: { ...an.quality, humerusRms: 2.4, scapulaRms: 3.6 } }), /does not look like a shoulder/); assert.match(say({ quality: { ...an.quality, scapulaSeen: 0.25 } }), /30% of the scapula|20% of the scapula/); assert.match(say({ humerus: { ...H, shaftLen: 20 } }), /shaft is missing from this scan/);
});
test('where the scan ends nothing is said to stick out', () => {
  const cx = K.buildCase(fresh()), p = K.autoPlan(cx, 'smr'), h = K.placeHumerus(cx, p), B = boneLeft(cx, h); assert.equal(B.at(g.origin[0] + 1, h.o[1], h.o[2]), null); assert.equal(B.at(h.o[0], h.o[1], g.origin[2] + 1), null);
});
