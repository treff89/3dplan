// Where the parts end up in the bone: stem and cup, hemi head, muscle lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { phantom } from './phantom.js';
import { cadReady } from '../src/implants/cad.js';
import * as K from '../src/shoulder/case.js';
import { lie } from '../src/shoulder/plan.js';
import { boneLeft } from '../src/shoulder/bonefield.js';
import { muscleFunction, attachments, boneOnlyField } from '../src/shoulder/muscle.js';
import { fineDeltoid } from '../src/shoulder/load.js';
import { nearest } from '../src/shoulder/grid.js';
import { SCAP, CLAV, HUM } from '../src/shoulder/segment.js';
import { humerus } from '../src/implants/catalogue.js';
import { add, sub, mul, dot, dist, madd, cross } from '../src/shoulder/vec.js';

await cadReady();
const seg = phantom(), cx = K.buildCase(seg), an = cx.an, plans = new Map(), auto = (id) => structuredClone(plans.get(id) ?? plans.set(id, K.autoPlan(cx, id)).get(id));
const at = (p) => nearest(seg.grid, seg.labels, p);

test('automatic plans keep the humeral component inside the bone and near the middle of the metaphysis', () => {
  for (const id of ['isa-inlay', 'isa-onlay', 'smr', 'flex-perform', 'comprehensive', 'aetos', 'univers']) {
    const p = auto(id), ev = K.evaluate(cx, p), L = lie(cx, ev.h); assert.ok(ev.breach.mm < 1.6, `${id} comes ${ev.breach.mm} mm out on the ${ev.breach.side} side`);
    assert.ok(Math.abs(L.off[1]) < 3.5, `${id} lies ${L.off[1].toFixed(1)} mm behind the middle`); assert.ok(ev.stem.fill > 0.4 && ev.stem.fill < 0.8, `${id} fills ${ev.stem.fill}`);
  }
});

test('a component pushed out of the bone is found, named, coloured and marked', () => {
  const p = auto('smr'), { out: ok } = K.evaluatePlan(cx, p); const q = structuredClone(p); q.hum.ml += 9; const { out, ev } = K.evaluatePlan(cx, q);
  assert.ok(ev.breach.mm > 2 && out.outside && out.outside.marks.length, 'marked'); assert.match(out.warnings[0], /comes through the (bone|shaft)/); assert.match(out.warnings.join(' '), /medial/);
  const red = out.meshes.find((m) => m.part === 'outside'); assert.ok(red && red.indices.length > 30); const B = boneLeft(cx, ev.h); let far = 0; for (let i = 0; i < red.positions.length; i += 3) { const d = B.at(red.positions[i], red.positions[i + 1], red.positions[i + 2]); if (d != null && d < -0.7) far++; } assert.ok(far < 0.03 * (red.positions.length / 3), `${far} coloured points lie in the bone`);
  if (!ok.outside) assert.ok(!ok.meshes.some((m) => m.part === 'outside'));
});

test('directions of offset cups: 90 degrees is the back', () => {
  const p = auto('isa-onlay'), h = K.placeHumerus(cx, p); assert.ok(dot(h.w, an.frame.A) < -0.7 && dot(sub(an.humerus.lt, h.o), h.w) < 0);
  for (const [sys, id, dir] of [['univers-revers', 'offb', 90], ['univers-revers', 'offf', -90], ['delta-xtend', 'ecc', 90], ['medacta-mss', 'e', 90]]) assert.equal(humerus(sys).trays.find((t) => t.id === id).dir, dir, `${sys} ${id}`);
});

test('hemi: the head keeps the joint surface, does not overhang and includes the metal tray', () => {
  for (const id of ['flex-pyc', 'pyrotitan']) {
    const p = auto(id), ev = K.evaluate(cx, p); assert.ok(ev.hemi.cover.max < 2, `${id} overhangs ${ev.hemi.cover.max}`); assert.ok(ev.hemi.proud < 0.8 && ev.hemi.proud > -2.6, `${id} proud ${ev.hemi.proud}`); assert.ok(ev.hemi.corDev < 3, `${id} centre ${ev.hemi.corDev}`); assert.ok(ev.hemi.headDiff < 1, `${id} head ${ev.hemi.headDiff}`);
  }
  const p = auto('flex-pyc'), h = K.placeHumerus(cx, p); assert.equal(h.proud, 2); assert.ok(Math.abs(dot(sub(h.centre, h.q), h.k) + h.R - h.headH - 2) < 1e-6);
  { const { out } = K.evaluatePlan(cx, p), m = out.m.headHeightAboveGT; assert.ok(Math.abs((m.good[0] + m.good[1]) / 2 - an.humerus.headAboveGT) < 0.5 && m.status !== 'out', `head height judged ${m.status}`); }
  const big = { ...p, hum: { ...p.hum, head: '54x23' } }, { out } = K.evaluatePlan(cx, big); assert.ok(out.outside.marks.some((m) => m.word === 'overhang') && /overhangs the native bone/.test(out.warnings.join()));
});

test('muscle lines stay on their side of the scapula and never run through bone', () => {
  const p = auto('isa-inlay'), ev = K.evaluate(cx, p), F = muscleFunction(cx, p, ev), { L, A } = an.frame, g0 = an.glenoid.faceCentre;
  const inBone = (P) => { let mm = 0; for (let k = 1; k < P.length; k++) { const d = dist(P[k], P[k - 1]), n = Math.ceil(d / 0.5); for (let j = 0; j < n; j++) { const q = add(mul(P[k - 1], 1 - j / n), mul(P[k], j / n)); if (dist(q, P[0]) < 5) continue; const l = at(q); if (l === SCAP || l === CLAV) mm += d / n; } } return mm; };
  const front = (q) => { for (let h = 1; h < 45; h++) if (at(madd(q, A, -h)) === SCAP) return true; return false; };
  for (const [state, lines] of Object.entries(F.paths)) for (const l of lines) {
    assert.ok(inBone(l.P) < 4, `${state} ${l.g}: ${inBone(l.P).toFixed(1)} mm through bone`);
    if (/infra|teres|posterior/.test(l.g)) for (const q of l.P.slice(2)) if (dot(sub(q, g0), L) < -22) assert.ok(!front(q), `${state} ${l.g} runs in front of the blade`);
  }
  assert.ok(fineDeltoid(cx).lines.every((l) => l.way) && attachments(cx).lines.every((l) => l.way)); void boneOnlyField; void cross; void HUM;
});
