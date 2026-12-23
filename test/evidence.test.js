import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ref, TARGETS, NATIVE, POSTURE, RHYTHM, BONE, MUSCLE, TIPS } from '../src/evidence/evidence.js';

const REFS = JSON.parse(readFileSync(new URL('../src/evidence/refs.json', import.meta.url)));

function dois(node, out = []) {
  if (Array.isArray(node)) node.forEach((v) => dois(v, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'refs') out.push(...v);
      else dois(v, out);
    }
  }
  return out;
}

test('every DOI used exists in refs.json', () => {
  const used = dois({ TARGETS, NATIVE, POSTURE, RHYTHM, BONE, MUSCLE, TIPS });
  assert.ok(used.length > 0);
  for (const d of used) assert.ok(REFS[d], `missing ${d}`);
  for (const t of [...TARGETS, ...NATIVE, ...BONE, ...TIPS]) assert.ok(t.refs.length, `${t.id} has no refs`);
});

test('every ref is complete and has a non-empty quote', () => {
  for (const [d, r] of Object.entries(REFS)) {
    assert.match(d, /^10\./);
    for (const k of ['cite', 'title', 'quote']) assert.ok(r[k]?.trim(), `${d} lacks ${k}`);
    assert.ok(['abstract', 'fulltext'].includes(r.from), `${d} from`);
    assert.equal(ref(d).doi, d);
  }
});

test('target bands are ordered and good lies within warn', () => {
  for (const t of TARGETS) {
    for (const [lo, hi] of [t.good, t.warn]) assert.ok(lo <= hi, t.id);
    assert.ok(t.warn[0] <= t.good[0] && t.good[1] <= t.warn[1], `${t.id} nesting`);
    assert.ok(['strong', 'moderate', 'weak'].includes(t.strength), t.id);
    assert.ok(['reverse', 'hemi', 'both'].includes(t.kind), t.id);
  }
});

test('required target ids are present', () => {
  const need = 'glenVersion glenInclination overhang seating lateralisation distalisation lsa dsa humRetroversion canalFill screwLen headSizeDiff corDev headHeightAboveGT romER0 romIR0 romAdd romAbd romFlex romExt'.split(' ');
  const have = new Set(TARGETS.map((t) => t.id));
  for (const id of need) assert.ok(have.has(id), id);
});

test('no duplicate ids', () => {
  for (const [name, list] of Object.entries({ TARGETS, NATIVE, BONE, TIPS })) {
    assert.equal(new Set(list.map((x) => x.id)).size, list.length, name);
  }
});

test('native values are [mean, sd]', () => {
  for (const v of NATIVE) for (const p of [v.male, v.female]) assert.ok(p.length === 2 && p.every(Number.isFinite) && p[1] > 0, v.id);
});

test('tips: 25 to 45, and an empty context triggers none', () => {
  assert.ok(TIPS.length >= 25 && TIPS.length <= 45, String(TIPS.length));
  for (const t of TIPS) {
    assert.equal(t.test({}), false, t.id);
    assert.equal(t.test({ procedure: 'reverse' }), false, t.id);
    assert.equal(t.test({ procedure: 'hemi' }), false, t.id);
    assert.ok(['info', 'tip', 'warn'].includes(t.level), t.id);
  }
});
