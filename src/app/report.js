// The printed plan: what to have in theatre, where to put it, how it measures against the evidence, and what the numbers
// cannot tell. Written for the surgeon, readable in black and white. No patient name is known to the app.
import { PdfDoc, textWidth } from './pdf.js';
import { glenoid as glenoidSys, humerus as humerusSys, hemi as hemiSys, turnedHoles, holeName, centralLengths, PRESETS, val } from '../implants/catalogue.js';
import { TARGETS, ref } from '../evidence/evidence.js';

const NONE = '—';
const GREY = [0.32, 0.32, 0.32];
const num = Number.isFinite;

// ── wording ──
const trim = (v, dp) => String(Number(v.toFixed(dp)) || 0);
const fix = (v, dp = 0) => (num(v) ? trim(v, dp) : NONE);
const deg = (v) => (num(v) ? `${trim(v, 0)}°` : NONE);
const mm = (v) => (num(v) ? `${trim(v, Math.abs(v) < 10 ? 1 : 0)} mm` : NONE);
const size = (v) => trim(v, 1); // catalogue sizes such as 132.5 or 4.5
const pct = (v) => (num(v) ? `${trim(v, 0)}%` : NONE);
/** A signed value in words: way(-6, 'anteversion', 'retroversion') is '6° retroversion'. */
function way(v, plus, minus, fmt = deg, zero = 'neutral') {
  if (!num(v)) return NONE;
  const a = fmt(Math.abs(v));
  return parseFloat(a) === 0 ? zero : `${a} ${v > 0 ? plus : minus}`;
}
const version = (v) => way(v, 'anteversion', 'retroversion');
const tilt = (v) => way(v, 'superior tilt', 'inferior tilt');
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0] || '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Direction round the cut surface for an eccentric tray or head: 0 medial, 90 posterior. */
const around = (a) => ['medially, over the calcar', 'medially and towards the back', 'towards the back', 'laterally and towards the back', 'laterally', 'laterally and towards the front', 'towards the front', 'medially and towards the front'][Math.round((((a % 360) + 360) % 360) / 45) % 8];
/** Direction on the glenoid face: 0 superior, 90 anterior. */
const onFace = (a) => ['superiorly', 'superiorly and to the front', 'to the front', 'inferiorly and to the front', 'inferiorly', 'inferiorly and to the back', 'to the back', 'superiorly and to the back'][Math.round((((a % 360) + 360) % 360) / 45) % 8];

const MEASURE = {
  glenVersion: ['Baseplate version', version], glenInclination: ['Baseplate tilt', tilt], overhang: ['Glenosphere overhang below the rim', (v) => way(v, '', 'short of the rim', mm, '0 mm').trim()],
  seating: ['Baseplate seating on bone', pct], lateralisation: ['Lateralisation on the glenoid side', mm], distalisation: ['Change in arm length', (v) => way(v, 'longer', 'shorter', mm, 'unchanged')],
  lsa: ['Lateralisation shoulder angle', deg], dsa: ['Distalisation shoulder angle', deg], humRetroversion: ['Humeral retroversion', (v) => way(v, 'retroversion', 'anteversion')],
  screwLen: ['Inferior screw or central fixation length', mm], canalFill: ['Stem filling of the canal (ratio)', (v) => fix(v, 2)],
  headSizeDiff: ['Head diameter compared with native', (v) => way(v, 'larger', 'smaller', mm, 'same')], corDev: ['Centre of rotation from native', mm],
  headHeightAboveGT: ['Head top above greater tuberosity', (v) => way(v, 'above', 'below', mm, 'level')],
};
/** The target band in words. */
function band(id, good) {
  if (!good) return NONE;
  const [lo, hi] = good, u = TARGETS.find((t) => t.id === id)?.unit;
  if (id.startsWith('rom') || id === 'seating') return `at least ${size(lo)}${u === '%' ? '%' : '°'}`;
  if (id === 'canalFill') return `${hi.toFixed(2)} or less`;
  if (id === 'corDev') return `${size(hi)} mm or less`;
  if (id === 'headSizeDiff') return `within ${size(hi)} mm of native`;
  if (id === 'glenVersion') return `${version(lo)} to ${version(hi)}`;
  if (id === 'glenInclination') return `${tilt(lo)} to ${tilt(hi)}`;
  if (id === 'distalisation') return `${size(lo)} to ${size(hi)} mm longer`;
  if (id === 'headHeightAboveGT') return `${size(lo)} to ${size(hi)} mm above`;
  return `${size(lo)} to ${size(hi)}${u === 'deg' ? '°' : u ? ` ${u}` : ''}`;
}
const STATUS = { ok: 'In target', near: 'Borderline', out: 'Outside target' };
const statusCell = (s) => (STATUS[s] ? { t: STATUS[s], dot: s, bold: s !== 'ok' } : 'Not rated');

const POSTURE_NAMES = { neutral: 'average standing scapula', A: 'type A (upright)', B: 'type B (intermediate)', C: 'type C (round-backed)', plane: 'scapular plane only, no posture' };

// ── what was chosen from the catalogue ──
const byId = (a, id) => a?.find((x) => x.id === id) || a?.[0] || null;
function parts(plan) {
  if (plan.kind === 'hemi') {
    const sys = hemiSys(plan.hum.sys), head = byId(sys.heads, plan.hum.head), eccs = (head.ecc || []).map(val);
    const ecc = eccs.length ? eccs.reduce((a, b) => (Math.abs(b - (plan.hum.ecc ?? eccs[0])) < Math.abs(a - (plan.hum.ecc ?? eccs[0])) ? b : a)) : 0;
    return { hemi: true, hs: sys, head, ecc, stem: sys.stems ? byId(sys.stems, plan.hum.stem) : null };
  }
  const G = plan.glen, H = plan.hum, gs = glenoidSys(G.sys), hs = humerusSys(H.sys), plate = byId(gs.baseplates, G.plate), po = plate.post, opts = po.lOptions || [po.l];
  const post = po.type === 'screw' ? null : opts.reduce((a, b) => (Math.abs(val(b) - (G.post ?? val(opts[0]))) < Math.abs(val(a) - (G.post ?? val(opts[0]))) ? b : a));
  const cs = gs.centralScrew, central = centralLengths(gs, plate, post == null ? 0 : val(post)).length && G.central !== 0 ? { d: cs.d, l: G.central || cs.lengths[Math.floor(cs.lengths.length / 2)] } : null;
  return { hemi: false, gs, hs, plate, sphere: byId(gs.spheres, G.sphere), post, central, stem: hs.stems ? byId(hs.stems, H.stem) : null, tray: byId(hs.trays, H.tray), insert: byId(hs.inserts, H.insert), face: (() => { const i = byId(hs.inserts, H.insert), st = hs.stems ? byId(hs.stems, H.stem) : null; return i && i.angle != null ? { v: { v: val((st && st.angle) || hs.cutDeg) + val(i.angle), prov: 'published' } } : byId(hs.faceDeg, H.face); })() };
}

/** Dimensions in the chosen parts that are inferred, not published or measured. */
function estimates(p, plan) {
  const out = [];
  const add = (part, what, x, unit = ' mm') => { if (x && x.prov === 'estimated' && x.v) out.push([part, what, `${size(x.v)}${unit}`, x.note || NONE]); };
  if (!p.hemi) {
    const { plate, sphere: s, gs } = p;
    add('Baseplate', 'Diameter', plate.d); add('Baseplate', 'Width', plate.w); add('Baseplate', 'Height', plate.h); add('Baseplate', 'Thickness', plate.t);
    add('Baseplate', 'Lateral offset', plate.lat); add('Baseplate', 'Augment angle', plate.wedge?.deg, '°'); add('Baseplate', 'Back curve radius', plate.backR);
    add('Central peg or post', 'Diameter', plate.post.d); add('Central peg or post', 'Length', p.post);
    add('Central screw', 'Diameter', p.central?.d);
    add('Glenosphere', 'Diameter', s.d); add('Glenosphere', 'Bone face to sphere centre', s.cor); add('Glenosphere', 'Eccentricity', s.ecc); add('Glenosphere', 'Coverage beyond half sphere', s.cover, '°');
    add('Peripheral screws', 'Diameter', gs.screws.d); add('Peripheral screws', 'Hole circle radius', gs.screws.holeR); add('Peripheral screws', 'Angle range', gs.screws.lockAngle, '°');
    add('Tray', 'Height', p.tray?.h); add('Tray', 'Eccentricity', p.tray?.ecc);
    add('Liner', 'Diameter', p.insert?.d); add('Liner', 'Rim height', p.insert?.h); add('Liner', 'Cup depth', p.insert?.jump);
    add('Liner', 'Face angle', p.face?.v, '°');
    add('Humeral system', 'Metaphysis diameter', p.hs.meta?.d); add('Humeral system', 'Metaphysis depth', p.hs.meta?.depth);
  } else {
    add('Head', 'Diameter', p.head.d); add('Head', 'Height', p.head.h);
    (p.head.ecc || []).forEach((e) => { if (val(e) === p.ecc) add('Head', 'Offset', e); });
  }
  add('Humeral system', 'Cut angle', p.hs.cutDeg, '°'); add('Humeral system', 'Medial offset', p.stem?.medialOffset || p.hs.medialOffset);
  add('Stem', 'Length', p.stem?.len); add('Stem', 'Tip diameter', p.stem?.distal); add('Stem', 'Upper diameter', p.stem?.prox); add('Stem', 'Neck angle', p.stem?.angle, '°');
  return out;
}

export function buildReport(d) {
  const { summary: s, plan, out } = d, rom = d.rom || null, mus = d.muscles || null, img = d.images || {};
  const p = parts(plan), H = plan.hum, hemi = p.hemi, ex = out.extra || {}, side = s.side === 'L' ? 'left' : 'right';
  const doc = new PdfDoc({ footer: '3dplan - planning aid, not a medical device' }), W = doc.width, L = doc.left;
  const system = PRESETS.find((x) => x.id === plan.preset)?.label || (hemi ? p.hs.name : `${p.gs.maker} ${p.hs.name}`);

  // citations are numbered in order of first use and listed at the end
  const cites = [];
  const cite = (refs = []) => refs.map((doi) => { if (!cites.includes(doi)) cites.push(doi); return cites.indexOf(doi) + 1; });
  const short = (refs = []) => {
    if (!refs.length) return '';
    const names = refs.slice(0, 2).map((doi) => { const c = ref(doi).cite || doi, who = c.split(/ et al| &|,/)[0].split(' ')[0], year = c.match(/\b(19|20)\d\d\b/)?.[0]; return year ? `${who} ${year}` : who; });
    return ` (${names.join('; ')}${refs.length > 2 ? ' and others' : ''}; ${cite(refs).join(', ')})`;
  };

  const caption = (x, y, w, t) => doc.text(x + w / 2, y, t, { size: 7.5, color: GREY, align: 'center' });
  /** Images in one row, each with a caption; missing ones are left out. */
  const row = (items, h) => {
    const have = items.filter(([u]) => u);
    if (!have.length) return;
    doc.ensure(h + 16);
    const gap = 10, w = have.length > 1 ? (W - gap * (have.length - 1)) / have.length : W, y = doc.y;
    let tall = 0;
    have.forEach(([u, t], i) => { const x = L + i * (w + gap), dh = doc.image(u, { x, y, w, h }); if (dh) { caption(x, y - dh - 9, w, t); tall = Math.max(tall, dh); } });
    if (tall) doc.y = y - tall - 16;
  };
  const bullets = (items, o = {}) => items.forEach((t) => { const n = doc.wrap(t, W - 10, o.size || 8.5).length; doc.ensure(n * (o.size || 8.5) * 1.28); doc.text(L + 1, doc.y - (o.size || 8.5) * 0.9, '•', { size: o.size || 8.5 }); doc.para(t, { x: L + 10, size: 8.5, gap: 1.5, ...o }); });
  /** Two titled two-column tables side by side. */
  const pair = (a, b, { labelW = [96, 96], cols = null } = {}) => {
    const gap = 14, w = (W - gap) / 2, y = doc.y;
    let low = y;
    [a, b].forEach(([title, rows], i) => {
      const x = L + i * (w + gap);
      doc.y = y;
      doc.text(x, doc.y - 8, title, { size: 9, bold: true }); doc.y -= 12; doc.rule(doc.y, { x1: x, x2: x + w, color: [0.45, 0.45, 0.45] });
      const c = cols ? cols(w) : [{ w: labelW[i] }, { w: w - labelW[i] }];
      doc.table(c, rows, { x, size: 8.2, header: Boolean(cols), gap: 0, pad: 2.2 });
      low = Math.min(low, doc.y);
    });
    doc.y = low - 5;
  };

  // ═══ page 1: the plan ═══
  const title = hemi ? 'Pyrocarbon hemiarthroplasty plan' : 'Reverse shoulder replacement plan';
  doc.text(L, doc.y - 15, `${title}: ${side} shoulder`, { size: 16, bold: true });
  doc.y -= 21;
  doc.text(L, doc.y - 9, system, { size: 10.5 });
  doc.text(doc.right, doc.y - 9, [d.date, d.app && `3dplan ${d.app}`].filter(Boolean).join('  |  '), { size: 8, color: GREY, align: 'right' });
  doc.y -= 15;
  const m = s.demo || {};
  doc.text(L, doc.y - 9, [`Side: ${side}`, m.sex === 'F' ? 'Female' : m.sex === 'M' ? 'Male' : 'Sex not given', num(m.age) ? `${m.age} years` : 'age not given', num(m.heightCm) && `${m.heightCm} cm`, num(m.weightKg) && `${m.weightKg} kg`, num(m.bmi) && `BMI ${fix(m.bmi, 1)}`].filter(Boolean).join(',  '), { size: 9 });
  doc.y -= 24;
  const nameLabel = 'Name / hospital number:';
  doc.text(L, doc.y, nameLabel, { size: 9, bold: true });
  doc.line(L + textWidth(nameLabel, 9, true) + 6, doc.y - 2, doc.right, doc.y - 2, { color: [0, 0, 0], w: 0.6 });
  doc.y -= 6;

  // components
  const est = estimates(p, plan), flagged = new Set(est.map((e) => e[0]));
  const mark = (part, label) => (flagged.has(part) ? `${label} *` : label);
  const comp = [];
  const screwRows = [];
  if (!hemi) {
    comp.push(['Baseplate', mark('Baseplate', `${p.gs.name}, ${p.gs.maker}: ${p.plate.label}`)]);
    if (p.post) comp.push(['Central peg or post', mark('Central peg or post', `Diameter ${size(val(p.plate.post.d))} mm, length ${size(val(p.post))} mm`)]);
    if (p.central) comp.push(['Central screw', mark('Central screw', `Diameter ${size(val(p.central.d))} mm, length ${size(p.central.l)} mm`)]);
    comp.push(['Glenosphere', mark('Glenosphere', p.sphere.label)]);
    for (const [id, name] of turnedHoles(p.gs, p.plate, p.plate.wedge ? p.plate.wedge.dir ?? plan.glen.augDir ?? 0 : 0).map((h) => [h.id, holeName(h)])) {
      const sc = plan.glen.screws?.[id] || {}, q = ex.screws?.find((x) => x.id === id), on = q ? q.on : sc.on !== false;
      if (!on) { screwRows.push([name, NONE]); continue; }
      const dirs = [num(sc.up) && Math.round(sc.up) && way(sc.up, 'up', 'down'), num(sc.ant) && Math.round(sc.ant) && way(sc.ant, 'forward', 'back')].filter(Boolean);
      screwRows.push([name, mm(sc.l ?? q?.l), dirs.length ? list(dirs) : 'straight', q ? `${mm(q.inside)}${q.exit ? ', tip beyond the far cortex' : ''}` : NONE]);
    }
  }
  const humName = `${p.hs.name}, ${p.hs.maker}`;
  if (p.stem) comp.push(['Humeral stem', mark('Stem', `${humName}: ${p.stem.label}`)]);
  else comp.push(['Humeral component', `${humName}, ${p.hs.type}`]);
  if (hemi) comp.push(['Head', mark('Head', `${p.head.label} mm (diameter x height)${p.ecc ? `, offset ${size(p.ecc)} mm turned ${around(H.eccDir || 0)}` : ''}`)]);
  else {
    if (p.tray && p.tray.id !== 'none') comp.push(['Tray', mark('Tray', `${p.tray.label}${val(p.tray.ecc) && p.tray.dir == null ? `, offset turned ${around(H.trayDir || 0)}` : ''}`)]);
    comp.push(['Liner', mark('Liner', `${p.insert.label}${p.face ? `; face angle ${size(val(p.face.v))}°` : ''}`)]);
    if (H.spacer) comp.push(['Humeral spacer', `${size(H.spacer)} mm`]);
  }
  doc.heading('Implants to have ready');
  doc.table([{ w: 100 }, {}], comp.map(([a, b]) => [{ t: a, color: GREY }, { t: b, bold: true }]), { size: 8.3, header: false, gap: screwRows.length ? 1 : 4, pad: 2.2 });
  if (screwRows.length) {
    const cells = screwRows.map(([name, length, dirs, held]) => [{ t: `${name} screw`, color: GREY }, { t: length === NONE ? 'Not used' : `${length}, ${dirs === 'straight' ? 'straight' : `angled ${dirs}`}${held === NONE ? '' : ` (${held} in bone)`}` }]);
    const two = [];
    for (let k = 0; k < cells.length; k += 2) two.push([...cells[k], ...(cells[k + 1] || ['', ''])]);
    doc.table([{ w: 98 }, { w: W / 2 - 98 }, { w: 98 }, {}], two, { size: 8.2, header: false, pad: 2.2, gap: 4 });
  }
  if (est.length) doc.para('* Uses at least one estimated dimension. See "Estimated implant dimensions" and check against the maker\'s templates.', { size: 7.5, color: GREY, gap: 0 });

  // key positions
  const v = d.version, nat = v ? `${way(v.deg, 'retroversion', 'anteversion')}${num(v.sd) ? ` (± ${fix(v.sd)}°)` : ''}` : `${deg(plan.nativeRetro ?? 26)} assumed`;
  const natFrom = v ? v.label || v.method || 'measured on the scan' : 'Population average; the elbow was not measured';
  const cut = way(H.cut, 'higher than the anatomic neck', 'lower than the anatomic neck', mm, 'at the anatomic neck');
  const cutDeg = val(p.stem?.angle ?? (p.hs.faceDeg?.find((f) => f.id === H.face) || {}).cut ?? p.hs.cutDeg) || s.humerus?.nsa;
  const humRows = [
    ['Cut height', cut], ['Cut angle (neck-shaft)', num(cutDeg) ? `${size(cutDeg)}°` : NONE],
    ['Retroversion', `${way(H.retro, 'retroversion', 'anteversion')} relative to forearm`], ...(H.varus || H.flex ? [['Stem tilt', [H.varus ? way(H.varus, 'varus', 'valgus') : null, H.flex ? `tip ${way(H.flex, 'back', 'forward')}` : null].filter(Boolean).join(', ')]] : []),
    ['Native retroversion', nat], ['How obtained', natFrom],
    ...(Math.abs(H.ml || 0) >= 0.5 ? [['Stem entry', way(H.ml, 'medial', 'lateral', mm)]] : []),
    ...(Math.abs(H.ap || 0) >= 0.5 ? [['Stem entry', way(H.ap, 'posterior', 'anterior', mm)]] : []),
  ];
  let glenRows, glenTitle = 'Glenoid';
  if (!hemi) {
    const G = plan.glen, shift = [Math.abs(G.si || 0) >= 0.25 && way(G.si, 'higher', 'lower', mm), Math.abs(G.ap || 0) >= 0.25 && way(G.ap, 'forward', 'back', mm)].filter(Boolean);
    glenRows = [
      ['Version', version(G.version)], ['Inclination', tilt(G.tilt)],
      ['Seating depth', way(G.depth, 'deeper than the face centre', 'proud of the face centre', mm, 'at the face centre')],
      ['Reaming', `up to ${mm(ex.reamMax)} deep, ${fix(ex.reamMl, 1)} mL of bone`],
      ['On bone', `${pct(out.m?.seating?.value)} of the baseplate`],
      ['Overhang', MEASURE.overhang[1](out.m?.overhang?.value)],
      ['Baseplate centre', shift.length ? `${list(shift)}, from glenoid centre` : 'at the glenoid centre'],
      ...(p.plate.wedge ? [['Augment', `thick side ${onFace(G.augDir || 0)}`]] : []),
      ...(Math.abs(G.roll || 0) >= 1 ? [['Rotation', `superior screw turned ${way(G.roll, 'to the back', 'to the front')}`]] : []),
      ...(val(p.sphere.ecc) ? [['Eccentric offset', Math.round(G.eccRoll || 0) ? `${deg(Math.abs(G.eccRoll))} from inferior towards the ${G.eccRoll > 0 ? 'front' : 'back'}` : 'inferior']] : []),
    ];
  } else {
    const h = ex.hemi || {};
    glenTitle = 'Head against native anatomy';
    glenRows = [
      ['Glenoid', 'not replaced'], ['Centre of rotation', `${mm(h.corDev)} from native`],
      ['Medial or lateral', way(h.corMed, 'medial', 'lateral', mm, 'unchanged')], ['Height', way(h.corUp, 'higher', 'lower', mm, 'unchanged')],
      ['Native head diameter', num(h.nativeR) ? mm(2 * h.nativeR) : NONE], ['Above tuberosity', way(h.aboveGT, 'above', 'below', mm, 'level')],
      ['Fit on cut bone', h.cover ? `largest ${way(h.cover.max, 'overhang', 'shortfall', mm, 'flush')}` : NONE],
    ];
  }
  const warnings = [...(out.warnings || []), ...(s.bone || []).filter((b) => b.level === 'warn').map((b) => (cite(b.refs), b.text)), ...(s.scan || []).map((w) => w.text || w)];
  if (warnings.length) { doc.heading('Warnings', 11, 24); bullets(warnings); }
  doc.heading('Key positions', 11, 110);
  pair([glenTitle, glenRows.map(([a, b]) => [{ t: a, color: GREY }, b])], ['Humerus', humRows.map(([a, b]) => [{ t: a, color: GREY }, b])], { labelW: [88, 100] });

  // images, sized so that the table below still fits on the page
  const entries = Object.entries(out.m || {}).filter(([id]) => MEASURE[id]);
  const measures = entries.map(([id, x]) => { const t = TARGETS.find((q) => q.id === id); cite((x.refs || t?.refs)?.slice(0, 2)); return [MEASURE[id][0], { t: MEASURE[id][1](x.value), bold: true }, band(id, x.good || t?.good), statusCell(x.status)]; });
  const front = img.front || img.glenoid, sideImg = img.side || img.humerus;
  if (front || sideImg) {
    const room = doc.y - doc.bottom - (measures.length + 1) * 13.4 - 30 - 18; // heading, gaps and captions
    const h = Math.min(200, room >= 80 ? room : 150);
    row([[front, img.front ? 'Planned implants, front view' : 'Glenoid component'], [sideImg, img.side ? 'Planned implants, side view' : 'Humeral component']], h);
  }
  doc.heading('Measurements against evidence targets', 11, 50);
  doc.table([{ w: 190, label: 'Measurement' }, { w: 105, label: 'This plan' }, { label: 'Target' }, { w: 82, label: 'Result' }], measures, { size: 8.2, pad: 2.2, gap: 3 });

  // ═══ page 2: anatomy and radiographs ═══
  doc.page();
  const g = s.glenoid || {}, h = s.humerus || {}, j = s.joint || {}, dn = s.density || {}, po = s.posture || {}, N = s.native || {};
  const usual = (id) => { const r = N[id]?.ref; return r ? `${size(r[0])} ± ${size(r[1])}` : NONE; };
  const cols = (w) => [{ w: w - 148, label: ' ' }, { w: 84, label: 'This patient' }, { w: 64, label: 'Usual' }];
  const lab = (rows) => rows.map(([a, b, c]) => [{ t: a, color: GREY }, b, { t: c || '', color: GREY }]);
  doc.heading('Anatomy from the CT', 12, 200);
  pair(['Glenoid and joint', lab([
    ['Version', version(g.version), usual('glenVersion') === NONE ? '' : version(N.glenVersion.ref[0])],
    ['Inclination, whole', tilt(g.inclination), num(N.glenInclination?.ref?.[0]) ? tilt(N.glenInclination.ref[0]).replace(' tilt', '') : ''],
    ['Inclination, lower part', tilt(g.rsaAngle)],
    ['Before wear: version', version(g.preVersion)], ['Before wear: inclination', tilt(g.preInclination)],
    ['Height, mm', fix(g.height), usual('glenoidHeight')], ['Width, mm', fix(g.width), usual('glenoidWidth')],
    ['Wear depth', mm(g.wear)], ['Wear type, Walch-like', g.walch ? `${g.walch} (suggested)` : NONE], ['Wear type, Favard-like', g.favard ? `${g.favard} (suggested)` : NONE],
    ['Vault depth', mm(g.vault)],
    ['Head position', num(j.subluxation) ? `${fix(j.subluxation)}% posterior` : NONE, '50%'],
    ['Critical shoulder angle', deg(j.csa)], ['Acromion to head', mm(j.ahd)], ['Acromion thickness', mm(j.acromion)],
  ])], ['Humerus, bone and posture', lab([
    ['Head diameter, mm', fix(h.headD), usual('headDiameter')], ['Head before wear, mm', fix(h.headPreD)],
    ['Neck-shaft angle, °', fix(h.nsa), usual('neckShaft')], ['Medial offset', mm(h.offset)],
    ['Above tuberosity, mm', fix(h.headAboveGT), usual('headHeightAboveGT')],
    ['Shaft length scanned', mm(h.shaftLen)],
    ['Head density, HU', fix(dn.head)], ['Metaphysis density, HU', fix(dn.meta)], ['Tuberosity density, HU', fix(dn.gt)],
    ['Glenoid surface, HU', fix(dn.subchondral)], ['Glenoid vault, HU', fix(dn.vault)], ['Humeral cortex', mm(dn.cortex)],
    ['Posture type', po.type ? `${po.type} (suggested)` : NONE], ['Scapular internal rotation', deg(po.scapIR)], ['Scapular tilt, as scanned', way(po.tilt, 'forward', 'back')],
  ])], { cols });
  doc.para('Wear and posture types are automatic suggestions; confirm them on the images. Percentages for head position: 50% is centred, higher is posterior. "Usual" is the published mean ± standard deviation. The scan is taken lying down.', { size: 7.5, color: GREY });
  if (s.bone?.length) bullets(s.bone.map((b) => `${b.text}${b.refs?.length ? short(b.refs) : ''}`));

  const q = s.muscles?.muscles || {};
  const muscleRows = [['supraspinatus', 'Supraspinatus'], ['infraspinatus', 'Infraspinatus'], ['teres_minor', 'Teres minor'], ['subscapularis', 'Subscapularis'], ['deltoid', 'Deltoid']].filter(([k]) => q[k]).map(([k, name]) => {
    const x = q[k];
    return [name, pct(x.fat), num(x.grade) ? `about grade ${x.grade}` : 'not assessed', k === 'deltoid' ? (num(x.thickness) ? `${mm(x.thickness)} thick` : NONE) : num(x.areaCm2) ? `${fix(x.areaCm2, 1)} cm² area` : NONE];
  });
  if (muscleRows.length) {
    doc.heading('Cuff and deltoid quality', 11, 90);
    doc.table([{ w: 130, label: 'Muscle' }, { w: 90, label: 'Fat in muscle' }, { w: 130, label: 'Goutallier-like' }, { label: 'Size' }], muscleRows, { size: 8.3, gap: 3 });
    if (s.muscles.note) doc.para(`${s.muscles.note} Tendon tears cannot be seen.`, { size: 7.5, color: GREY });
  }
  if (img.xray || img.xrayBefore) {
    doc.ensure(230);
    doc.heading('Radiograph views simulated from the CT', 11, 200);
    row([[img.xrayBefore, 'Before surgery'], [img.xray, 'With the planned implants']], Math.max(190, Math.min(260, doc.y - doc.bottom - 16)));
  }

  // ═══ motion, muscles, advice ═══
  const tips = [...(out.tips || []), ...(rom?.tips || [])].filter((t, i, a) => a.findIndex((u) => u.text === t.text) === i);
  // close-ups not already used on page 1 go with the motion picture
  const views = [[img.motion, 'Simulated motion'], [img.front && img.glenoid, 'Glenoid component'], [img.side && img.humerus, 'Humeral component'], [img.contact, out.contact ? `Baseplate: ${Math.round(out.contact.pct)}% on bone` : '']];
  if (rom || mus) doc.page();
  if (rom) {
    const o = rom.opts || {}, t = rom.table || {};
    doc.heading('Simulated movement until bone or implant touches', 12, 200);
    doc.para([
      `Scapular posture: ${POSTURE_NAMES[o.posture] || o.posture || NONE}`,
      `internal rotation ${deg(o.ir)}, forward tilt ${deg(o.tilt)}, ${way(o.up, 'upward', 'downward')} rotation.`,
    ].join('; ') + ` Resting arm abduction ${deg(o.hara)}. ${o.rhythm ? `The scapula moves with the arm (ratio ${fix(o.shr, 1)} to 1).` : 'The scapula is held still.'}`, { size: 8.5 });
    const moves = [['abd', 'Abduction', 'romAbd'], ['scap', 'Elevation in the scapular plane'], ['flex', 'Flexion', 'romFlex'], ['ext', 'Extension', 'romExt'], ['add', 'Adduction', 'romAdd'], ['er0', 'External rotation, arm at side', 'romER0'], ['ir0', 'Internal rotation, arm at side', 'romIR0'], ['er60', 'External rotation at 60° abduction'], ['ir60', 'Internal rotation at 60° abduction'], ['irb', 'Internal rotation, hand behind back']];
    doc.table([{ w: 150, label: 'Movement' }, { w: 68, label: 'Free range' }, { w: 62, label: 'Target' }, { w: 80, label: 'Result' }, { label: 'What touches' }], moves.filter(([k]) => t[k]).map(([k, name, id]) => {
      const r = t[k], tg = id && rom.m?.[id];
      const range = r.none ? 'none' : k === 'add' && r.angle < 0 ? `${deg(-r.angle)} short of side` : `${deg(r.angle)}${r.limit ? ' or more' : ''}`;
      const site = r.site ? `${cap(r.site.part)} on ${r.site.fixed}${r.none ? ', in contact throughout' : ''}` : 'no contact found';
      if (id) cite(tg?.refs?.slice(0, 2));
      return [name, { t: range, bold: true }, tg?.good ? band(id, tg.good) : NONE, tg ? statusCell(tg.status) : 'Not rated', site];
    }));
    const rest = rom.rest || t.rest;
    if (rom.elev) {
      const E = rom.elev, names = { abd: 'To the side', scap: 'Scapular plane', flex: 'To the front' }, L = { acromion: 'A', glenoid: 'G', coracoid: 'C', clavicle: 'K' }; cite(['10.1016/j.jse.2026.12.025']);
      doc.para('Elevation with the arm rotated, and the bone that stops it (A acromion, G glenoid, C coracoid, K clavicle)', { size: 8.5, gap: 2 });
      doc.table([{ w: 84, label: 'Arm rotation' }, ...E.rots.map((e) => ({ w: 42, label: e ? `${Math.abs(e)}° ${e < 0 ? 'int' : 'ext'}` : 'neutral' })), { label: 'Mean' }], E.rows.map((q) => [names[q.id], ...q.cells.map((c) => (c.angle == null ? `none ${L[c.bone] || ''}` : `${c.angle}° ${L[c.bone] || ''}`)), { t: `${E.mean[q.id]}°`, bold: true }]), { size: 7.8, pad: 2, gap: 4 });
    }
    if (rest) doc.para(rest.site ? `With the arm at rest the ${rest.site.part} already touches the ${rest.site.fixed}.` : 'With the arm at rest there is no contact.', { size: 8.5 });
  }
  row(views, rom && mus ? 125 : 200);
  if (mus?.groups) {
    const at = (a) => mus.angles?.indexOf(a) ?? -1, i30 = at(30), i60 = at(60);
    const arm = (x, k, i) => { const a = x.native?.[i]?.[k], b = x.rev?.[i]?.[k]; return num(a) && num(b) ? `${fix(a)} -> ${fix(b)} mm` : NONE; };
    const rows = Object.values(mus.groups).filter((x) => num(x.dL)).map((x) => [x.label, `${way(x.dL, 'longer', 'shorter', mm, 'unchanged')}${num(x.L0) && x.L0 && Math.round(x.dL) ? ` (${fix(Math.abs((100 * x.dL) / x.L0))}%)` : ''}`, arm(x, 'abd', i30), arm(x, 'abd', i60), arm(x, 'er', i30)]);
    if (rows.length) {
      doc.heading('Muscles: before and with the plan', 11, 120);
      doc.table([{ w: 120, label: 'Muscle' }, { w: 101, label: 'Length change' }, { w: 96, label: 'Lift lever, 30°' }, { w: 96, label: 'Lift lever, 60°' }, { label: 'Rotation lever, 30°' }], rows, { size: 8.3, gap: 3 });
      doc.para('Lever arms are given as scanned shoulder to planned shoulder, at 30° and 60° of abduction at the ball joint. Positive lifts the arm (lift lever) or turns it outwards (rotation lever); negative does the opposite.', { size: 7.5, color: GREY });
    }
    const c = mus.capacity || {};
    const caps = [['abduction', 'deltoid lifting the arm'], ['externalRotation', 'external rotation'], ['internalRotation', 'internal rotation'], ['cuffAbduction', 'cuff lifting the arm']]
      .filter(([k]) => c[k]?.native > 0.05).map(([k, name]) => `${name} ${fix((100 * c[k].rev) / c[k].native)}%`);
    if (caps.length) doc.para(`Estimated strength compared with the scanned shoulder: ${list(caps)}. Use these to compare plans; they do not predict strength after surgery.`, { size: 8.5 });
    doc.para(`These are model estimates from typical muscle attachments fitted to this patient, assuming the tendons are intact.${mus.estimated ? ' Part of the bone was outside the scan, so they are less certain here.' : ''}`, { size: 7.5, color: GREY });
  }
  const bal = d.balance;
  if (bal && !hemi) {
    const m = bal.motion, D = bal.deltoid, B = bal.bone, J = bal.joint, zone = { III: 'spine and its base (Levy III)', II: 'middle of the acromion (Levy II)', I: 'front of the acromion (Levy I)' }, pc = (v) => `${Math.round(100 * v)} of 100`, G = bal.groups, mus3 = [['subscapularis', 'subscapularis'], ['infraspinatus', 'infraspinatus'], ['teres_minor', 'teres minor']].filter(([k]) => G[k]).map(([k, t]) => `${t} ${way(G[k].longer, 'longer', 'shorter', mm, 'unchanged')}`);
    doc.heading('Balance of motion, muscle tension and bone load', 11, 130);
    doc.table([{ w: 118, label: 'Part' }, { w: 60, label: 'Rating' }, { label: 'Finding' }], [
      ['Motion with the scapula', pc(bal.parts.motion), `Arm to ${fix(m.elevation)}°, external rotation ${fix(m.er)}°, ${m.tasks.done} of ${m.tasks.n} daily tasks${m.tasks.done < m.tasks.n ? ` (not free: ${m.tasks.rows.filter((r) => r.extra === null || r.extra > 10).map((r) => r.label.toLowerCase()).join(', ')})` : ''}`],
      ['Muscle tension', pc(bal.parts.tension), `Deltoid fibres at ${fix(D.front, 2)} of their best length at rest (before ${fix(D.before, 2)}); ${fix(100 * D.effort)}% of its strength holds the arm up. At rest: ${mus3.join(', ')}`],
      ['Acromion and spine', pc(bal.parts.bone), `Load ${fix(B.ratio, 1)} times that of the patient's own shoulder, highest at the ${zone[B.zone]}`],
      ['Stability', pc(bal.parts.stability), num(J.angle) ? `Joint force up to ${fix(J.angle)}° off the middle of the cup, whose edge is at ${fix(J.edge)}°` : NONE],
      ['Clearance', pc(bal.parts.clearance), `${mm(bal.over)} below the glenoid, ${mm(bal.lat)} lateral`],
    ], { size: 8.3, gap: 3 });
    doc.para('From a model of 32 strands of the deltoid, the cuff, and the bone cross-sections in this scan. Made to compare plans in this patient; it does not predict strength or a fracture.', { size: 7.5, color: GREY });
  }
  if (tips.length) {
    doc.heading('Points to consider', 11, 40);
    bullets(tips.map((t) => `${{ warn: 'Check: ', tip: 'Consider: ' }[t.level] || 'Note: '}${t.text}${short(t.refs)}`));
  }
  if (d.notes?.trim()) { doc.heading('Surgeon\'s notes', 11, 30); doc.para(d.notes.trim(), { size: 9 }); }

  // ═══ limits and sources ═══
  if (est.length) {
    doc.heading('Estimated implant dimensions', 11, 70);
    const sysNotes = hemi ? [] : [p.central && p.gs.centralScrew.note, /length/i.test(p.gs.note || '') && p.gs.note].filter(Boolean);
    doc.para(`These values are not published by the maker. Check them against the maker's templates before surgery.${sysNotes.length ? ` ${sysNotes.join('. ').replace(/\.\./g, '.').replace(/\.?$/, '.')}` : ''}`, { size: 8.5 });
    doc.table([{ w: 100, label: 'Part' }, { w: 120, label: 'Dimension' }, { w: 48, label: 'Used', align: 'right' }, { label: 'How it was estimated' }], est, { size: 7.8 });
  }
  doc.heading('Limits of this plan', 11, 60);
  bullets([
    'This is a planning aid, not a medical device. The surgeon makes every decision and checks it at operation.',
    'Bone outlines, landmarks and measurements are found automatically. Check them on the CT slices.',
    'CT density (HU) is not calibrated. It depends on the scanner and settings.',
    'The movement simulation shows contact of bone and implant only. It includes no soft tissue, so it is not the range the patient will reach.',
    'Implant shapes are modelled from published sizes, drawings and pictures, not from the maker\'s files, and some dimensions are estimated. Confirm sizes with the maker\'s templates and have neighbouring sizes available.',
    'Targets come mostly from small or indirect studies. Meeting them does not guarantee a result.',
  ]);
  if (cites.length) {
    doc.heading('Sources', 11, 40);
    cites.forEach((doi, i) => {
      if (i === cites.length - 5) doc.ensure(5 * 9.4); // never leave one or two lines alone on a last page
      doc.para(`${i + 1}. ${ref(doi).cite || 'Source'}. doi:${doi}`, { size: 7, gap: 0.4 });
    });
  }
  return doc;
}
