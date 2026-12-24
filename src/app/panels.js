// Side panel: what to implant, how it measures, the patient, motion, muscles and files.
import { PRESETS, glenoid, humerus, hemi } from '../implants/catalogue.js';
import { TARGETS, MUSCLE, ref } from '../evidence/evidence.js';
import REGISTRY from '../evidence/registry.json';
import { POSTURE_PRESETS, ARM } from '../shoulder/posture.js';
import { MAX_PLANS, planNames } from './plans.js';
import { el, card, fold, kv, field, chips, check, stepper, select, fmt, sgn, words } from './dom.js';
import { controlsFor, compsOf, COMPONENTS } from './controls.js';
import { romMapChart, dumbbell, bandBar, profileChart, STRETCH } from './charts.js';
import { CUFFS } from '../shoulder/cuffs.js';
import { OPTIMA } from '../evidence/optima.js';

const num = Number.isFinite, btn = (t, on, attrs = {}) => el('button', { type: 'button', class: `btn small ${attrs.class || ''}`, onclick: on, disabled: attrs.disabled, title: attrs.title }, t);
export const cites = (refs = []) => (refs.length ? el('span', { class: 'refs' }, refs.map((d, i) => { const r = ref(d); return [i ? '; ' : '', el('a', { href: `https://doi.org/${d}`, target: '_blank', rel: 'noopener noreferrer', title: [r.title, r.quote].filter(Boolean).join('\n\n') }, r.cite || d)]; })) : null);
const sexWord = (s) => (s === 'F' ? 'woman' : s === 'M' ? 'man' : 'patient');

export const TABS = {
  plan: [['plan', 'Plan'], ['plans', 'Compare'], ['patient', 'Patient'], ['tips', 'Tips'], ['files', 'Files']],
  xray: [['plan', 'Plan'], ['plans', 'Compare'], ['patient', 'Patient'], ['tips', 'Tips'], ['files', 'Files']], slices: [['plan', 'Plan'], ['plans', 'Compare'], ['patient', 'Patient'], ['tips', 'Tips'], ['files', 'Files']],
  motion: [['motion', 'Motion'], ['compare', 'Compare spheres']], muscles: [['muscles', 'Muscles']],
};
export function panelFor(app, tab) { return { plan: planTab, plans: plansTab, patient: patientTab, tips: tipsTab, files: filesTab, motion: motionTab, compare: compareTab, muscles: muscleTab }[tab](app); }

// ═══ plan ═══
const FOCUS = ['isa-inlay', 'isa-onlay', 'humelock2', 'fx-v135', 'aetos'];
export function presetSelect(value, on, kind = null) {
  const o = (l) => l.map((p) => ({ v: p.id, t: p.label })), rev = PRESETS.filter((p) => p.tag === 'reverse');
  return select([...(kind !== 'hemi' ? [{ group: 'Reverse', items: o(rev.filter((p) => FOCUS.includes(p.id))) }, { group: 'Reverse, by registry use', items: o(rev.filter((p) => !FOCUS.includes(p.id))) }] : []), ...(kind !== 'reverse' ? [{ group: 'Pyrocarbon hemiarthroplasty', items: o(PRESETS.filter((p) => p.tag === 'hemi')) }] : [])], value, on, { 'aria-label': 'Implant system' });
}
/** What makes this scan unfit for planning, above everything else. */
function scanAlert(scan) { const bad = scan.filter((w) => w.level === 'bad'); return bad.length ? card('About this scan', el('div', { class: 'warnings' }, bad.map((w) => el('div', { class: 'w bad', role: 'alert' }, el('b', { class: 'mk' }, '!'), w.text)))) : null; }
function planTab(app) {
  const { st } = app, P = st.plan, hs = P.kind === 'reverse' ? humerus(P.hum.sys) : null, gl = hs ? (hs.glenoids || []) : [], other = P.kind === 'reverse' ? 'hemi' : 'reverse';
  return [
    scanAlert(st.a.summary.scan),
    card('Implant',
      chips([{ v: 'reverse', t: 'Reverse' }, { v: 'hemi', t: 'Pyrocarbon hemi' }], P.kind, (v) => v === other && app.auto(st.lastOf[v] || (v === 'hemi' ? 'flex-pyc' : 'isa-inlay')), 'Procedure'),
      field('System', presetSelect(P.preset, (v) => app.auto(v), P.kind)),
      gl.length > 1 && field('Glenoid side', select(gl.map((k) => ({ v: k, t: glenoid(k).name })), P.glen.sys, (v) => app.auto(PRESETS.find((p) => p.humerus === P.hum.sys && p.glenoid === v)?.id || P.preset))),
      registryLine(P.preset),
      el('div', { class: 'row gap wrap' }, btn('Plan again automatically', () => app.auto(P.preset), { title: 'Discards your adjustments (Undo brings them back)' })),
      el('p', { class: 'small muted' }, 'Another system chosen here replaces this plan. To keep both, use “Plan another implant” above.')),
    balanceCard(app),
    measures(app),
    ...compsOf(P).map((c) => fold(COMPONENTS[c] === 'Pyrocarbon head' ? 'Head' : COMPONENTS[c], !!st.open[c], ...controlsFor(app, c))).map((f, i) => { const c = compsOf(P)[i]; f.dataset.comp = c; if (st.sel === c) f.classList.add('sel'); f.addEventListener('toggle', () => { st.open[c] = f.open; }); return f; }),
  ];
}
function registryLine(id) {
  const e = REGISTRY.presets[id]; if (!e) return el('p', { class: 'small muted' }, 'None of the five national registries that publish results by implant lists this system yet.');
  const R = REGISTRY.registries, rows = Object.entries(e).map(([k, x]) => { const y = x.cpr && ['10', '7', '5', '3', '1'].find((q) => x.cpr[q]), v = y && x.cpr[y]; return el('tr', {}, el('td', {}, el('a', { href: R[k].url, target: '_blank', rel: 'noopener noreferrer', title: `${R[k].report}${x.ref ? `, ${x.ref}` : ''}` }, R[k].country)), el('td', {}, x.n.toLocaleString('en')), el('td', {}, x.cpr && x.cpr['5'] ? `${x.cpr['5'][0]}%` : x.rate ? `${x.rate[0]} per 100 yr` : '—'), el('td', {}, v && y !== '5' ? `${v[0]}% at ${y} yr` : '—')); });
  return el('details', { class: 'glw' }, el('summary', { class: 'small muted' }, 'Revision rates in national registries'), el('div', { class: 'tw' }, el('table', { class: 't' }, el('thead', {}, el('tr', {}, ['Registry', 'Implanted', 'Revised at 5 yr', 'Longest'].map((t) => el('th', {}, t)))), el('tbody', {}, rows))), el('p', { class: 'refs' }, 'Case mix and definitions differ between countries: compare within a registry.'));
}
const show = (id, v) => { const u = (TARGETS.find((t) => t.id === id) || {}).unit; if (id === 'canalFill') return fmt(v, 2); if (id === 'seating') return fmt(v, 0, '%'); if (id === 'glenVersion') return words(v, 'antev.', 'retrov.'); if (id === 'glenInclination') return words(v, 'sup.', 'inf.'); if (u === 'deg' || id === 'romElev') return fmt(v, 0, '°'); return fmt(v, 1, ' mm'); };
const SHORT = { glenVersion: 'Baseplate version', glenInclination: 'Baseplate tilt', overhang: 'Overhang below the glenoid', seating: 'Baseplate on bone', lateralisation: 'Glenoid lateralisation', distalisation: 'Arm lengthening', lsa: 'Lateralisation angle (LSA)', dsa: 'Distalisation angle (DSA)', humRetroversion: 'Humeral retroversion', canalFill: 'Stem filling', screwLen: 'Longest inferior or central screw', headSizeDiff: 'Head size against native', corDev: 'Centre of rotation shift', headHeightAboveGT: 'Head above tuberosity', romAbd: 'Abduction', romAdd: 'Adduction past the side', romFlex: 'Flexion', romExt: 'Extension', romER0: 'External rotation', romIR0: 'Internal rotation', romElev: 'Elevation, mean over arm rotations' };
const STATUS = { ok: 'in target', near: 'borderline', out: 'outside target', none: 'not rated' };
function measureRow(id, x, st) {
  const t = TARGETS.find((q) => q.id === id) || {}, tgt = x.good && `${show(id, x.good[0])} to ${show(id, x.good[1])}`, top = x.good && x.good[1] >= 90 && id.startsWith('rom');
  const d = el('details', { class: 'ms', open: !!st.openM[id] }, el('summary', {}, el('i', { class: `st ${x.status}`, role: 'img', 'aria-label': STATUS[x.status], title: STATUS[x.status] }), el('span', {}, SHORT[id] || x.label), x.good && num(x.value) ? bandBar(x.value, x.good, x.warn) : el('span'), el('span', { class: 'v' }, show(id, x.value))),
    el('div', { class: 'more' }, el('span', {}, `Target ${top ? `at least ${show(id, x.good[0])}` : tgt || 'not set'}. ${x.why || ''}`), t.strength ? el('span', {}, `Evidence: ${t.strength}.${t.note ? ` ${t.note}` : ''}`) : null, cites(x.refs)));
  d.addEventListener('toggle', () => { st.openM[id] = d.open; }); return d;
}
function measures(app) {
  const { st } = app, M = st.out.m, bad = Object.values(M).filter((x) => x.status === 'out').length, near = Object.values(M).filter((x) => x.status === 'near').length, r = st.rom, ex = st.out.extra;
  return card(['Measurements', el('span', { class: 'spacer' }), el('span', { class: 'small muted' }, bad ? `${bad} outside target` : near ? `${near} borderline` : 'All in target')],
    st.out.warnings.length ? el('div', { class: 'warnings' }, st.out.warnings.map((w) => { const bad = st.out.outside && st.out.outside.texts.includes(w); return el('div', { class: `w ${bad ? 'bad' : ''}`, role: bad ? 'alert' : null }, bad ? el('b', { class: 'mk' }, '!') : null, w); })) : null,
    el('div', {}, Object.entries(M).filter(([, x]) => num(x.value)).map(([id, x]) => measureRow(id, x, st))),
    r ? el('div', {}, el('div', { class: 'sub' }, 'Simulated motion', el('span', { class: 'spacer' }), btn('Open', () => app.view('motion'), { class: 'ghost' })), Object.entries(r.m).filter(([id]) => id !== 'romElev').map(([id, x]) => measureRow(id, x, st))) : el('p', { class: 'small muted' }, 'Simulated motion follows in a moment.'),
    ex.reamMl != null ? kv([['Bone reamed', `${fmt(ex.reamMl, 1)} ml, up to ${fmt(ex.reamMax, 1)} mm`], ['Correction', `${fmt(Math.abs(ex.corrV), 0)}° version, ${fmt(Math.abs(ex.corrT), 0)}° tilt`], ['Bone density under the plate', fmt(ex.seatHU, 0, ' HU')], num(ex.scanLong) ? ['Arm lengthening with the arm as in the scanner', fmt(ex.scanLong, 0, ' mm')] : null, ex.stem && ex.stem.cortex ? ['Cortex beside the stem', fmt(ex.stem.cortex, 1, ' mm')] : null]) : ex.hemi ? kv([['Centre of rotation, medial', sgn(ex.hemi.corMed, 1, ' mm')], ['Centre of rotation, up', sgn(ex.hemi.corUp, 1, ' mm')], ['Native head (fitted)', fmt(2 * ex.hemi.nativeR, 1, ' mm across')]]) : null);
}

// ═══ balance: motion, tension, bone load, stability and clearance on one card ═══
const ZONE = { III: 'at the spine and its base (Levy III)', II: 'at the middle of the acromion (Levy II)', I: 'at the front of the acromion (Levy I)' };
const mark = (g) => el('i', { class: `fx ${g === false ? 'bad' : g ? 'good' : ''}`, 'aria-label': g === false ? 'worse' : g ? 'better' : 'changed' }, g === false ? '✗' : g ? '✓' : '•');
const said = (l, none = 'No difference that matters.') => (l && l.length ? el('span', { class: 'fxs' }, l.map((e) => el('span', {}, mark(e.good), e.text))) : el('span', { class: 'small muted' }, none));
function balanceCard(app) {
  const { st } = app, B = st.bal, hemiP = st.plan.kind === 'hemi'; if (hemiP) return null; const busy = st.advBusy || st.tuneBusy;
  const state = (v) => (v >= 0.66 ? 'ok' : v >= 0.38 ? 'near' : 'out'), row = (name, v, text, why) => el('div', { class: 'bal', title: why }, el('span', { class: 'bal-n' }, name), el('span', { class: 'meter', role: 'img', 'aria-label': `${name}: ${Math.round(100 * v)} of 100` }, el('i', { class: state(v), style: { width: `${Math.max(3, Math.round(100 * v))}%` } })), el('span', { class: 'bal-t' }, text));
  const m = B && B.motion, d = B && B.deltoid;
  return card(['Balance', el('span', { class: 'spacer' }), el('span', { class: 'small muted' }, 'against the patient’s own shoulder')],
    B ? [
      row('Motion', B.parts.motion, `Arm to ${fmt(m.elevation, 0)}° with the scapula, external rotation ${fmt(m.er, 0)}°, ${m.tasks.done} of ${m.tasks.n} daily tasks`, 'Until bone or implant touches, the scapula taking its usual share'),
      row('Muscle tension', B.parts.tension, `Deltoid fibres at ${fmt(d.front, 2)} of their best length at rest (before ${fmt(d.before, 2)}), ${sgn(d.longer, 0, ' mm')}`, 'Best between about 1.08 and 1.24. Shorter: weak and loose. Longer: weaker, stiff, and more load on the acromion'),
      row('Acromion and spine', B.parts.bone, `Load ${fmt(B.bone.ratio, 1)} times that of the own shoulder, highest ${ZONE[B.bone.zone]}`, 'Bending strain from the pull of the deltoid, over the bone cross-sections in this scan. A usual reverse gives 1.3 to 2 in this model: useful to compare plans, not as a limit'),
      B.joint.angle != null ? row('Stability', B.parts.stability, `Joint force up to ${fmt(B.joint.angle, 0)}° off the middle of the cup; its edge is at ${fmt(B.joint.edge, 0)}°`, 'Lower is more stable. A deeper liner moves the edge out') : null,
      row('Clearance', B.parts.clearance, `${fmt(B.over, 1)} mm below the glenoid, ${fmt(B.lat, 1)} mm lateral`, 'At least 3 mm below and 4 mm lateral are aimed for'),
    ] : el('p', { class: 'small muted' }, 'Working out muscles and bone load.'),
    B && st.diff ? el('div', { class: 'lastfx' }, el('b', {}, 'Your last change: '), said(st.diff)) : null,
    el('div', { class: 'row gap wrap' }, btn(st.advBusy ? 'Trying' : 'Suggest changes', () => app.advise(), { disabled: busy || !B, title: 'Tries about 15 nearby changes, one at a time, and says what each gives and takes' }), btn(st.tuneBusy ? 'Searching' : 'Fine-tune for this patient', () => app.tune(), { disabled: busy || !B, title: 'Searches sphere, height, neck angle, liner, cut and rotation for the best balance. Undo brings your plan back' })),
    st.prompt && B ? el('div', { class: 'lastfx' }, el('div', { class: 'row' }, el('b', {}, `A larger sphere would help here: ${st.prompt.name.replace(/^Glenosphere /, '')}`), el('span', { class: 'spacer' }), btn('Use', () => app.applyPlan(st.prompt.plan), { class: 'ghost' })), el('span', { class: 'small' }, 'The automatic plan keeps to the small sphere outside a large skeleton. '), said(st.prompt.effects)) : null,
    st.tuned ? el('div', { class: 'tuned' }, el('b', { class: 'small' }, st.tuned.auto ? (st.tuned.steps.length ? `Chosen for this shoulder after ${st.tuned.tried} trials:` : `The usual configuration stands after ${st.tuned.tried} trials.`) : st.tuned.steps.length ? `${st.tuned.tried} configurations tried. Changed:` : `${st.tuned.tried} configurations tried: nothing better was found.`), st.tuned.steps.length ? el('ul', { class: 'small tech' }, st.tuned.steps.map((s) => el('li', {}, `${s.name}. `, said(s.effects)))) : null) : null,
    st.adv ? adviceList(app) : null,
    el('p', { class: 'refs' }, 'A model of the muscles and bone, for comparing plans in this patient. It does not predict strength or a fracture.'));
}
function adviceList(app) {
  const { st } = app, A = st.adv, better = A.list.filter((x) => x.gain > 0.004), rest = A.list.filter((x) => x.gain <= 0.004), item = (x) => el('li', {}, el('div', { class: 'row' }, el('b', {}, x.name), el('span', { class: 'spacer' }), btn('Use', () => app.applyPlan(x.plan), { class: 'ghost', disabled: st.advStale })), said(x.effects));
  return el('div', { class: 'advice' }, st.advStale ? el('p', { class: 'small muted' }, 'The plan has changed since: ask again.') : null,
    better.length ? [el('b', { class: 'small' }, 'Worth considering'), el('ul', { class: 'advl' }, better.slice(0, 4).map(item))] : el('p', { class: 'small' }, 'No single change improves the balance.'),
    rest.length ? el('details', { class: 'glw' }, el('summary', { class: 'small muted' }, `${rest.length} other changes, and what they cost`), el('ul', { class: 'advl' }, rest.map(item))) : null,
    A.slips.length ? el('details', { class: 'glw' }, el('summary', { class: 'small muted' }, 'If theatre differs a little from the plan'), el('ul', { class: 'advl' }, A.slips.map((x) => el('li', {}, el('b', {}, x.name), said(x.effects, 'Hardly any loss.')))), el('p', { class: 'refs' }, 'Baseplates end up about 5° and 3 to 4 mm from the plan on average, with or without patient-specific guides. '), cites(['10.1016/j.jse.2025.11.014', '10.1007/s00590-023-03546-6'])) : null);
}

// ═══ several plans ═══
/** Above the panel in every view: the plans of this scan, and a way to add one. */
export function plansBar(app, names) {
  const { st } = app, used = new Set([...st.plans.map((s) => s.plan.preset), st.plan.preset]), full = st.plans.length >= MAX_PLANS, next = () => FOCUS.find((id) => !used.has(id)) || (PRESETS.find((p) => !used.has(p.id)) || PRESETS[0]).id, set = (v) => { st.adding = v; app.panel(); };
  return [
    names.length > 1 ? el('div', { class: 'chips', role: 'group', 'aria-label': 'Plans for this scan' }, names.map((t, i) => el('button', { type: 'button', class: `chip ${i === st.cur ? 'on' : ''}`, 'aria-pressed': String(i === st.cur), onclick: () => app.open(i) }, t))) : null,
    st.adding ? el('div', { class: 'row gap wrap' }, presetSelect(st.adding, set), btn(st.addBusy ? 'Placing' : 'Add plan', () => app.add(st.adding), { class: 'primary', disabled: st.addBusy }), btn('Cancel', () => set(null), { class: 'ghost', disabled: st.addBusy }))
      : el('div', { class: 'row gap wrap' }, btn('Plan another implant', () => set(next()), { disabled: full, title: full ? `Up to ${MAX_PLANS} plans for one scan` : 'Keeps this plan and makes a second one for the same scan' }), st.removed && !full ? btn(`Bring back ${planNames([st.removed.plan])[0]}`, () => app.restore(), { class: 'ghost' }) : null),
  ];
}
const COMPARED = ['romAbd', 'romFlex', 'romElev', 'romAdd', 'romExt', 'romER0', 'romIR0', 'distalisation', 'lateralisation', 'lsa', 'dsa', 'overhang', 'seating', 'canalFill', 'headSizeDiff', 'corDev', 'headHeightAboveGT'];
function plansTab(app) {
  const { st } = app, plans = st.plans.map((s, i) => (i === st.cur ? st.plan : s.plan)), names = planNames(plans), S = app.scores(), at = (s, id) => s && ((s.m || {})[id] || (s.rom || {})[id]), on = (i) => (i === st.cur ? 'on' : '');
  const cell = (s, id, i) => { const x = at(s, id); return el('td', { class: on(i) }, !s || (id.startsWith('rom') && !s.rom) ? '…' : x && num(x.value) ? [x.status !== 'none' ? el('i', { class: `st ${x.status}`, role: 'img', 'aria-label': STATUS[x.status], title: STATUS[x.status] }) : null, show(id, x.value)] : '—'); };
  return [card('Compare plans', el('div', { class: 'tw' }, el('table', { class: 't plans-t' },
    el('thead', {}, el('tr', {}, el('th', {}), names.map((t, i) => el('th', { class: on(i), scope: 'col' }, i === st.cur ? t : el('button', { type: 'button', class: 'row', title: 'Open this plan', onclick: () => app.open(i) }, t))))),
    el('tbody', {}, COMPARED.filter((id) => S.some((s) => { const x = at(s, id); return x && num(x.value); })).map((id) => el('tr', {}, el('td', {}, SHORT[id]), S.map((s, i) => cell(s, id, i)))),
      el('tr', {}, el('td', {}, 'Warnings'), S.map((s, i) => el('td', { class: on(i), title: s && s.warnings.length ? s.warnings.join('\n') : null }, s ? s.warnings.length || 'none' : '…'))),
      el('tr', {}, el('td', {}), names.map((t, i) => el('td', {}, btn('Remove', () => app.remove(i), { class: 'ghost', title: `Remove ${t}` }))))))),
  el('p', { class: 'small muted' }, 'Every plan is tested with the same scapular posture, resting arm and native version. Motion is until bone or implant touches.', plans.some((p) => p.kind === 'hemi') && plans.some((p) => p.kind === 'reverse') ? ' A hemi moves around the native joint centre and has no motion targets, so do not rank it against a reverse by these angles.' : ''))];
}

// ═══ patient ═══
function patientTab(app) {
  const { st } = app, s = st.a.summary, g = s.glenoid, h = s.humerus, j = s.joint, d = s.demo, nat = (id) => { const n = s.native[id]; return n ? el('small', {}, ` usual ${fmt(n.ref[0], 0)} ± ${fmt(n.ref[1], 0)}`) : null; };
  const inp = (k, label, unit, lo, hi) => field(label, el('input', { type: 'number', min: lo, max: hi, value: num(d[k]) ? d[k] : '', placeholder: unit, onchange: (e) => { const v = e.target.value === '' ? null : Math.min(hi, Math.max(lo, +e.target.value)); app.demo({ [k]: v }); } }));
  return [
    card(['Patient', el('span', { class: 'spacer' }), el('span', { class: 'small muted' }, 'from the scan header, editable')],
      el('div', { class: 'grid2' }, inp('age', 'Age (years)', 'years', 0, 115), field('Sex', select([{ v: '', t: 'Not given' }, { v: 'F', t: 'Female' }, { v: 'M', t: 'Male' }], d.sex || '', (v) => app.demo({ sex: v || null }))), inp('heightCm', 'Height (cm)', 'cm', 90, 230), inp('weightKg', 'Weight (kg)', 'kg', 20, 300)),
      d.bmi ? el('p', { class: 'small muted' }, `BMI ${fmt(d.bmi, 1)}. A higher BMI holds the arm further from the side: consider raising the resting angle under Motion.`) : null,
      field('Rotator cuff', select(Object.entries(CUFFS).map(([v, c]) => ({ v, t: c.label })), d.cuff || 'supra', (v) => app.demo({ cuff: v })), el('small', { class: 'muted' }, ' for the muscle and load model')),
      check('Contrast was given for this scan', !!d.contrast, (v) => app.demo({ contrast: v }), 'Contrast makes muscle look denser and hides fat')),
    s.scan.length || s.bone.length ? card('Bone quality and scan', el('div', { class: 'warnings' }, s.scan.map((w) => el('div', { class: `w ${w.level === 'bad' ? 'bad' : 'note'}` }, w.text || w)), s.bone.map((w) => el('div', { class: `w ${w.level === 'bad' ? 'bad' : ''}`, title: w.why }, w.text, w.refs && w.refs.length ? [el('br'), cites(w.refs)] : null)))) : card('Bone quality', el('p', { class: 'small' }, 'No warning from the density measurements.')),
    fold('Bone density', false, kv([['Glenoid, first 5 mm', fmt(s.density.subchondral, 0, ' HU')], ['Glenoid vault', fmt(s.density.vault, 0, ' HU')], ['Vault depth at the centre', fmt(s.density.vaultDepth, 0, ' mm')], ['Cysts or voids in the vault', fmt(s.density.lowShare, 0, '%')], ['Humeral head', fmt(s.density.head, 0, ' HU')], ['Metaphysis', fmt(s.density.meta, 0, ' HU')], ['Greater tuberosity', fmt(s.density.gt, 0, ' HU')], ['Lesser tuberosity', fmt(s.density.lt, 0, ' HU')], ['Humeral cortex', fmt(s.density.cortex, 1, ' mm')]]), el('p', { class: 'refs' }, 'HU depend on the scanner, the kernel and contrast. The cut-offs come from small series.')),
    versionCard(app),
    card('Glenoid', kv([['Version', [words(g.version, 'antev.', 'retrov.'), g.preVersion != null ? el('small', {}, ` before wear ${words(g.preVersion, 'antev.', 'retrov.')}`) : null]], ['Inclination', [words(g.inclination, 'superior', 'inferior')]], ['Inclination, lower half (RSA angle)', words(g.rsaAngle, 'superior', 'inferior')], ['Height', [fmt(g.height, 1, ' mm'), nat('glenoidHeight')]], ['Width', [fmt(g.width, 1, ' mm'), nat('glenoidWidth')]], ['Deepest wear', fmt(g.wear, 1, ' mm')], ['Wear pattern (Walch)', g.walch, '', 'Suggested from version, two-faced wear and head position'], ['Superior wear (Favard)', g.favard]]), el('p', { class: 'refs' }, 'The patterns are automatic suggestions: confirm them on the slices.')),
    card('Humerus and joint', kv([['Head diameter', [fmt(h.headD, 1, ' mm'), nat('headDiameter')]], ['Neck-shaft angle', [fmt(h.nsa, 0, '°'), nat('neckShaft')]], ['Medial head offset', fmt(h.offset, 1, ' mm')], ['Head above greater tuberosity', fmt(h.headAboveGT, 1, ' mm')], ['Head position on the glenoid', `${fmt(j.subluxation, 0)}% ${j.subluxation > 55 ? 'posterior' : j.subluxation < 45 ? 'anterior' : 'centred'}`], ['Space under the acromion', fmt(j.ahd, 1, ' mm')], ['Acromion thickness', fmt(j.acromion, 1, ' mm')], ['Critical shoulder angle', fmt(j.csa, 0, '°')], ['Shaft in the scan', fmt(h.shaftLen, 0, ' mm')]])),
    card('Scapular posture', kv([['Internal rotation, lying down', fmt(s.posture.scapIR, 0, '°')], ['Posture type (suggested)', `${s.posture.type}: ${{ A: 'upright', B: 'intermediate', C: 'round-backed' }[s.posture.type]}`]]), el('p', { class: 'small muted' }, 'The motion test uses the average standing scapula of this type, because a scan is taken lying down.')),
  ];
}
function versionCard(app) {
  const { st } = app, v = st.a.summary.version, P = st.plan, man = !!P.nativeManual, now = P.nativeRetro;
  return card(['Native humeral version', el('span', { class: 'spacer' }), el('span', { class: 'small muted' }, man ? 'entered by hand' : v.method)],
    kv([[v.method === 'measured' ? 'Measured' : 'Estimated', `${words(v.deg, 'retrov.', 'antev.')} ± ${fmt(v.sd, 0)}°`], man ? ['Used in the plan', words(now, 'retrov.', 'antev.')] : null, v.method === 'measured' && num(v.estimate) ? ['Shape estimate, for comparison', words(v.estimate, 'retrov.', 'antev.')] : null]),
    el('p', { class: 'small muted' }, `${v.label.charAt(0).toUpperCase()}${v.label.slice(1)}.${v.method === 'estimated' ? ` In 234 bone models the average error was ${fmt(v.mae, 0)}°, against ${fmt(v.constMae, 0)}° when the same value is assumed for everyone. In 33 CT scans it was 8°.` : ''}`),
    stepper('Version to use', Math.round(now), { min: -40, max: 100, show: (x) => words(x, 'retrov.', 'antev.') }, (x) => app.nativeVersion(x)),
    man ? btn(`Back to ${v.method === 'measured' ? 'the measured' : 'the estimated'} value`, () => app.nativeVersion(null)) : null,
    v.method === 'measured' ? null : cites(['10.1016/j.jseint.2026.101775', '10.1002/jor.70209']));
}

// ═══ tips ═══
function tipsTab({ st }) {
  const L = { warn: 'Take care', tip: 'Suggestion', info: 'Good to know' }, seen = new Set(), rank = { warn: 0, tip: 1, info: 2 }, own = [...((st.bal && st.bal.tips) || []), ...((st.rom && st.rom.tips) || st.out.tips)].filter((t) => !seen.has(t.id) && seen.add(t.id)).sort((a, b) => rank[a.level] - rank[b.level]), sys = st.plan.kind === 'hemi' ? hemi(st.plan.hum.sys) : humerus(st.plan.hum.sys), tech = sys.technique || [];
  return [
    card(['For this patient and plan', el('span', { class: 'spacer' }), el('span', { class: 'small muted' }, `${own.length}`)], own.length ? own.map((t) => el('div', { class: `tipc ${t.level}` }, el('b', {}, `${L[t.level]}: ${t.when.charAt(0).toLowerCase()}${t.when.slice(1)}`), t.text, cites(t.refs))) : el('p', { class: 'small' }, 'Nothing stands out.')),
    optimumCard(st.plan),
    tech.length ? card(`Technique: ${sys.name}`, el('ul', { class: 'small tech' }, tech.map((t) => el('li', {}, typeof t === 'string' ? t : t.t || t.text)))) : null,
    sys.note ? card('About the size data', el('p', { class: 'small muted' }, sys.note)) : null,
  ];
}

/** What the simulations found for this system, with what the maker and the papers say. */
function optimumCard(P) {
  const o = OPTIMA[P.preset]; if (!o) return null;
  return card('Best configuration in simulation', el('p', { class: 'small' }, o.text), o.table ? el('table', { class: 't' }, el('tbody', {}, o.table.map(([k, v]) => el('tr', {}, el('td', {}, k), el('td', { class: 'l' }, v))))) : null, o.notes && o.notes.length ? el('ul', { class: 'small tech' }, o.notes.map((n) => el('li', {}, n.t, n.refs ? cites(n.refs) : null))) : null,
    el('p', { class: 'refs' }, 'Medians of the automatic plan on eight CT shoulders; the findings come from about 50 trial configurations in each of eight. A starting point: the patient in front of you comes first.'));
}

// ═══ motion ═══
const ROWS = [['abd', 'Abduction', 'romAbd'], ['add', 'Adduction past the side', 'romAdd'], ['scap', 'Elevation in the scapular plane'], ['flex', 'Flexion', 'romFlex'], ['ext', 'Extension', 'romExt'], ['er0', 'External rotation at rest', 'romER0'], ['ir0', 'Internal rotation at rest', 'romIR0'], ['er60', 'External rotation at 60°'], ['ir60', 'Internal rotation at 60°'], ['irb', 'Hand behind the back']];
function motionTab(app) {
  const { st } = app, o = st.plan.rom, r = st.rom, s = st.a.summary, rest = o.count === 'rest' ? o.hara : 0, set = (f) => app.change((p) => f(p.rom), { rom: true }), off = { abd: -rest, add: rest, scap: -rest };
  const norm = o.posture === 'neutral' && !o.hara, own = o.posture === s.posture.type;
  const slider = (label, k, lo, hi, text, title) => { const val = el('span', { class: 'val' }, text(o[k])), i = el('input', { type: 'range', min: lo, max: hi, step: 1, value: o[k], oninput: () => { val.textContent = text(+i.value); }, onchange: () => set((q) => { q[k] = +i.value; if (k !== 'hara' && k !== 'shr') q.posture = 'custom'; }) }); return el('label', { class: 'fld', title }, el('span', { class: 'row' }, label, el('span', { class: 'spacer' }), val), i); };
  return [
    armCard(app),
    card('Scapula and resting arm',
      chips([{ v: 'own', t: 'This patient', title: 'Scapular posture type suggested from the scan' }, { v: 'norm', t: 'Normalised', title: 'Average standing scapula and a vertical arm: compares plans and patients on equal terms' }], norm ? 'norm' : own ? 'own' : null, (v) => set((q) => { const t = v === 'norm' ? 'neutral' : s.posture.type, p = POSTURE_PRESETS[t]; Object.assign(q, { posture: t, ir: p.ir, tilt: p.tilt, up: p.up, ...(v === 'norm' ? { hara: 0, count: 'trunk' } : q.hara ? {} : { hara: 12 }) }); }), 'Posture'),
      field('Posture', select([...Object.entries(POSTURE_PRESETS).map(([v, p]) => ({ v, t: v === s.posture.type ? `${p.label} (suggested)` : p.label })), ...(o.posture === 'custom' ? [{ v: 'custom', t: 'Custom' }] : [])], o.posture, (v) => set((q) => { const p = POSTURE_PRESETS[v]; if (p) Object.assign(q, { posture: v, ir: p.ir, tilt: p.tilt, up: p.up }); }))),
      slider('Resting abduction of the arm (HARA)', 'hara', 0, 45, (v) => `${v}°`, 'Rotation, flexion and extension are tested from this position'),
      el('div', { class: 'row gap wrap' }, el('span', { class: 'small muted' }, 'Measured on standing films: 12 ± 8° on average.'), o.hara !== 12 ? btn('Use 12°', () => set((q) => { q.hara = 12; }), { class: 'ghost' }) : null, cites(['10.1016/j.jseint.2025.05.001'])),
      field('Count abduction and adduction from', chips([{ v: 'trunk', t: 'The vertical' }, { v: 'rest', t: 'The resting arm' }], o.count === 'rest' ? 'rest' : 'trunk', (v) => set((q) => { q.count = v; }), 'Zero of the angles')),
      el('details', { class: 'glw' }, el('summary', { class: 'small muted' }, 'Fine-tune the posture'), slider('Internal rotation', 'ir', 0, 75, (v) => `${v}°`), slider('Forward tilt', 'tilt', -10, 50, (v) => `${v}°`), slider('Upward rotation', 'up', -40, 30, (v) => words(v, 'up', 'down'), '14° down is the average standing scapula (SHARA 104 with a vertical arm)')),
      check('Let the scapula follow the arm', !!o.rhythm, (v) => set((q) => { q.rhythm = v; }), 'Scapulohumeral rhythm: the scapula rotates upwards as the arm rises'),
      o.rhythm ? slider('Joint to scapula ratio', 'shr', 1, 4, (v) => `${v} : 1`) : null),
    card('Motion until contact',
      r ? el('table', { class: 't' }, el('thead', {}, el('tr', {}, el('th', {}, 'Movement'), el('th', {}, 'Reaches'), el('th', { class: 'l' }, 'Stopped by'))), el('tbody', {}, ROWS.filter(([k]) => r.table[k]).map(([k, label, id]) => { const x = r.table[k], m = id && r.m[id]; return el('tr', { class: st.poseKey === k ? 'on' : '' }, el('td', {}, el('button', { type: 'button', class: 'row', title: 'Move the arm to this limit', onclick: () => app.goto(k) }, label)), el('td', {}, m ? el('i', { class: `st inline-st ${m.status}`, title: STATUS[m.status] }) : null, `${x.angle + (off[k] || 0)}°`), el('td', { class: 'l small muted' }, x.site ? `${x.site.part} on ${x.site.fixed}` : x.startBlocked ? 'contact at rest' : 'nothing')); }))) : el('p', { class: 'small muted' }, 'Moving the arm'),
      r ? kv([['Least gap at rest', fmt(Math.max(0, r.rest.clearance), 1, ' mm'), r.rest.clearance < 0 ? 'bad' : ''], ['Scapulohumeral angle at rest (SHARA)', fmt(r.rest.shara, 0, '°')]]) : null,
      r && r.rest.clearance < 0 ? el('div', { class: 'w bad' }, `The arm touches at rest${r.rest.site ? `: ${r.rest.site.part} on ${r.rest.site.fixed}` : ''}.`) : null,
      el('p', { class: 'refs' }, 'Bone and implant contact only. Muscles, capsule and scars stop the arm earlier, and planning software tends to overestimate rotation.')),
    r && r.elev ? elevationCard(app, r.elev) : null,
    r ? card('Free motion', chips([{ v: 0, t: 'Abduction' }, { v: 1, t: 'Flexion' }], st.mapSel, (v) => { st.mapSel = v; app.panel(); }, 'Plane'), romMapChart(r.maps[st.mapSel], st.pose && st.pose.plane === r.maps[st.mapSel].plane ? st.pose : null, (p) => app.pose({ el: p.el, er: p.er, plane: r.maps[st.mapSel].plane }), { offset: st.mapSel ? 0 : rest })) : null,
  ];
}
/** Three sliders that move the arm. The track shows where the arm is free and, hatched, where bone or implant would touch, the other two angles staying as they are. */
const AXES = [['el', 'Elevation from the vertical', 'below 0° across the body'], ['plane', 'Plane', '−90° behind, 0° side, 90° front'], ['er', 'Rotation', 'internal −, external +']], deg = (v) => `${v < 0 ? '−' : ''}${Math.abs(Math.round(v))}°`;
let armUi = null;
function armCard(app) {
  const { st } = app, on = !!st.rom, rows = AXES.map(([k, label, hint]) => {
    const [a, b] = ARM[k], at = (v) => `calc(8px + (100% - 16px) * ${((v - a) / (b - a)).toFixed(4)})`, val = el('span', { class: 'val' }), ends = [0, 1].map(() => el('span', { class: 'lim' })), marks = [0, 1].map(() => el('i', { class: 'mark', hidden: true })), track = el('span', { class: 'track' });
    const i = el('input', { type: 'range', min: a, max: b, step: 1, disabled: !on, 'aria-label': label, oninput: () => app.arm(k, +i.value), onchange: () => app.armDone(), onpointerdown: () => { st.armHeld = true; const free = () => { st.armHeld = false; removeEventListener('pointerup', free); removeEventListener('pointercancel', free); }; addEventListener('pointerup', free); addEventListener('pointercancel', free); } });
    const set = (arm, L) => {
      const v = Math.round(arm[k]), q = L && L[k]; if (+i.value !== v) i.value = v; const hit = q && !q.runs.some(([p, r]) => v >= p && v <= r); val.textContent = `${deg(v)}${hit ? ', contact' : ''}`; val.classList.toggle('bad', !!hit);
      track.style.backgroundImage = q ? `linear-gradient(to right, transparent 0${q.runs.map(([p, r]) => [p === a ? '0%' : at(p), r === b ? '100%' : at(r)]).map(([p, r]) => `, transparent ${p}, var(--free) ${p}, var(--free) ${r}, transparent ${r}`).join('')}), repeating-linear-gradient(135deg, var(--stop) 0 3px, var(--stop-2) 3px 6px)` : 'none';
      const run = q && q.at >= 0 ? q.runs[q.at] : null; let said = '';
      ends.forEach((e, n) => { const s = run && q.sites[n], t = !q ? '' : !run ? (n ? '' : 'Contact everywhere') : s ? `${s.part.replace('component ', '')} on ${s.fixed}` : 'no contact'; marks[n].hidden = !s; if (s) marks[n].style.left = at(run[n]); e.textContent = ''; if (run) e.append(el('b', {}, deg(run[n])), t); else e.append(t); e.title = s ? `${n ? 'Highest' : 'Lowest'} free angle ${deg(run[n])}, then ${t}` : ''; if (run) said += `, ${n ? 'to' : 'free from'} ${deg(run[n])}`; });
      i.setAttribute('aria-valuetext', `${deg(v)}${hit ? ', in contact' : ''}${said}`);
    };
    return { set, node: el('div', { class: 'arm' }, el('div', { class: 'row' }, el('span', { title: hint }, label, el('small', {}, hint)), el('span', { class: 'spacer' }), val), el('div', { class: 'rail' }, track, ...marks, i), el('div', { class: 'ends' }, ends)) };
  });
  const root = card(['Move the arm yourself', el('span', { class: 'spacer' }), btn(st.playing ? 'Stop' : 'Play', () => app.play(), { disabled: !on, title: 'Runs through abduction, flexion, extension and rotation, each to its limit' }), btn('Back to rest', () => app.pose(null), { disabled: !on, class: 'ghost' })],
    ...rows.map((r) => r.node), el('p', { class: 'small muted' }, 'Hatched: bone or implant would touch, with the other two angles as they are now.'));
  armUi = { root, rows, play: root.querySelector('button') }; paintArm(st); return root;
}
/** Bring the sliders and their marks up to date without rebuilding the panel. */
export function paintArm(st) { if (!armUi) return; const a = st.arm || { el: st.plan.rom.hara, plane: 0, er: 0 }; for (const r of armUi.rows) r.set(a, st.limits); armUi.play.textContent = st.playing ? 'Stop' : 'Play'; }
/** Highest elevation with the arm held in each rotation, and the bone that stops it. A press shows that contact. */
const BONES = { acromion: 'A', glenoid: 'G', coracoid: 'C', clavicle: 'K', none: '' };
function elevationCard(app, E) {
  const { st } = app, NAMES = { abd: 'To the side', scap: 'Scapular plane', flex: 'To the front' }, turn = (e) => (e ? `${Math.abs(e)}° ${e < 0 ? 'internal' : 'external'} rotation` : 'neutral rotation'), used = Object.keys(BONES).filter((b) => BONES[b] && E.count[b]);
  return card('Elevation with the arm rotated',
    el('div', { class: 'tw' }, el('table', { class: 'elev' },
      el('thead', {}, el('tr', {}, el('th', {}), el('th', { colspan: 4 }, '← internal'), el('th', {}, ''), el('th', { colspan: 4 }, 'external →')), el('tr', {}, el('th', {}), E.rots.map((e) => el('th', { scope: 'col' }, `${Math.abs(e)}`)))),
      el('tbody', {}, E.rows.map((row) => el('tr', {}, el('th', { scope: 'row' }, NAMES[row.id], el('small', {}, `mean ${E.mean[row.id]}°`)), row.cells.map((c) => { const key = `${row.id}${c.er}`, what = c.angle == null ? `no free elevation, ${c.bone} in contact` : `${c.angle}°, ${c.bone ? `stopped by the ${c.bone}` : 'no contact'}`; return el('td', {}, el('button', { type: 'button', class: `ec ${c.bone || 'free'} ${st.poseKey === key ? 'on' : ''}`, title: `${NAMES[row.id]}, ${turn(c.er)}: ${what}`, 'aria-label': `${NAMES[row.id]}, ${turn(c.er)}: ${what}`, onclick: () => { const a = (c.angle || 0) + (c.bone ? 1 : 0); app.pose({ el: a, plane: row.plane, er: c.er, ...(row.id === 'flex' ? { swing: a } : {}) }, { key }); } }, c.angle == null ? '–' : c.angle, el('small', {}, BONES[c.bone || 'none'] || '\u00a0'))); })))))),
    el('p', { class: 'small keys' }, used.map((b) => el('span', {}, el('i', { class: `ec ${b}` }), `${BONES[b]} ${b}, ${Math.round((100 * E.count[b]) / E.n)}%`))),
    el('p', { class: 'small muted' }, 'Degrees until bone or implant touches. When checking for impingement in theatre, turn the arm as well: neutral rotation alone misses early contact on the glenoid and coracoid. In a simulation of 20 healthy shoulders these stopped the arm at 51° and 41°, the acromion at 79°.'), cites(['10.1016/j.jse.2026.12.025']));
}
function compareTab(app) {
  const { st } = app, L = st.cmp; if (st.plan.kind === 'hemi') return [card('Compare glenospheres', el('p', { class: 'small' }, 'A hemiarthroplasty has no glenosphere.'))];
  return [card('Compare glenospheres', el('p', { class: 'small muted' }, 'Every size that has a matching liner, tested with the current position and posture. The order rewards the movements patients use, elevation also with the arm rotated (Mean), and penalises excessive lengthening, little clearance below the glenoid, and size or lateralisation that brings little. Angles in degrees.'), btn(st.cmpBusy ? 'Testing' : L ? 'Test again' : 'Test all sizes', () => app.compare(), { disabled: st.cmpBusy, class: 'primary' }),
    L ? el('div', { class: 'tw' }, el('table', { class: 't cmp-t' }, el('thead', {}, el('tr', {}, [['Sphere'], ['Abd'], ['Flex'], ['Mean', 'Elevation, mean over all arm rotations and planes'], ['Add'], ['Ext'], ['ER'], ['IR'], ['Longer, mm'], ['']].map(([t, title]) => el('th', { title }, t)))), el('tbody', {}, L.map((x) => el('tr', { class: x.id === st.plan.glen.sphere ? 'on' : '' }, el('td', {}, x.label), [x.abd, x.flex, x.elev, x.add, x.ext, x.er, x.ir].map((v) => el('td', {}, String(v))), el('td', {}, fmt(x.distal, 0)), el('td', {}, x.id === st.plan.glen.sphere ? 'chosen' : btn('Use', () => app.setSphere(x.id, x.insert)))))))) : null, L && st.cmpStale ? el('p', { class: 'small muted' }, 'The plan has changed since this test.') : null)];
}

// ═══ muscles ═══
const MUS = { deltoid_anterior: 'Deltoid, front', deltoid_middle: 'Deltoid, middle', deltoid_posterior: 'Deltoid, back', supraspinatus: 'Supraspinatus', infraspinatus: 'Infraspinatus', teres_minor: 'Teres minor', subscapularis: 'Subscapularis' };
function muscleTab(app) {
  const { st } = app, q = st.a.summary.muscles, m = st.mus, k = m ? m.angles.indexOf(st.musAng) : 0, axis = st.musAxis;
  const qual = Object.entries(q.muscles || {}), name = { ...MUS, deltoid: 'Deltoid' }, state = (g) => (g == null ? '—' : ['normal', 'a little fat', 'some fat', 'as much fat as muscle', 'more fat than muscle'][g]);
  return [
    card('Muscle quality in the scan', q.usable ? el('table', { class: 't' }, el('thead', {}, el('tr', {}, ['Muscle', 'Fat', 'Area', 'Goutallier (est.)'].map((t) => el('th', {}, t)))), el('tbody', {}, qual.map(([id, x]) => el('tr', {}, el('td', {}, name[id] || id), el('td', {}, fmt(x.fat, 0, '%')), el('td', {}, num(x.areaCm2) ? `${fmt(x.areaCm2, 1)} cm²` : num(x.thickness) ? `${fmt(x.thickness, 0)} mm thick` : '—'), el('td', {}, x.grade == null ? '—' : `${x.grade}, ${state(x.grade)}`))))) : el('p', { class: 'small' }, 'Too little of the muscles is in this scan to judge them.'), el('p', { class: 'small muted' }, q.note), cites(MUSCLE.fatFractionByGoutallier.refs)),
    m ? card('Leverage before and after',
      el('div', { class: 'row gap wrap' }, chips([{ v: 'abd', t: 'Lifting' }, { v: 'er', t: 'Rotation' }], axis, (v) => { st.musAxis = v; app.panel(); }, 'Movement'), chips(m.angles.map((a) => ({ v: a, t: `${a}°` })), st.musAng, (v) => { st.musAng = v; app.panel(); }, 'Abduction of the joint')),
      dumbbell(Object.entries(m.groups).map(([id, g]) => ({ label: MUS[id], a: g.native[k] && g.native[k][axis], b: g.rev[k] && g.rev[k][axis] })), axis === 'abd' ? {} : { zero: 'turns in', pos: 'turns out' }),
      el('table', { class: 't' }, el('thead', {}, el('tr', {}, ['Muscle', 'Before', 'Planned', 'Length'].map((t) => el('th', {}, t)))), el('tbody', {}, Object.entries(m.groups).map(([id, g]) => el('tr', {}, el('td', {}, el('i', { class: 'sw', style: { background: app.colours[id] } }), MUS[id]), el('td', {}, fmt(g.native[k][axis], 0, ' mm')), el('td', {}, fmt(g.rev[k][axis], 0, ' mm')), el('td', { title: `${sgn(100 * g.strain, 0, '%')} of the best fibre length` }, sgn(g.dL, 0, ' mm')))))),
      el('p', { class: 'small muted' }, `Moment arms at ${st.musAng}° in the scapular plane; length at 30°. In cadavers a reverse joint gave the middle deltoid ${MUSCLE.momentArms.middleDeltoidGainMm} mm and the front ${MUSCLE.momentArms.anteriorDeltoidGainMm} mm more leverage.`), cites(MUSCLE.momentArms.refs.slice(0, 2))) : card('Leverage before and after', el('p', { class: 'small muted' }, 'Working out the muscles')),
    st.bal ? tensionCards(st.bal) : null,
    m ? card('Expected balance', balance(m, q, st)) : null,
    card('Shown in 3D', chips([{ v: 'rev', t: 'Planned' }, { v: 'native', t: 'Before surgery' }, ...(st.bal ? [{ v: 'tension', t: 'Deltoid tension', title: 'Every strand of the deltoid, coloured by its fibre length at rest' }] : [])], st.musShow, (v) => { st.musShow = v; app.paintMuscles(); app.panel(); }, 'Joint'), st.musShow === 'tension' ? el('div', { class: 'keys' }, STRETCH.map(([, c, t]) => el('span', { class: 'key' }, el('i', { style: { background: c } }), t))) : null, el('p', { class: 'refs' }, `Lines of action from attachments of the Wu and Delft shoulder models, fitted to this patient's bones${m && m.estimated && m.estimated.length ? '; parts outside the scan are estimated' : ''}.`)),
  ];
}
const PLACE = (at, g) => (g === 'deltoid_posterior' ? 'Scapular spine' : g === 'deltoid_middle' ? 'Acromion' : 'Clavicle');
function tensionCards(B) {
  const L = B.lines, edge = (g) => { const i = L.map((l, k) => (l.g === g ? k : -1)).filter((k) => k >= 0); return [L[i[0]].at, L[i[i.length - 1]].at]; }, [a, b] = edge('deltoid_posterior'), [c, d] = edge('deltoid_middle'), [e, f] = edge('deltoid_anterior'), S = B.strain, top = Math.max(...S.map((s) => s.was)), zone = (z) => { const i = S.filter((s) => s.z === z); return i.length ? [i[0].s, i[i.length - 1].s] : null; }, Z = ['III', 'II', 'I'].map((z) => [z, zone(z)]).filter(([, q]) => q), hi = Math.max(...S.map((s) => s.now)) / top, k = S.reduce((m, s, i) => (s.now > S[m].now ? i : m), 0), yb = Math.max(2, Math.ceil(hi * 2) / 2), J = B.joint, G = B.groups;
  return [card('Deltoid tension along its origin', el('p', { class: 'small muted' }, 'Fibre length at rest, 1 being the best for force. The shaded band is what the plan aims for.'),
    profileChart(L.map((l) => ({ x: l.at, a: l.before, b: l.stretch, name: PLACE(l.at, l.g) })), { parts: [[a, (b + c) / 2, 'spine'], [(b + c) / 2, (d + e) / 2, 'acromion'], [(d + e) / 2, f, 'clavicle']], band: [1.08, 1.24], y: [0.8, 1.6], step: 0.1, label: 'Fibre length of 32 strands of the deltoid, before and planned' }),
    kv([['Resting pull of the deltoid', `${fmt(B.deltoid.rest, 0)} N, before ${fmt(B.deltoid.restBefore, 0)} N`], ['Effort to hold the arm up', `${fmt(100 * B.deltoid.effort, 0)}% of its strength`], ['Subscapularis at rest', sgn(G.subscapularis.longer, 0, ' mm')], ['Infraspinatus at rest', sgn(G.infraspinatus.longer, 0, ' mm')], ['Teres minor at rest', sgn(G.teres_minor.longer, 0, ' mm')]]), cites(['10.1016/j.jse.2023.05.035', '10.1016/j.aanat.2026.153367', '10.1111/j.1469-7580.2010.01325.x'])),
  card('Load along the scapular spine and acromion', el('p', { class: 'small muted' }, 'Bending strain from the deltoid over a day of light use, as a multiple of the highest value in the patient’s own shoulder.'),
    profileChart(S.map((s) => ({ x: s.s, a: s.was / top, b: s.now / top, name: `Zone ${s.z}, ${fmt(s.s, 0)} mm from the base of the spine` })), { parts: Z.map(([z, q], i) => [i ? q[0] : S[0].s, i < Z.length - 1 ? Z[i + 1][1][0] : S[S.length - 1].s, { III: 'III: spine and base', II: 'II', I: 'I: front' }[z]]), y: [0, yb], step: 0.5, mark: k, label: 'Strain along the scapular spine and acromion, before and planned' }),
    kv([['Zone III, spine and base', ratioOf(B.bone.zones.III)], ['Zone II, middle of the acromion', ratioOf(B.bone.zones.II)], ['Zone I, front of the acromion', ratioOf(B.bone.zones.I)], ['Force in the joint, arm held up', `${fmt(J.force, 0)} N, before ${fmt(J.before, 0)} N`]]), cites(['10.1016/j.jse.2020.04.004', '10.1016/j.jse.2016.04.011', '10.2106/JBJS.23.01203']))];
}
const ratioOf = (z) => (z.was > 1 ? `${fmt(z.now / z.was, 1)} times before` : '—');
function balance(m, q, st) {
  const c = m.capacity, ratio = (x) => (x.native > 0.5 ? x.rev / x.native : NaN), say = (r) => (!num(r) ? '—' : r > 1.15 ? `about ${fmt(r, 1)} times` : r < 0.85 ? `about ${fmt(100 * r, 0)}%` : 'much the same'), tm = q.muscles && q.muscles.teres_minor, mid = m.groups.deltoid_middle, out = [];
  out.push(kv([['Deltoid lifting, against before', say(ratio(c.abduction))], ['Cuff lifting, against before', say(ratio(c.cuffAbduction))], ['External rotators, against before', say(ratio(c.externalRotation))], ['Subscapularis, against before', say(ratio(c.internalRotation))]]));
  if (mid && mid.strain > 0.2) out.push(el('div', { class: 'w' }, `The middle deltoid is stretched by ${fmt(100 * mid.strain, 0)}% of its fibre length: high tension raises the risk of an acromial stress fracture and of a stiff shoulder.`));
  if (mid && mid.strain < -0.05) out.push(el('div', { class: 'w' }, 'The middle deltoid is shorter than before: the joint may be unstable.'));
  if (st.plan.kind === 'reverse' && tm && tm.grade >= 3) out.push(el('div', { class: 'w' }, 'Teres minor is badly infiltrated: expect little gain in external rotation. ', cites(MUSCLE.teresMinor.refs.slice(0, 2))));
  out.push(el('p', { class: 'refs' }, 'Largest static moment from moment arm, muscle size, fat and fibre length, averaged over 15 to 90°. A torn tendon contributes nothing: read the cuff lines accordingly. Useful to compare plans, not to predict strength.'));
  return out;
}

// ═══ files ═══
function filesTab(app) {
  const { st } = app, notes = el('textarea', { rows: 4, 'aria-label': 'Notes', placeholder: 'Notes for theatre: printed in the report and saved with the plan', oninput: () => { st.notes = notes.value; } }); notes.value = st.notes || '';
  const hemiP = st.plan.kind === 'hemi', pr = st.print, parts = [{ v: 'scapula', t: hemiP ? 'Scapula' : 'Scapula, baseplate, glenosphere' }, { v: 'humerus', t: hemiP ? 'Humerus, stem, head' : 'Humerus, stem, tray, liner' }];
  return [
    card('Notes', notes),
    card('Report and plan', el('div', { class: 'row gap wrap' }, btn(st.pdfBusy ? 'Making the report' : 'PDF summary', () => app.pdf(), { class: 'primary', disabled: st.pdfBusy }), btn('Save plan', () => app.save()), btn('Open plan', () => app.openPlan())), el('p', { class: 'small muted' }, 'The PDF covers the plan on screen. The plan file holds the settings of every plan for this scan, your notes and three bone sizes to recognise the scan. It has no images and no name.')),
    card('3D print', el('p', { class: 'small muted' }, 'The planned final position at full size, as two separate models.'),
      chips([{ v: '3mf', t: '3MF' }, { v: 'stl', t: 'STL' }], pr.format, (v) => { pr.format = v; app.panel(); }, 'File format'),
      check('Fuse bone and implant into one solid', pr.solid, (v) => { pr.solid = v; app.panel(); }, 'Prints without repair. Switch off to get separate objects, for example to print them in different colours.'),
      el('div', { class: 'row gap wrap' }, parts.map((p) => btn(st.printBusy === p.v ? 'Preparing' : p.t, () => app.print(p.v), { disabled: !!st.printBusy }))), pr.note ? el('p', { class: 'small' }, pr.note) : null),
    st.a.canSwitch && st.a.bothSides ? card('Other shoulder', el('p', { class: 'small muted' }, 'This scan holds both shoulders. The plans on screen are closed: save them first if you need them.'), btn(`Plan the ${st.a.summary.side === 'R' ? 'left' : 'right'} shoulder`, () => app.other())) : null,
  ];
}
