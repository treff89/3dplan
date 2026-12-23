import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../src/app/report.js';
import { PdfDoc, textWidth } from '../src/app/pdf.js';
import { glenoid, humerus, hemi } from '../src/implants/catalogue.js';

// smallest thing the writer accepts as a JPEG: start of image, a frame header of 40 x 30, end of image
const JPEG = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 30, 0, 40, 3, 1, 34, 0, 2, 17, 1, 3, 17, 1, 0xff, 0xd9]).toString('base64')}`;
const meas = (value, status, good) => ({ value, status, good, refs: ['10.4055/cios20245'] });

const summary = {
  side: 'R', demo: { age: 71, sex: 'F', heightCm: 162, weightKg: 68, bmi: 25.9 },
  glenoid: { version: -6, inclination: 9, rsaAngle: 14, preVersion: -4, preInclination: 8, height: 36, width: 28, wear: 2.1, walch: 'A2', favard: 'E1', vault: 26 },
  humerus: { headD: 44, headPreD: 45, nsa: 134, offset: 7, headAboveGT: 7, shaftLen: 110 },
  joint: { subluxation: 55, csa: 36, ahd: 5, acromion: 9 },
  posture: { type: 'B', scapIR: 41, tilt: 12 },
  density: { head: 80, meta: 30, gt: 20, subchondral: 320, vault: 190, cortex: 4 },
  bone: [{ level: 'warn', text: 'Low bone density in the humeral head suggests osteoporosis (80 HU, below 97.62).', refs: ['10.1111/os.14364'] }],
  muscles: { muscles: { supraspinatus: { fat: 24, grade: 3, areaCm2: 3.1 }, deltoid: { fat: NaN, grade: null, thickness: NaN } }, note: 'Estimated from HU.' },
  scan: ['Only a short piece of the humeral shaft was scanned.'],
  native: { glenoidHeight: { ref: [34.8, 2.2] }, glenoidWidth: { ref: [26.2, 1.6] }, headDiameter: { ref: [42.2, 3.7] }, neckShaft: { ref: [131, 4.8] }, glenVersion: { ref: [-1, 3] }, glenInclination: { ref: [6.7, 5.5] }, headHeightAboveGT: { ref: [8, 3.2] } },
};

const Gs = glenoid('isa'), Hs = humerus('isa-inlay');
const reverse = {
  summary,
  plan: { kind: 'reverse', preset: 'isa-inlay', nativeRetro: 26, glen: { sys: 'isa', plate: 'half8', sphere: '36', version: -6, tilt: -4, roll: 0, ap: 0, si: -1.5, depth: 2, augDir: 0, post: 25, central: null, screws: { S: { on: true, up: 10, ant: -5, l: 30 }, I: { on: true, up: -10, ant: 0, l: 36 }, A: { on: false }, P: { on: true, up: 0, ant: 5, l: 24 } } }, hum: { sys: Hs.key, stem: Hs.defaults.stem, tray: 'none', insert: Hs.defaults.insert, face: '145', retro: 20, cut: -3, spacer: 0 } },
  out: {
    m: { glenVersion: meas(-6, 'ok', [-10, 5]), glenInclination: meas(-4, 'ok', [-10, 0]), overhang: meas(4.2, 'ok', [3.5, 10]), seating: meas(88, 'ok', [75, 100]), distalisation: meas(23, 'near', [0, 20]), lsa: meas(68, 'out', [75, 95]) },
    extra: { reamMax: 4.2, reamMl: 0.8, screws: [{ id: 'S', on: true, l: 30, inside: 24, exit: false }, { id: 'I', on: true, l: 36, inside: 30, exit: true }] },
    warnings: ['The inferior screw projects more than 3 mm beyond the far cortex.'],
    tips: [{ level: 'warn', text: 'Superior baseplate tilt is associated with instability.', refs: ['10.1097/CORR.0000000000000340'] }],
  },
  rom: { table: { abd: { angle: 85, site: { fixed: 'acromion', part: 'greater tuberosity' } }, add: { angle: -8, site: { fixed: 'scapular neck', part: 'component rim' } }, er0: { angle: 90, limit: true, site: null }, ir0: { angle: 0, none: true, site: { fixed: 'glenoid rim', part: 'calcar' } } }, m: { romAbd: meas(85, 'near', [90, 180]) }, opts: { posture: 'B', ir: 42, tilt: 24, up: -14, hara: 0, rhythm: false, shr: 1.9 }, rest: { site: null }, tips: [] },
  muscles: { angles: [15, 30, 45, 60, 75, 90], groups: { deltoid_middle: { label: 'Deltoid, middle', L0: 150, dL: 14, native: Array(6).fill({ abd: 20, er: 1 }), rev: Array(6).fill({ abd: 31, er: 2 }) } }, capacity: { abduction: { native: 20, rev: 26 } }, estimated: true },
  version: null, images: { front: JPEG, side: JPEG, xray: JPEG, xrayBefore: JPEG, glenoid: JPEG, humerus: JPEG, motion: JPEG }, notes: 'Check the axillary nerve.', date: '23 December 2026', app: '0.1.0',
};
const P = hemi('flex-pyc');
const half = {
  ...reverse,
  plan: { kind: 'hemi', preset: 'flex-pyc', hum: { sys: 'flex-pyc', stem: P.defaults.stem, head: '46x17', ecc: 1.5, eccDir: 90, retro: 26, cut: 0 } },
  out: { m: { headSizeDiff: meas(1.2, 'ok', [-2, 2]), corDev: meas(2.4, 'near', [0, 2]) }, extra: { hemi: { corDev: 2.4, corMed: -1, corUp: 2, nativeR: 22, aboveGT: 8, cover: { max: 1.5 } } }, warnings: [] },
  version: { deg: 31, sd: 6, method: 'shape', label: 'Estimated from the shape of the humerus' },
};

const read = (d) => { const doc = buildReport(d), text = Buffer.from(doc.bytes()).toString('latin1'); return { doc, text }; };
const check = (text) => { assert.ok(text.startsWith('%PDF-')); assert.ok(text.trimEnd().endsWith('%%EOF')); assert.doesNotMatch(text, /undefined|NaN|\[object/); };
const has = (text, ...strings) => strings.forEach((s) => assert.ok(text.includes(s), `missing "${s}"`));
const pages = (text) => Number(text.match(/\/Type \/Pages [^>]*\/Count (\d+)/)[1]);

test('reverse plan report', async () => {
  const { doc, text } = read(reverse);
  check(text);
  assert.equal(pages(text), 4);
  has(text, 'Reverse shoulder replacement plan: right shoulder', 'Name / hospital number', Gs.name, 'Superior anterior screw', 'Inferior posterior screw', 'Not used', '6\\260 retroversion', '4\\260 inferior tilt', '3 mm lower than the anatomic neck', '26\\260 assumed',
    'Borderline', 'Outside target', '8\\260 short of side', 'Greater tuberosity on acromion', 'Deltoid, middle', 'Estimated implant dimensions', 'doi:10.4055/cios20245', 'planning aid, not a medical device');
  const blob = doc.build();
  assert.equal(blob.type, 'application/pdf');
  assert.equal(blob.size, text.length);
  assert.equal((await blob.text()).slice(0, 5), '%PDF-');
});

test('hemiarthroplasty report', () => {
  const { text } = read(half);
  check(text);
  assert.equal(pages(text), 3);
  has(text, 'Pyrocarbon hemiarthroplasty plan', '46 x 17 mm', 'towards the back', 'not replaced', '31\\260 retroversion', '1 mm lateral');
  assert.ok(!text.includes('Glenosphere'));
});

test('missing images, motion and muscles', () => {
  for (const d of [reverse, half]) {
    const { text } = read({ ...d, images: {}, rom: null, muscles: null, version: null, notes: '' });
    check(text);
    assert.ok(pages(text) >= 2 && pages(text) <= 4);
    assert.ok(!text.includes('/Subtype /Image') && !text.includes('Simulated movement until'));
  }
  const { text } = read({ ...reverse, images: { front: 'data:image/jpeg;base64,AAAA' } });
  check(text);
  assert.ok(!text.includes('/Subtype /Image'));
});

test('text widths, transliteration and tables', () => {
  assert.equal(textWidth('AV 10', 10), (667 + 667 + 278 + 556 + 556) / 100);
  const doc = new PdfDoc({ footer: 'x ≥ 2 → (ok)' });
  doc.table([{ w: 60, label: 'N' }, { label: 'Text' }], Array.from({ length: 120 }, (_, i) => [String(i), 'row']));
  const text = Buffer.from(doc.bytes()).toString('latin1');
  assert.equal(doc.pages.length, 3);
  assert.equal(text.match(/\(Text\) Tj/g).length, 3); // header repeated on each page
  has(text, 'x >= 2 -> \\(ok\\)');
  assert.equal(doc.bytes().length, text.length); // building twice gives the same file
});
