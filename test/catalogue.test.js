import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, GLENOIDS, HUMERI, HEMIS, PRESETS, glenoid, humerus, hemi, val } from '../src/implants/catalogue.js';

const isDim = (x) => x && typeof x === 'object' && 'v' in x && 'prov' in x;
function walk(node, path, out) {
  if (Array.isArray(node)) node.forEach((n, i) => walk(n, `${path}[${i}]`, out));
  else if (node && typeof node === 'object') {
    if ('prov' in node || ('v' in node && 'src' in node)) out.push([path, node]);
    else for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`, out);
  }
}
const allDims = [];
walk({ GLENOIDS, HUMERI, HEMIS }, '', allDims);

test('every dim has a finite value and a provenance; sourced dims cite SOURCES; estimates say why', () => {
  assert.ok(allDims.length > 500);
  for (const [path, d] of allDims) {
    assert.ok(Number.isFinite(d.v), `${path} value`);
    assert.ok(['published', 'measured', 'estimated'].includes(d.prov), `${path} prov`);
    if (d.prov !== 'estimated') assert.ok(SOURCES[d.src], `${path} cites unknown source ${d.src}`);
    else {
      assert.ok(d.note && d.note.length > 3, `${path} estimate without a note`);
      if (d.src) assert.ok(SOURCES[d.src], `${path} unknown source ${d.src}`);
    }
  }
});

test('sources have citation text and url', () => {
  for (const [k, s] of Object.entries(SOURCES)) assert.ok(s.t && /^https:\/\//.test(s.url), k);
});

const unique = (list, what) => assert.equal(new Set(list).size, list.length, `duplicate ids in ${what}: ${list.filter((x, i) => list.indexOf(x) !== i)}`);

test('ids are unique', () => {
  unique(GLENOIDS.map((g) => g.key), 'glenoids');
  unique(HUMERI.map((h) => h.key), 'humeri');
  unique(HEMIS.map((h) => h.key), 'hemis');
  unique(PRESETS.map((p) => p.id), 'presets');
  for (const g of GLENOIDS) { unique(g.baseplates.map((x) => x.id), `${g.key} baseplates`); unique(g.spheres.map((x) => x.id), `${g.key} spheres`); }
  for (const h of HUMERI) for (const k of ['stems', 'trays', 'inserts', 'faceDeg']) unique(h[k].map((x) => x.id), `${h.key} ${k}`);
  for (const h of HEMIS) { unique(h.heads.map((x) => x.id), h.key); if (h.stems) unique(h.stems.map((x) => x.id), h.key); }
});

test('required fields are present', () => {
  for (const g of GLENOIDS) {
    for (const k of ['key', 'name', 'maker', 'baseplates', 'screws', 'spheres', 'defaults']) assert.ok(g[k], `${g.key}.${k}`);
    assert.ok('centralScrew' in g && 'note' in g);
    for (const b of g.baseplates) {
      assert.ok(isDim(b.d) || (isDim(b.w) && isDim(b.h)), `${g.key}/${b.id} size`);
      assert.ok(isDim(b.t) && isDim(b.lat) && ['flat', 'convex', 'curved'].includes(b.back), `${g.key}/${b.id}`);
      assert.ok('backR' in b && 'wedge' in b);
      if (b.wedge) assert.ok(['half', 'full'].includes(b.wedge.type) && isDim(b.wedge.deg));
      assert.ok(['peg', 'screw', 'peg+screw'].includes(b.post.type) && isDim(b.post.d) && isDim(b.post.l) && b.post.lOptions.every(isDim), `${g.key}/${b.id} post`);
    }
    const s = g.screws;
    assert.ok(s.n && isDim(s.d) && s.lengths.length && isDim(s.lockAngle) && isDim(s.holeR), `${g.key} screws`);
    for (const x of g.spheres) for (const k of ['d', 'cor', 'ecc', 'cover']) assert.ok(isDim(x[k]), `${g.key}/${x.id}.${k}`);
  }
  for (const h of HUMERI) {
    assert.ok(['inlay', 'onlay', 'semi-inlay', 'either', 'stemless'].includes(h.type), h.key);
    for (const k of ['cutDeg', 'medialOffset', 'retroversion']) assert.ok(isDim(h[k]), `${h.key}.${k}`);
    assert.ok(isDim(h.meta.d) && isDim(h.meta.depth));
    for (const s of h.stems) assert.ok(isDim(s.len) && isDim(s.distal) && ['short', 'standard', 'long', 'cemented', 'fracture', 'stemless', 'micro', 'preserve', 'small', 'small-short', 'mono', 'modular'].includes(s.variant) && typeof s.cemented === 'boolean', `${h.key}/${s.id}`);
    for (const t of h.trays) assert.ok(isDim(t.h) && isDim(t.ecc), `${h.key}/${t.id}`);
    for (const i of h.inserts) assert.ok(isDim(i.d) && isDim(i.h) && isDim(i.jump) && typeof i.constrained === 'boolean', `${h.key}/${i.id}`);
    assert.ok(Array.isArray(h.spacers) && h.spacers.every(isDim));
  }
  for (const h of HEMIS) {
    assert.equal(h.material, 'pyrocarbon');
    assert.ok(['stemmed', 'resurfacing'].includes(h.type));
    for (const x of h.heads) assert.ok(isDim(x.d) && isDim(x.h) && x.ecc.every(isDim), `${h.key}/${x.id}`);
  }
  for (const sys of [...HUMERI, ...HEMIS]) {
    assert.ok(sys.technique.length >= 3 && sys.technique.length <= 6, `${sys.key} technique`);
    for (const t of sys.technique) assert.ok(t.t && SOURCES[t.src], `${sys.key} tip source ${t.src}`);
  }
});

test('sizes are ascending', () => {
  const asc = (a, what) => a.forEach((v, i) => i && assert.ok(v >= a[i - 1], `${what}: ${a.join(',')}`));
  for (const g of GLENOIDS) {
    asc(g.screws.lengths, `${g.key} screws`);
    if (g.centralScrew) asc(g.centralScrew.lengths, `${g.key} central screw`);
    asc(g.spheres.map((s) => val(s.d)), `${g.key} spheres`);
  }
  for (const h of HUMERI) {
    asc(h.spacers.map(val), `${h.key} spacers`);
    // stems ascend by distal size within each family (family = id without digits)
    const fam = {};
    for (const s of h.stems) (fam[`${s.variant}|${s.label.replace(/[0-9.+]+/g, '').trim()}`] ||= []).push(val(s.len));
    for (const [k, v] of Object.entries(fam)) asc(v, `${h.key} stem lengths ${k}`);
  }
  for (const h of HEMIS) asc(h.heads.map((x) => val(x.d)), `${h.key} heads`);
});

test('defaults exist and compatible glenoids exist', () => {
  for (const g of GLENOIDS) {
    assert.ok(g.baseplates.some((b) => b.id === g.defaults.baseplate), `${g.key} default baseplate`);
    assert.ok(g.spheres.some((s) => s.id === g.defaults.sphere), `${g.key} default sphere`);
  }
  for (const h of HUMERI) {
    const d = h.defaults;
    assert.ok(h.stems.some((x) => x.id === d.stem), `${h.key} default stem`);
    assert.ok(h.trays.some((x) => x.id === d.tray), `${h.key} default tray`);
    assert.ok(h.inserts.some((x) => x.id === d.insert), `${h.key} default insert`);
    assert.ok(h.faceDeg.some((x) => x.id === d.face), `${h.key} default face`);
    assert.ok(h.glenoids.length && h.glenoids.every((k) => glenoid(k)), `${h.key} glenoids`);
  }
  for (const h of HEMIS) {
    assert.ok(h.heads.some((x) => x.id === h.defaults.head));
    if (h.stems) assert.ok(h.stems.some((x) => x.id === h.defaults.stem));
  }
});

test('presets pair known, compatible components', () => {
  for (const p of PRESETS) {
    assert.ok(Number.isFinite(p.priority));
    if (p.tag === 'hemi') assert.ok(hemi(p.humerus), p.id);
    else assert.ok(humerus(p.humerus)?.glenoids.includes(p.glenoid), p.id);
  }
  for (const k of ['isa-inlay', 'isa-onlay', 'humelock2', 'fx-v135', 'aetos', 'ascend-flex', 'perform', 'delta-xtend', 'global-unite', 'smr', 'comprehensive', 'equinoxe', 'tm-reverse', 'rsp-altivate', 'affinis-inverse', 'univers-revers', 'medacta-mss']) assert.ok(humerus(k), k);
  assert.ok(hemi('flex-pyc') && hemi('pyrotitan'));
});
