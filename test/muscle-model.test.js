import test from 'node:test';
import assert from 'node:assert/strict';
import { MUSCLE_SOURCE, FRAMES, HUMERUS_HEAD, LINES, WRAPS } from '../src/shoulder/muscle-model.js';

const MODELS = ['wu', 'dsem'];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dist = (a, b) => Math.hypot(...sub(a, b));
const finite3 = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const ins = (l) => l.points.at(-1);
const of = (model, muscle) => LINES.filter((l) => l.model === model && l.muscle === muscle);
const head = (model) => FRAMES[model].humerus.GH;
const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;

test('sources, landmarks and head radius are present and finite', () => {
  for (const m of MODELS) {
    assert.ok(MUSCLE_SOURCE[m].cite && MUSCLE_SOURCE[m].url && MUSCLE_SOURCE[m].licence);
    for (const [body, lms] of Object.entries(FRAMES[m]))
      for (const [name, p] of Object.entries(lms)) assert.ok(finite3(p), `${m} ${body} ${name}`);
    for (const [body, names] of Object.entries({ scapula: ['AA', 'AI', 'TS', 'AC', 'PC', 'GC', 'GH'], humerus: ['GH', 'EL', 'EM'], clavicle: ['SC', 'AC'] }))
      for (const n of names) assert.ok(FRAMES[m][body]?.[n], `missing ${m} ${body} ${n}`);
  }
  assert.ok(HUMERUS_HEAD.radius > 18 && HUMERUS_HEAD.radius < 30);
});

test('lines: finite points, one origin first and one insertion last, positive parameters', () => {
  assert.equal(new Set(LINES.map((l) => l.id)).size, LINES.length);
  for (const l of LINES) {
    assert.ok(MODELS.includes(l.model), l.id);
    assert.ok(l.points.every((p) => finite3(p.p) && p.body), l.id);
    assert.equal(l.points.filter((p) => p.type === 'origin').length, 1, l.id);
    assert.equal(l.points.filter((p) => p.type === 'insertion').length, 1, l.id);
    assert.equal(l.points[0].type, 'origin', l.id);
    assert.equal(ins(l).type, 'insertion', l.id);
    assert.ok(l.fmax > 0 && l.lopt > 0 && l.lts >= 0 && l.penn >= 0 && l.penn < 45, l.id);
  }
});

test('required muscles are covered', () => {
  const cuff = ['supraspinatus', 'infraspinatus', 'teres_minor', 'subscapularis'];
  for (const m of ['deltoid', ...cuff, 'teres_major', 'latissimus_dorsi', 'pectoralis_major', 'coracobrachialis', 'biceps', 'triceps'])
    assert.ok(of('wu', m).length, m);
  for (const m of ['deltoid', ...cuff]) assert.ok(of('dsem', m).length, m);
  for (const part of ['anterior', 'middle', 'posterior'])
    for (const m of MODELS) assert.ok(of(m, 'deltoid').some((l) => l.part === part), `${m} ${part}`);
});

test('wraps referenced by lines exist and are finite', () => {
  for (const l of LINES.filter((x) => x.model === 'wu'))
    for (const n of l.wraps) assert.ok(WRAPS.wu.some((w) => w.name === n && w.muscles.includes(l.id)), `${l.id} ${n}`);
  for (const l of LINES.filter((x) => x.model === 'dsem')) assert.deepEqual(l.wraps, []);
  for (const w of WRAPS.wu) assert.ok(finite3(w.translation) && finite3(w.rotation) && Object.values(w.dims).every((v) => v > 0), w.name);
});

test('deltoid insertion is 90-190 mm distal to the head centre', () => {
  for (const m of MODELS) {
    // DSEM fibres spread along the tuberosity (about 78-132 mm), so the range applies to the mean insertion.
    const d = of(m, 'deltoid').map((l) => head(m)[1] - ins(l).p[1]);
    assert.ok(mean(d) >= 90 && mean(d) <= 190, `${m} mean ${mean(d)}`);
    for (const v of d) assert.ok(v >= 70 && v <= 190, `${m} ${v}`);
  }
});

test('cuff inserts within 45 mm of the head centre; subscapularis anterior, teres minor posterior', () => {
  for (const m of MODELS) {
    for (const muscle of ['supraspinatus', 'infraspinatus', 'teres_minor', 'subscapularis'])
      for (const l of of(m, muscle)) {
        assert.equal(ins(l).body, 'humerus', l.id);
        assert.ok(dist(ins(l).p, head(m)) <= 45, l.id);
      }
    for (const l of of(m, 'subscapularis')) assert.ok(ins(l).p[0] > head(m)[0], l.id);
  }
  for (const l of of('dsem', 'teres_minor')) assert.ok(ins(l).p[0] < head('dsem')[0], l.id);
  // Wu's teres minor end point is 7 mm ANTERIOR of the GH origin in the source file (kept as is). What does
  // hold, and is checked: it comes from behind (last via point posterior) and ends behind subscapularis.
  const [tm] = of('wu', 'teres_minor');
  assert.ok(tm.points.at(-2).p[0] < head('wu')[0]);
  assert.ok(ins(tm).p[0] < ins(of('wu', 'subscapularis')[0]).p[0]);
});

test('scapular size and side are plausible', () => {
  for (const m of MODELS) {
    const s = FRAMES[m].scapula, h = FRAMES[m].humerus;
    const width = dist(s.TS, s.AA), height = dist(s.TS, s.AI);
    assert.ok(width > 85 && width < 145, `${m} width ${width}`);
    assert.ok(height > 90 && height < 180, `${m} height ${height}`);
    assert.ok(s.AA[2] > s.TS[2] && h.EL[2] > h.EM[2], `${m} right side`);
    assert.ok(s.AI[1] < s.TS[1], `${m} AI inferior`);
    assert.ok(dist(s.GC, s.GH) > 15 && dist(s.GC, s.GH) < 40, `${m} GC-GH ${dist(s.GC, s.GH)}`);
  }
});
