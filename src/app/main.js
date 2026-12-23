// Page logic: opening scans, the views, plan changes with undo, and everything that is saved. The heavy work runs in the worker.
import workerSource from 'worker-source';
import { PlanViewer } from './viewer.js';
import { XrayView } from './xray.js';
import { SliceView, WINDOWS } from './slices.js';
import { buildReport } from './report.js';
import { toFile, fromFile, mismatch } from './planfile.js';
import { panelFor, presetSelect, TABS } from './panels.js';
import { controlsFor, gizmoFor, HANDLE, COMPONENTS, compsOf } from './controls.js';
import { PRESETS, glenoid, humerus, val } from '../implants/catalogue.js';
import { POSTURE_PRESETS } from '../shoulder/rom.js';
import { $, el, clear, chips, download, filesFromDrop, nextFrame, hideTip } from './dom.js';

const VERSION = '1.0';
const COLOURS = { deltoid_anterior: '#e4572e', deltoid_middle: '#f0a03c', deltoid_posterior: '#c03a55', supraspinatus: '#4c93e6', infraspinatus: '#2fae9b', teres_minor: '#9cc26a', subscapularis: '#a77be8' };
const worker = new Worker(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })));
const fresh = () => ({ a: null, plan: null, out: null, rom: null, mus: null, cmp: null, cmpStale: false, view: 'plan', tab: { plan: 'plan', motion: 'motion', muscles: 'muscles' }, sel: null, undo: [], redo: [], open: {}, openM: {}, notes: '', pose: null, poseKey: null, mapSel: 0, musAng: 30, musAxis: 'abd', musShow: 'rev', print: { format: '3mf', solid: true, note: '' }, show3d: 'joined', see: 1, xr: { view: 'ap', before: false }, sl: 'glenoid', lastOf: {} });
let st = fresh(), viewer = null, xray = null, slices = null, pendingPlan = null;

// ───────── worker ─────────
let seq = 0; const waiting = new Map();
/** Send a request and wait for its answer. */
const ask = (type, data = {}) => new Promise((res, rej) => { const s = ++seq; waiting.set(s, { res, rej }); worker.postMessage({ type, seq: s, ...data }); });
worker.onerror = (e) => fail(e.message || 'The analysis stopped unexpectedly.');
worker.onmessage = ({ data: m }) => {
  if (m.type === 'progress') { if (!$('#intro').hidden) progress(m.fraction, m.label); else if (st.quiet !== true) hud(m.label); return; }
  if (m.type === 'error') { const w = waiting.get(m.seq); waiting.delete(m.seq); if (w) w.rej(new Error(m.message)); else fail(m.message); return; }
  if (m.type === 'scanned') { showSeries(m.result, m.message); return; }
  if (m.type === 'pickSide') { pickSide(m); return; }
  if (m.type === 'analyzed') { onAnalyzed(m.payload); return; }
  const w = waiting.get(m.seq); waiting.delete(m.seq); if (w) w.res(m);
};
function fail(msg) { if (msg) console.error(msg); $('#progress').hidden = true; if (!$('#intro').hidden) { const e = $('#intro-error'); e.textContent = msg; e.hidden = !msg; } else toast(msg, 'bad'); }
let hudT = 0;
function hud(text, bad = '') { const h = $('#hud'); clearTimeout(hudT); h.hidden = !text; h.className = `hud ${bad}`; h.textContent = text || ''; }
function toast(text, bad = '') { hud(text, bad); hudT = setTimeout(() => hud(''), bad ? 9000 : 3500); }
const run = (p) => p.catch((e) => { if (e) fail(e.message || String(e)); });

// ───────── opening a scan ─────────
function progress(f, label) { $('#progress').hidden = false; $('#bar').style.width = `${Math.round(100 * Math.max(0, Math.min(1, f)))}%`; $('#progress-label').textContent = label || 'Working'; }
function takeFiles(files) {
  fail(''); $('#intro-error').hidden = true; if (!files.length) return;
  if (files.length === 1 && /\.json$/i.test(files[0].name)) { run(loadPlan(files[0])); return; }
  $('#series').hidden = true; clear($('#side-pick')).hidden = true; progress(0, 'Reading files'); worker.postMessage({ type: 'scan', files });
}
function showSeries(result, message) {
  $('#progress').hidden = true; const all = (result.series || []).map((s) => ({ s, ok: s.supported !== false && s.modality === 'CT' }));
  if (!all.some((o) => o.ok)) { fail(message || 'No CT series was found in these files. This tool needs a CT, not radiographs or MRI.'); return; }
  const best = all.find((o) => o.ok && o.s.id === result.recommendedId) || all.find((o) => o.ok), list = clear($('#series-list'));
  for (const { s, ok } of all) list.append(el('label', {}, el('input', { type: 'radio', name: 'series', value: s.id, checked: s === best.s, disabled: !ok }), el('span', { class: 'tag' }, s.modality || 'CT'), s.label));
  const rej = result.rejected || []; $('#series-rejected').textContent = rej.length ? `${rej.length} other series skipped (${[...new Set(rej.map((r) => r.reason))].slice(0, 2).join('; ')}).` : '';
  $('#series').hidden = false;
}
let firstPreset = 'isa-inlay'; $('#first-preset').replaceWith(presetSelect(firstPreset, (v) => { firstPreset = v; }));
$('#btn-analyze').addEventListener('click', () => { const r = $('input[name=series]:checked'); if (r) { $('#intro-error').hidden = true; progress(0, 'Decoding images'); worker.postMessage({ type: 'analyze', seriesId: r.value, preset: firstPreset }); } });
function pickSide(m) { // both shoulders in the scan
  $('#progress').hidden = true; const { w, h, gray } = m.image, cv = el('canvas', { width: w, height: h, 'aria-label': 'Front view of the scan' }), c = cv.getContext('2d'), im = c.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = gray[i]; im.data[4 * i + 3] = 255; } c.putImageData(im, 0, 0); cv.style.width = `${w * 2}px`;
  const go = (side) => { clear($('#side-pick')).hidden = true; progress(0.13, 'Looking for the bones'); worker.postMessage({ type: 'analyze', seriesId: m.seriesId, side, preset: firstPreset }); };
  cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(); go(e.clientX - r.left < r.width / 2 ? 'R' : 'L'); });
  const box = clear($('#side-pick')); box.hidden = false; box.append(el('section', { class: 'card sidepick' }, el('h3', {}, 'Which shoulder?'), el('p', { class: 'small muted' }, 'This scan is wide enough to hold both. The patient faces you, so the right shoulder is on the left of the picture.'), cv, el('div', { class: 'row gap' }, el('button', { type: 'button', class: 'btn', onclick: () => go('R') }, 'Right shoulder'), el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'btn', onclick: () => go('L') }, 'Left shoulder'))));
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
const drop = $('#drop'); $('#btn-files').addEventListener('click', (e) => { e.stopPropagation(); $('#in-files').click(); }); $('#btn-folder').addEventListener('click', (e) => { e.stopPropagation(); $('#in-folder').click(); }); $('#btn-plan').addEventListener('click', (e) => { e.stopPropagation(); $('#in-plan').click(); });
drop.addEventListener('click', (e) => { if (e.target === drop || e.target.tagName === 'P') $('#in-files').click(); }); drop.addEventListener('keydown', (e) => { if (e.target === drop && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('#in-files').click(); } });
for (const id of ['#in-files', '#in-folder']) $(id).addEventListener('change', (e) => { takeFiles([...e.target.files]); e.target.value = ''; });
$('#in-plan').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) run(loadPlan(f)); });
for (const t of ['dragover', 'dragenter']) window.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); });
for (const t of ['dragleave', 'drop']) window.addEventListener(t, (e) => { e.preventDefault(); if (t === 'drop' || !e.relatedTarget) drop.classList.remove('over'); });
window.addEventListener('drop', async (e) => { const f = await filesFromDrop(e.dataTransfer); if (!$('#intro').hidden) takeFiles(f); else if (f.length === 1 && /\.json$/i.test(f[0].name)) run(loadPlan(f[0])); });

// ───────── the case ─────────
function onAnalyzed(a) {
  const keep = { print: st.print, open: st.open }; st = Object.assign(fresh(), keep); st.a = a; st.plan = a.plan; st.lastOf[a.plan.kind] = a.plan.preset; a.plan.rom.count ??= 'trunk';
  $('#intro').hidden = true; $('#app').hidden = false; document.body.classList.add('app'); $('#progress').hidden = true; hud('');
  if (!viewer) {
    viewer = new PlanViewer($('#gl')); xray = new XrayView($('#xr')); slices = new SliceView($('#slices'));
    viewer.onPick = (h) => { if (st.view === 'plan') selectComp(h && h.comp); }; viewer.onGizmoCommit = (hd, v) => app.change((p) => HANDLE[hd.id].put(p, v));
    viewer.onGizmoDrag = (hd, v) => { const h = HANDLE[hd.id]; hud(`${h.t}: ${h.show(h.at(st.plan) + (h.neg ? -v : v))}`); };
  }
  viewer.resize(); viewer.setCase(a); slices.setCase(a); xray.r = null; xray.img = null;
  const d = a.summary.demo; $('#case-title').textContent = `${a.summary.side === 'R' ? 'Right' : 'Left'} shoulder${d.age ? `, ${d.age}` : ''}${d.sex ? ` ${d.sex}` : ''}`;
  if (pendingPlan) { const p = pendingPlan; pendingPlan = null; usePlan(p); } else setView('plan');
  measure();
}

/** Measure the current plan. While one measurement runs, later changes wait and only the last one is measured. */
let busy = false, again = false;
async function measure() {
  if (busy) { again = true; return; } busy = true; document.body.classList.add('busy');
  try {
    do {
      again = false; const plan = st.plan, a = st.a, m = await ask('evaluate', { plan }); if (st.a !== a) { again = !!st.a; continue; } if (again) continue;
      st.out = m.payload; st.mus = null; st.rom = null; st.cmpStale = true;
      viewer.setPlan(st.out, plan); slices.setPlan(st.out); if (st.sel) viewer.setGizmo(gizmoFor(st.sel, st.out)); if (/^(Baseplate|Reaming|Humeral cut|Stem)/.test($('#hud').textContent)) hud('');
      paint(); afterMeasure();
    } while (again);
  } catch (e) { fail(e.message); } finally { busy = false; document.body.classList.remove('busy'); }
}
let later = 0;
function afterMeasure() {
  clearTimeout(later); if (st.view === 'xray') run(shootXray()); if (st.view === 'muscles') run(needMuscles());
  later = setTimeout(() => run(needMotion()), st.view === 'motion' ? 0 : 700); // the arm test takes about a second: let quick clicks go first
}
async function needMotion() {
  if (st.rom || !st.out || busy) return st.rom; const plan = st.plan, m = await ask('rom', { plan, opts: {} }); if (plan !== st.plan || !st.out) return null;
  st.rom = m.payload; if (st.view === 'motion') await app.pose(st.pose, { key: st.poseKey }); paint(); return st.rom;
}
async function needMuscles() {
  if (st.mus || !st.out) return st.mus; const plan = st.plan, m = await ask('muscles', { plan }); if (plan !== st.plan) return null; st.mus = m.payload; if (st.view === 'muscles') { app.paintMuscles(); paint(); } return st.mus;
}
async function shootXray() { const plan = st.plan, { view, before } = st.xr, m = await ask('drr', { plan, view, before }); if (plan !== st.plan || view !== st.xr.view || before !== st.xr.before) return; xray.set(m.payload, st.out, st.a.summary.side === 'L'); }

// ───────── changes ─────────
const key = (p) => JSON.stringify(p);
const app = {
  get st() { return st; }, colours: COLOURS, view: (v) => setView(v), panel: () => paint(),
  change(f, { after = null } = {}) {
    const p = structuredClone(st.plan); f(p); if (key(p) === key(st.plan)) return; remember(); st.plan = p; paint();
    if (after) run(ask('redo', { what: after, plan: p }).then((m) => { if (st.plan === p) { st.plan = m.plan; measure(); } })); else measure();
  },
  auto(preset) { if (st.plan) remember(); hud('Placing the implant'); const o = st.plan, prefs = o.nativeManual ? { nativeRetro: o.nativeRetro } : {}; run(ask('auto', { preset, prefs }).then((m) => { st.plan = { ...m.plan, rom: o.rom, ...(o.nativeManual ? { nativeManual: true } : {}) }; st.lastOf[m.plan.kind] = preset; hud(''); selectComp(null); measure(); })); },
  redo_(what) { const p = st.plan; run(ask('redo', { what, plan: p }).then((m) => { if (st.plan !== p) return; if (key(m.plan) === key(p)) { toast('Already the best fit.'); return; } remember(); st.plan = m.plan; measure(); })); },
  setStem(id) { app.change((p) => { p.hum.stem = id; fixLiner(p); }); },
  setSphere(id, insert) { app.change((p) => { p.glen.sphere = id; if (insert) p.hum.insert = insert; fixLiner(p); }); },
  nativeVersion(v) { app.change((p) => { const n = v == null ? Math.min(65, Math.max(-5, st.a.summary.version.deg)) : v, d = n - p.nativeRetro; p.nativeRetro = n; if (v == null) delete p.nativeManual; else p.nativeManual = true; if (p.kind === 'hemi') p.hum.retro += d; }); }, // an anatomic head keeps its place on the bone
  async demo(d) { const m = await ask('demo', { demo: d }); st.a.summary = m.payload; const s = m.payload.demo; $('#case-title').textContent = `${m.payload.side === 'R' ? 'Right' : 'Left'} shoulder${s.age ? `, ${s.age}` : ''}${s.sex ? ` ${s.sex}` : ''}`; paint(); measure(); },
  async pose(p, { key: k = null, quiet = false } = {}) {
    st.pose = p; st.poseKey = p ? k : null; if (!st.rom) return; const o = st.plan.rom, q = p || { el: o.hara, plane: 0, er: 0 }, n = (st.poseN = (st.poseN || 0) + 1), m = await ask('pose', q); if (n !== st.poseN || !m.payload || st.view !== 'motion') return;
    viewer.setPose(m.payload); const c = m.payload.contacts.length; hud(st.playing || !p ? '' : c ? 'Contact at the red points' : ''); if (!quiet) paint();
  },
  goto(k) { const t = st.rom.table[k], h = st.plan.rom.hara, a = t.raw + (t.limit ? 0 : 1) * (k === 'add' ? -1 : 1); run(app.pose(LIMIT[k](a, h), { key: k })); },
  play() { if (st.playing) { cancelAnimationFrame(st.playing); st.playing = 0; paint(); return; } play(); },
  async compare() { setView('motion', 'compare'); st.cmpBusy = true; paint(); try { const m = await ask('compare', { plan: st.plan }); st.cmp = m.payload; st.cmpStale = false; } catch (e) { fail(e.message); } st.cmpBusy = false; hud(''); paint(); },
  paintMuscles() { if (!st.mus || st.view !== 'muscles') return; const nat = st.musShow === 'native'; viewer.setMode(nat ? 'before' : 'motion'); if (!nat) viewer.setPose(st.mus.pose); viewer.muscles.visible = true; viewer.setMuscles(nat ? st.mus.paths.native : st.mus.paths.rev, COLOURS); if (nat && st.mus.nativePose) viewer.setArmPose(st.mus.nativePose); viewer.setBoneOpacity({ scapula: 0.92, humerus: 0.92 }); },
  save() { const s = st.a.summary; download(new Blob([toFile({ plan: st.plan, summary: s, notes: st.notes, app: VERSION })], { type: 'application/json' }), `3dplan-${s.side}-${st.plan.preset}.json`); },
  openPlan() { $('#in-plan').click(); },
  pdf: () => run(makePdf()), print: (part) => run(makePrint(part)),
  other() { document.body.classList.add('busy'); hud('Looking for the other shoulder'); selectComp(null); worker.postMessage({ type: 'other', preset: st.plan.preset }); },
};
const LIMIT = { abd: (a) => ({ el: a, plane: 0, er: 0 }), add: (a) => ({ el: a, plane: 0, er: 0 }), scap: (a) => ({ el: a, plane: 30, er: 0 }), flex: (a) => ({ el: a, plane: 90, er: 0, swing: a }), ext: (a) => ({ el: -a, plane: 90, er: 0, swing: -a }), er0: (a, h) => ({ el: h, plane: 0, er: a }), ir0: (a, h) => ({ el: h, plane: 0, er: -a }), er60: (a) => ({ el: 60, plane: 0, er: a }), ir60: (a) => ({ el: 60, plane: 0, er: -a }), irb: (a) => ({ el: -20, plane: 90, er: -a, swing: -20 }) };
/** Keep a liner that fits the sphere and the stem, as close as possible in thickness to the last one. */
function fixLiner(p) {
  if (p.kind !== 'reverse') return; const hs = humerus(p.hum.sys), D = val(glenoid(p.glen.sys).spheres.find((s) => s.id === p.glen.sphere).d), cur = hs.inserts.find((i) => i.id === p.hum.insert), stem = (hs.stems || []).find((s) => s.id === p.hum.stem), meta = (i) => !i.meta || !stem || !stem.meta || i.meta === stem.meta || String(i.meta).split('/').includes(String(stem.meta));
  let ok = hs.inserts.filter((i) => val(i.d) === D && meta(i)); if (!ok.length) ok = hs.inserts.filter((i) => val(i.d) === D); if (!ok.length || ok.includes(cur)) return;
  const same = ok.filter((i) => !!i.constrained === !!(cur && cur.constrained)), pool = same.length ? same : ok, h = cur ? val(cur.h) : 0; p.hum.insert = pool.reduce((m, i) => (Math.abs(val(i.h) - h) < Math.abs(val(m.h) - h) ? i : m)).id;
}
function remember() { st.undo.push(st.plan); if (st.undo.length > 60) st.undo.shift(); st.redo = []; }
function step(from, to) { if (!st[from].length) return; st[to].push(st.plan); st.plan = st[from].pop(); if (st.sel && !compsOf(st.plan).includes(st.sel)) selectComp(null); measure(); }
$('#btn-undo').addEventListener('click', () => step('undo', 'redo')); $('#btn-redo').addEventListener('click', () => step('redo', 'undo'));
window.addEventListener('keydown', (e) => {
  if (!st.a || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) step('redo', 'undo'); else step('undo', 'redo'); } else if (e.key === 'Escape') selectComp(null);
});
function selectComp(comp) { if (!viewer) return; st.sel = comp || null; if (viewer.faceOn && ['stem', 'liner', 'tray', 'head'].includes(comp)) { viewer.faceOn = false; viewer.applyMode(); } viewer.select(st.sel); viewer.setGizmo(st.sel && st.out ? gizmoFor(st.sel, st.out) : null); paintPop(); if (st.view === 'plan') tools(); }

// ───────── motion playback ─────────
function play() {
  const T = st.rom.table, h = st.plan.rom.hara, ease = (u) => (1 - Math.cos(2 * Math.PI * u)) / 2, parts = [[(u) => ({ el: h + (T.abd.raw - h) * ease(u), plane: 0, er: 0 }), 2600], [(u) => ({ el: 0, plane: 90, er: 0, swing: T.flex.raw * ease(u) }), 2600], [(u) => ({ el: 0, plane: 90, er: 0, swing: -T.ext.raw * ease(u) }), 1500], [(u) => ({ el: h, plane: 0, er: T.er0.raw * ease(u) }), 1500], [(u) => ({ el: h, plane: 0, er: -T.ir0.raw * ease(u) }), 1800]], total = parts.reduce((s, p) => s + p[1], 0), t0 = performance.now(); let wait = false;
  const tick = async () => { if (!st.playing) return; let t = (performance.now() - t0) % total, i = 0; while (t > parts[i][1]) t -= parts[i++][1]; if (!wait) { wait = true; const m = await ask('pose', parts[i][0](t / parts[i][1])).catch(() => null); wait = false; if (m && m.payload && st.playing) viewer.setPose(m.payload); } if (st.playing) st.playing = requestAnimationFrame(tick); };
  hud(''); st.playing = requestAnimationFrame(tick); paint();
}
function stopPlay() { if (st.playing) { cancelAnimationFrame(st.playing); st.playing = 0; } }

// ───────── views ─────────
for (const b of document.querySelectorAll('.vbtn')) b.addEventListener('click', () => setView(b.dataset.view));
const HELP = { plan: 'Drag to rotate, right-drag to pan, scroll to zoom. Click an implant to adjust it.', motion: 'Click a movement or a point on the map to move the arm there. Contact shows in red.', muscles: 'Each line is a part of a muscle, from origin to insertion.', xray: 'Computed from the CT. Scroll to zoom, drag to pan, double-click to reset.', slices: 'Scroll on a slice to move it. Coloured lines are the implants, the pale line is the bone after preparation.' };
function setView(v, tab = null) {
  if (!st.a) return; stopPlay(); st.view = v; if (tab) st.tab[v] = tab; const flat = v === 'xray' || v === 'slices';
  for (const b of document.querySelectorAll('.vbtn')) { const on = b.dataset.view === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
  $('#gl').hidden = flat; $('#flat').hidden = v !== 'xray'; $('#slices').hidden = v !== 'slices'; $('#mouse-help').textContent = HELP[v]; hud(''); hideTip();
  if (v !== 'plan') selectComp(null); if (v !== 'muscles') viewer.setMuscles(null);
  if (!flat) { viewer.setMode(v === 'motion' ? 'motion' : st.show3d === 'before' && v === 'plan' ? 'before' : 'plan'); viewer.setApart(v === 'plan' && st.show3d === 'apart' ? 55 : 0, false); viewer.setBoneOpacity({ scapula: v === 'plan' ? st.see : 1, humerus: v === 'plan' ? st.see : 1 }); viewer.resize(); }
  if (st.out) { if (v === 'motion') run(needMotion().then(() => app.pose(st.pose, { key: st.poseKey }))); if (v === 'muscles') { run(needMuscles()); app.paintMuscles(); } if (v === 'xray') run(shootXray()); if (v === 'slices') slices.show(slicesTab()); }
  paint();
}
const slicesTab = () => (st.plan.kind === 'hemi' ? 'humerus' : st.sl);
function tools() {
  const t = clear($('#tools')), v = st.view, set3d = (x) => { st.show3d = x; if (x === 'before') selectComp(null); viewer.faceOn = false; viewer.setMode(x === 'before' ? 'before' : 'plan'); viewer.setApart(x === 'apart' ? 55 : 0); tools(); };
  if (v === 'plan') t.append(chips([{ v: 'joined', t: 'Joined' }, { v: 'apart', t: 'Apart' }, { v: 'before', t: 'Before' }], st.show3d, set3d, 'Joint'));
  if (v === 'plan' || v === 'motion' || v === 'muscles') t.append(chips([['front', 'Front'], ['side', 'Side'], ['back', 'Back'], ['top', 'Top'], ...(v === 'plan' ? [['glenoid', 'Glenoid']] : [])].map(([k, x]) => ({ v: k, t: x })), null, (x) => { viewer.view(x); }, 'Camera'));
  if (v === 'plan') { const r = el('input', { type: 'range', min: 0.15, max: 1, step: 0.05, value: st.see, 'aria-label': 'Bone opacity', oninput: () => { st.see = +r.value; viewer.setBoneOpacity({ scapula: st.see, humerus: st.see }); } }); t.append(el('label', { class: 'rng' }, 'Bone', r), st.out ? chips(compsOf(st.plan).map((c) => ({ v: c, t: COMPONENTS[c] })), st.sel, (c) => selectComp(st.sel === c ? null : c), 'Adjust') : ''); }
  if (v === 'xray') { const x = st.xr, go = () => { tools(); run(shootXray()); }; t.append(chips([{ v: 'ap', t: 'True AP' }, { v: 'axial', t: 'Axillary' }, { v: 'outlet', t: 'Outlet (Y)' }], x.view, (q) => { x.view = q; go(); }, 'Projection'), chips([{ v: false, t: 'Planned' }, { v: true, t: 'Before' }], x.before, (q) => { x.before = q; go(); }, 'State'), chips([{ v: 1, t: 'Implants' }], xray.implants ? 1 : 0, () => { xray.implants = !xray.implants; xray.draw(); tools(); }, 'Implants'), st.plan.kind === 'reverse' && x.view === 'ap' && !x.before ? chips([{ v: 1, t: 'LSA and DSA' }], xray.angles ? 1 : 0, () => { xray.angles = !xray.angles; xray.draw(); tools(); }, 'Angles') : ''); }
  if (v === 'slices') t.append(st.plan.kind === 'reverse' ? chips([{ v: 'glenoid', t: 'Glenoid side' }, { v: 'humerus', t: 'Humeral side' }], st.sl, (q) => { st.sl = q; slices.show(q); tools(); }, 'Component') : '', chips(Object.entries(WINDOWS).map(([k, w]) => ({ v: k, t: w.t })), slices.win, (q) => { slices.win = q; slices.draw(); tools(); }, 'Contrast'), chips([{ v: 1, t: 'Outlines' }], slices.outlines ? 1 : 0, () => { slices.outlines = !slices.outlines; slices.draw(); tools(); }, 'Outlines'));
}
function paintPop() {
  const p = $('#pop'); p.hidden = !st.sel || !st.out || st.view !== 'plan'; if (p.hidden) return; const top = p.scrollTop;
  clear(p).append(el('h3', {}, COMPONENTS[st.sel], el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'btn small ghost', 'aria-label': 'Close', onclick: () => selectComp(null) }, 'Close')), ...controlsFor(app, st.sel).flat().filter(Boolean)); p.scrollTop = top;
}
let painting = 0;
/** Rebuild the panel on the next frame, keeping its scroll position and the focused control. */
function paint() { if (painting) return; painting = requestAnimationFrame(() => { painting = 0; draw(); }); }
function draw() {
  $('#btn-undo').disabled = !st.undo.length; $('#btn-redo').disabled = !st.redo.length; tools(); paintPop();
  const defs = TABS[st.view].filter(([k]) => !(k === 'compare' && st.plan && st.plan.kind === 'hemi')), group = st.view === 'xray' || st.view === 'slices' ? 'plan' : st.view; let cur = st.tab[group]; if (!defs.some(([k]) => k === cur)) cur = defs[0][0];
  const n = st.out ? ((st.rom && st.rom.tips) || st.out.tips).filter((t) => t.level === 'warn').length : 0;
  clear($('#tabs')).append(...(defs.length > 1 ? defs.map(([k, t]) => el('button', { type: 'button', role: 'tab', class: `tab ${k === cur ? 'on' : ''}`, 'aria-selected': String(k === cur), onclick: () => { st.tab[group] = k; $('#panel').scrollTop = 0; paint(); } }, t, k === 'tips' && n ? el('span', { class: 'n', title: `${n} to take care of` }, n) : null)) : [])); $('#tabs').hidden = defs.length < 2;
  const p = $('#panel'), top = p.scrollTop, act = document.activeElement, idx = p.contains(act) ? [...p.querySelectorAll('button, input, select, summary, textarea, canvas')].indexOf(act) : -1;
  clear(p); if (!st.out) { p.append(el('p', { class: 'muted' }, 'Measuring the plan')); return; }
  p.append(...panelFor(app, cur).flat(Infinity).filter(Boolean)); p.scrollTop = top; if (idx >= 0) { const f = p.querySelectorAll('button, input, select, summary, textarea, canvas')[idx]; if (f && !f.disabled) f.focus({ preventScroll: true }); }
}

// ───────── files ─────────
async function loadPlan(f) {
  const j = fromFile(await f.text());
  if (!st.a) { pendingPlan = j; const n = $('#plan-note'); n.hidden = false; n.textContent = `Plan read (${PRESETS.find((p) => p.id === j.plan.preset).label}). Now open the scan it belongs to.`; firstPreset = j.plan.preset; return; }
  remember(); usePlan(j); measure();
}
function usePlan(j) { const bad = mismatch(j.scan, st.a.summary), p = POSTURE_PRESETS[st.a.summary.posture.type]; st.plan = { rom: { posture: st.a.summary.posture.type, ir: p.ir, tilt: p.tilt, up: p.up, hara: 12, rhythm: false, shr: 1.9, count: 'trunk' }, ...j.plan }; st.notes = j.notes; st.lastOf[st.plan.kind] = st.plan.preset; selectComp(null); setView('plan'); if (bad) toast(bad, 'bad'); }
async function makePdf() {
  if (st.pdfBusy) return; st.pdfBusy = true; const view = st.view; paint(); hud('Making the report');
  try {
    while (busy) await nextFrame(); const rom = st.rom || (await needMotion()), muscles = st.mus || (await needMuscles()), plan = st.plan, s = st.a.summary, left = s.side === 'L', images = {};
    const shot = async (o) => { viewer.applyMode(false); await nextFrame(); return viewer.snapshot({ w: 1100, h: 900, ...o }); };
    selectComp(null); viewer.setMuscles(null); viewer.setMode('plan'); viewer.setApart(0, false); viewer.setBoneOpacity({ scapula: 1, humerus: 0.55 });
    images.front = await shot({ view: 'front', dist: 430 }); images.side = await shot({ view: 'side', dist: 430 }); viewer.setBoneOpacity({ scapula: 1, humerus: 1 });
    if (plan.kind === 'reverse') { viewer.setShow('humerus', false); images.glenoid = await shot({ view: 'glenoid', dist: 330 }); viewer.setShow('humerus', true); }
    viewer.setShow('glenoid', false); images.humerus = await shot({ view: 'front', dist: 430 }); viewer.setShow('glenoid', true);
    if (rom) { const m = await ask('pose', { el: rom.table.abd.raw, plane: 0, er: 0 }); if (m.payload) { viewer.setMode('motion'); viewer.setPose({ ...m.payload, contacts: null }); images.motion = await shot({ view: 'front', dist: 560 }); } }
    for (const before of [true, false]) { const m = await ask('drr', { plan, view: 'ap', before }), x = Object.assign(Object.create(XrayView.prototype), { implants: true, angles: plan.kind === 'reverse', dim: 0.62 }), cv = document.createElement('canvas'); cv.width = cv.height = 1000; x.canvas = cv; x.draw = () => {}; x.set(m.payload, st.out, left); x.paint(cv, 2, 1, [0, 0], 15); images[before ? 'xrayBefore' : 'xray'] = cv.toDataURL('image/jpeg', 0.88); }
    const v = s.version, version = plan.nativeManual ? { deg: plan.nativeRetro, sd: null, label: 'Entered by hand' } : { deg: v.deg, sd: v.sd, label: `${v.label.charAt(0).toUpperCase()}${v.label.slice(1)}` };
    const out = { ...st.out, tips: (rom && rom.tips) || st.out.tips }, blob = buildReport({ summary: s, plan, out, rom, muscles, version, images, notes: st.notes, date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), app: VERSION }).build();
    download(blob, `3dplan-${s.side}-${plan.preset}.pdf`); st.lastPdf = blob; toast('The report is in your downloads.');
  } catch (e) { fail(e.message); } finally { st.pdfBusy = false; viewer.setBoneOpacity({ scapula: 1, humerus: 1 }); setView(view); }
}
async function makePrint(part) {
  if (st.printBusy) return; st.printBusy = part; st.print.note = ''; paint();
  try { while (busy) await nextFrame(); const m = await ask('print', { plan: st.plan, part, format: st.print.format, opts: { solid: st.print.solid } }), r = m.payload; download(new Blob([r.bytes], { type: st.print.format === '3mf' ? 'model/3mf' : 'model/stl' }), r.name); st.print.note = `${r.name}: ${(r.bytes.length / 1e6).toFixed(1)} MB, ${Math.round(r.volumeMl)} ml${r.watertight ? ', one closed surface' : ''}.`; } finally { st.printBusy = null; hud(''); paint(); }
}
window.addEventListener('beforeunload', (e) => { if (st.undo.length) e.preventDefault(); });
if (location.hash === '#test') window.__3dplan = { app, get viewer() { return viewer; }, get xray() { return xray; }, get slices() { return slices; }, analyzed: onAnalyzed }; // for the browser test only
