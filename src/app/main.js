// Page logic: opening scans, the views, plan changes with undo, and everything that is saved. The heavy work runs in the worker.
import workerSource from 'worker-source';
import { PlanViewer } from './viewer.js';
import { XrayView } from './xray.js';
import { SliceView, WINDOWS } from './slices.js';
import { buildReport } from './report.js';
import { toFile, fromFile, mismatch } from './planfile.js';
import { panelFor, plansBar, presetSelect, paintArm, TABS } from './panels.js';
import { MAX_PLANS, planNames, sameImplant, shareSteps, stable, withPatient } from './plans.js';
import { contactChart, drawContact, stretchColour } from './charts.js';
import { controlsFor, gizmoFor, HANDLE, COMPONENTS, compsOf } from './controls.js';
import { PRESETS, faceFits, glenoid, humerus, pairs, trayFor, val } from '../implants/catalogue.js';
import { POSTURE_PRESETS } from '../shoulder/posture.js';
import { $, el, clear, chips, download, filesFromDrop, nextFrame, hideTip } from './dom.js';

const VERSION = '2.4';
const COLOURS = { deltoid_anterior: '#e4572e', deltoid_middle: '#f0a03c', deltoid_posterior: '#c03a55', supraspinatus: '#4c93e6', infraspinatus: '#2fae9b', teres_minor: '#9cc26a', subscapularis: '#a77be8' };
const worker = new Worker(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })));
const fresh = () => ({ a: null, plan: null, out: null, rom: null, mus: null, cmp: null, cmpStale: false, view: 'plan', tab: { plan: 'plan', motion: 'motion', muscles: 'muscles' }, sel: null, undo: [], redo: [], plans: [], cur: 0, adding: null, removed: null, open: {}, openM: {}, notes: '', pose: null, poseKey: null, mapSel: 0, musAng: 30, musAxis: 'abd', musShow: 'rev', print: { format: '3mf', solid: true, note: '' }, show3d: 'joined', see: 1, xr: { view: 'ap', before: false }, sl: 'glenoid', lastOf: {} });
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
  const keep = { print: st.print, open: st.open }; st = Object.assign(fresh(), keep); a.plan.rom.count ??= 'trunk'; st.a = a; st.plan = a.plan; st.tuned = a.tuned; st.prompt = a.prompt; st.tunedPlan = a.plan; st.plans = [slot(a.plan)]; st.lastOf[a.plan.kind] = a.plan.preset;
  $('#intro').hidden = true; $('#app').hidden = false; document.body.classList.add('app'); $('#progress').hidden = true; hud('');
  if (!viewer) {
    viewer = new PlanViewer($('#gl')); xray = new XrayView($('#xr')); slices = new SliceView($('#slices'));
    viewer.onPick = (h, bone) => { if (st.view === 'plan' && (h || !bone || !viewer.isolate)) selectComp(h && h.comp); }; viewer.onGizmoCommit = (hd, v) => app.change((p) => HANDLE[hd.id].put(p, v));
    viewer.onGizmoDrag = (hd, v) => { const h = HANDLE[hd.id]; hud(`${h.t}: ${h.show(h.at(st.plan) + (h.neg ? -v : v))}`); };
  }
  viewer.resize(); viewer.setCase(a); slices.setCase(a); xray.r = null; xray.img = null;
  const d = a.summary.demo; $('#case-title').textContent = `${a.summary.side === 'R' ? 'Right' : 'Left'} shoulder${d.age ? `, ${d.age}` : ''}${d.sex ? ` ${d.sex}` : ''}`;
  if (pendingPlan) { const p = pendingPlan; pendingPlan = null; st.plans = []; usePlans(p); } else setView('plan');
  measure();
}

/** Measure the current plan. While one measurement runs, later changes wait and only the last one is measured. */
let busy = false, again = false;
async function measure() {
  share(); if (busy) { again = true; return; } busy = true; document.body.classList.add('busy');
  try {
    do {
      again = false; const plan = st.plan, a = st.a, m = await ask('evaluate', { plan }); if (st.a !== a) { again = !!st.a; continue; } if (again) continue;
      if (st.bal && st.balPlan && st.balPlan.preset === plan.preset) { st.balWas = st.bal; } else st.balWas = null; st.out = m.payload; st.outPlan = plan; st.bal = null; st.diff = null; st.advStale = true; if (st.tunedPlan !== plan) { st.tuned = null; st.prompt = null; } st.mus = null; st.rom = null; st.limits = null; st.cmpStale = true;
      viewer.setPlan(st.out, plan); slices.setPlan(st.out, slicesTab()); if (st.sel) viewer.setGizmo(gizmoFor(st.sel, st.out)); if (/^(Baseplate|Reaming|Humeral cut|Stem)/.test($('#hud').textContent)) hud('');
      paint(); afterMeasure();
    } while (again);
  } catch (e) { fail(e.message); } finally { busy = false; document.body.classList.remove('busy'); }
}
let later = 0;
function afterMeasure() {
  clearTimeout(later); if (st.plan.kind === 'reverse') run(needBalance()); if (st.view === 'xray') run(shootXray()); if (st.view === 'muscles') run(needMuscles());
  later = setTimeout(() => run(needMotion().then(scoreOthers)), st.view === 'motion' ? 0 : 700); // the arm test takes about a second: let quick clicks go first
}
async function needMotion() {
  if (st.rom || !st.out || busy) return st.rom; const plan = st.plan, m = await ask('rom', { plan, opts: {} }); if (plan !== st.plan || !st.out) return null;
  st.rom = m.payload; armReady(); paint(); return st.rom;
}
/** The motion test is there: play the movements if the page was just opened, or put the arm back where it was. */
function armReady() { if (st.view !== 'motion' || !st.rom) return; if (st.autoplay) play(); else if (!st.playing) run(showArm(st.pose, { key: st.poseKey })); }
async function needBalance() {
  if (st.bal || !st.out) return st.bal; const plan = st.plan, was = st.balWas, m = await ask('balance', { plan }); if (plan !== st.plan) { if (!st.bal && was) st.balWas = was; return null; }
  st.bal = m.payload; st.balPlan = plan; if (was) { const d = await ask('difference', { from: was, to: m.payload }); if (plan === st.plan) st.diff = d.payload; } if (st.view === 'muscles' && st.musShow === 'tension') app.paintMuscles(); paint(); return st.bal;
}
async function needMuscles() {
  if (st.mus || !st.out) return st.mus; const plan = st.plan, m = await ask('muscles', { plan }); if (plan !== st.plan) return null; st.mus = m.payload; if (st.view === 'muscles') { app.paintMuscles(); paint(); } return st.mus;
}
async function shootXray() { const plan = st.plan, { view, before } = st.xr, m = await ask('drr', { plan, view, before }); if (plan !== st.plan || view !== st.xr.view || before !== st.xr.before) return; xray.circle = st.a.summary.headFit; xray.set(m.payload, st.out, st.a.summary.side === 'L'); }

// ───────── changes ─────────
const key = (p) => JSON.stringify(p);
const app = {
  get st() { return st; }, colours: COLOURS, view: (v) => setView(v), panel: () => paint(),
  change(f, { after = null } = {}) {
    const p = structuredClone(st.plan); f(p); if (key(p) === key(st.plan)) return; remember(); st.plan = p; paint();
    if (after) run(ask('redo', { what: after, plan: p }).then((m) => { if (st.plan === p) { st.plan = m.plan; measure(); } })); else measure();
  },
  auto(preset) { hud('Placing the implant and trying configurations'); const o = st.plan, own = st.plans[st.cur], prefs = o.nativeManual ? { nativeRetro: o.nativeRetro } : {}; run(ask('auto', { preset, prefs }).then((m) => { if (st.plans[st.cur] !== own) return; remember(); st.plan = withPatient(m.plan, st.plan); st.tuned = m.tuned; st.prompt = m.prompt; st.tunedPlan = st.plan; st.lastOf[m.plan.kind] = preset; hud(''); selectComp(null); measure(); })); },
  redo_(what) { const p = st.plan; run(ask('redo', { what, plan: p }).then((m) => { if (st.plan !== p) return; if (key(m.plan) === key(p)) { toast('Already the best fit.'); return; } remember(); st.plan = m.plan; measure(); })); },
  setStem(id) { app.change((p) => { p.hum.stem = id; fixLiner(p); }); },
  setSphere(id, insert) { app.change((p) => { p.glen.sphere = id; if (insert) p.hum.insert = insert; fixLiner(p); }); },
  nativeVersion(v) { app.change((p) => { const n = v == null ? Math.min(65, Math.max(-5, st.a.summary.version.deg)) : v, d = n - p.nativeRetro; p.nativeRetro = n; if (v == null) delete p.nativeManual; else p.nativeManual = true; if (p.kind === 'hemi') p.hum.retro += d; }); }, // an anatomic head keeps its place on the bone
  async demo(d) { const m = await ask('demo', { demo: d }); st.a.summary = m.payload; const s = m.payload.demo; $('#case-title').textContent = `${m.payload.side === 'R' ? 'Right' : 'Left'} shoulder${s.age ? `, ${s.age}` : ''}${s.sex ? ` ${s.sex}` : ''}`; paint(); measure(); },
  /** Put the arm somewhere (null: at rest). Stops the playback. */
  pose(p, { key: k = null } = {}) { stopPlay(); return showArm(p, { key: k }); },
  /** One of the three sliders moved: the arm follows while it is held, the marks on the other two with it. */
  arm(k, v) { stopPlay(); const { el: e, plane, er } = st.arm || { el: st.plan.rom.hara, plane: 0, er: 0 }; st.pose = { el: Math.round(e), plane: Math.round(plane), er: Math.round(er), [k]: v }; st.poseKey = null; st.arm = st.pose; dragArm(k); },
  /** The slider is let go: exact marks, and the rest of the panel catches up. */
  armDone() { st.armHeld = false; run(showArm(st.pose)); },
  goto(k) { const t = st.rom.table[k], h = st.plan.rom.hara, a = t.raw + (t.limit ? 0 : 1) * (k === 'add' ? -1 : 1); run(app.pose(LIMIT[k](a, h), { key: k })); },
  /** Nearby changes and what each does. */
  async advise() { const plan = st.plan, own = st.plans[st.cur]; st.advBusy = true; paint(); try { const m = await ask('advice', { plan }); if (st.plans[st.cur] === own) { st.adv = m.payload; st.advStale = st.plan !== plan; } } catch (e) { fail(e.message); } st.advBusy = false; hud(''); paint(); },
  async tune() { const plan = st.plan, own = st.plans[st.cur]; st.tuneBusy = true; paint(); try { const m = await ask('tune', { plan }); if (st.plans[st.cur] === own && st.plan === plan) { const { plan: next, ...t } = m.payload; st.tuned = t; st.prompt = null; st.adv = null; if (t.steps.length) { remember(); st.plan = next; st.tunedPlan = next; measure(); } else st.tunedPlan = plan; } } catch (e) { fail(e.message); } st.tuneBusy = false; hud(''); paint(); },
  applyPlan(p) { remember(); st.plan = structuredClone(p); measure(); },
  play() { if (!st.playing) { play(); return; } stopPlay(); const a = st.arm; run(showArm(a && { el: Math.round(a.el), plane: Math.round(a.plane), er: Math.round(a.er) })); },
  async compare() { setView('motion', 'compare', false); st.cmpBusy = true; paint(); const plan = st.plan, own = st.plans[st.cur]; try { const m = await ask('compare', { plan }); if (st.plans[st.cur] === own) { st.cmp = m.payload; st.cmpStale = st.plan !== plan; } } catch (e) { fail(e.message); } st.cmpBusy = false; hud(''); paint(); },
  paintMuscles() { if (!st.mus || st.view !== 'muscles') return; if (st.musShow === 'tension' && st.bal) { viewer.setMode('motion'); viewer.setPose(st.bal.pose); viewer.muscles.visible = true; viewer.setMuscles(st.bal.paths.map((P, i) => ({ g: `t${i}`, P })), Object.fromEntries(st.bal.lines.map((l, i) => [`t${i}`, stretchColour(l.stretch)])), 1); viewer.setBoneOpacity({ scapula: 0.92, humerus: 0.92 }); return; } const nat = st.musShow === 'native'; viewer.setMode(nat ? 'before' : 'motion'); if (!nat) viewer.setPose(st.mus.pose); viewer.muscles.visible = true; viewer.setMuscles(nat ? st.mus.paths.native : st.mus.paths.rev, COLOURS); if (nat && st.mus.nativePose) viewer.setArmPose(st.mus.nativePose); viewer.setBoneOpacity({ scapula: 0.92, humerus: 0.92 }); },
  /** Plan the open scan with another implant; the plans made so far stay as they are. */
  add(preset) {
    if (st.addBusy || st.plans.length >= MAX_PLANS) return; const a = st.a, o = st.plan; st.addBusy = true; hud('Placing the implant'); paint();
    run(ask('auto', { preset, prefs: { nativeRetro: o.nativeRetro } }).then((m) => { if (st.a !== a) return; hud(''); st.adding = null; st.plans.push(slot(withPatient(m.plan, st.plan))); openSlot(st.plans.length - 1); st.tuned = m.tuned; st.prompt = m.prompt; st.tunedPlan = st.plan; }).finally(() => { st.addBusy = false; paint(); }));
  },
  open(i) { if (i !== st.cur && st.plans[i]) openSlot(i); },
  remove(i) {
    if (st.plans.length < 2) return; park(); const [gone] = st.plans.splice(i, 1); st.removed = gone;
    if (i === st.cur) { st.cur = -1; openSlot(Math.min(i, st.plans.length - 1)); } else { if (i < st.cur) st.cur--; paint(); }
  },
  restore() { const s = st.removed; if (!s || st.plans.length >= MAX_PLANS) return; st.removed = null; st.plans.push(s); share(); openSlot(st.plans.length - 1); },
  /** Numbers of every plan for the comparison; null where they are still being worked out. */
  scores() { return st.plans.map((s, i) => (i === st.cur ? liveScore() : s.score)); },
  save() { const s = st.a.summary; download(new Blob([toFile({ plan: st.plan, others: st.plans.filter((_, i) => i !== st.cur).map((x) => x.plan), at: st.cur, summary: s, notes: st.notes, app: VERSION })], { type: 'application/json' }), `3dplan-${s.side}-${st.plan.preset}.json`); },
  openPlan() { $('#in-plan').click(); },
  pdf: () => run(makePdf()), print: (part) => run(makePrint(part)),
  other() { document.body.classList.add('busy'); hud('Looking for the other shoulder'); selectComp(null); worker.postMessage({ type: 'other', preset: st.plan.preset }); },
};
const LIMIT = { abd: (a) => ({ el: a, plane: 0, er: 0 }), add: (a) => ({ el: a, plane: 0, er: 0 }), scap: (a) => ({ el: a, plane: 30, er: 0 }), flex: (a) => ({ el: a, plane: 90, er: 0, swing: a }), ext: (a) => ({ el: -a, plane: 90, er: 0, swing: -a }), er0: (a, h) => ({ el: h, plane: 0, er: a }), ir0: (a, h) => ({ el: h, plane: 0, er: -a }), er60: (a) => ({ el: 60, plane: 0, er: a }), ir60: (a) => ({ el: 60, plane: 0, er: -a }), irb: (a) => ({ el: -20, plane: 90, er: -a, swing: -20 }) };
/** Keep a liner that fits the sphere and the stem, as close as possible in thickness to the last one. */
function fixLiner(p) {
  if (p.kind !== 'reverse') return; const hs = humerus(p.hum.sys), ball = glenoid(p.glen.sys).spheres.find((s) => s.id === p.glen.sphere), D = val(ball.d); p.hum.tray = trayFor(hs, p.hum.tray, D, ball.poly); const cur = hs.inserts.find((i) => i.id === p.hum.insert), stem = (hs.stems || []).find((s) => s.id === p.hum.stem), meta = (i) => !i.meta || !stem || !stem.meta || i.meta === stem.meta || String(i.meta).split('/').includes(String(stem.meta));
  const stemNow = (hs.stems || []).find((s) => s.id === p.hum.stem), fc = hs.faceDeg.find((f) => f.id === p.hum.face); if (fc && !faceFits(fc, D, stemNow)) p.hum.face = (hs.faceDeg.find((f) => faceFits(f, D, stemNow)) || fc).id;
  const tray = hs.trays.find((t) => t.id === p.hum.tray), goes = (i) => !tray || !tray.only || tray.only(i); let ok = hs.inserts.filter((i) => val(i.d) === D && pairs(ball, i) && meta(i) && goes(i)); if (!ok.length) ok = hs.inserts.filter((i) => val(i.d) === D && pairs(ball, i)); if (!ok.length || ok.includes(cur)) return;
  const same = ok.filter((i) => !!i.constrained === !!(cur && cur.constrained) && !!i.special === !!(cur && cur.special) && (!cur || !cur.angle || val(i.angle) === val(cur.angle))), pool = same.length ? same : ok, h = cur ? val(cur.h) : 0; p.hum.insert = pool.reduce((m, i) => (Math.abs(val(i.h) - h) < Math.abs(val(m.h) - h) ? i : m)).id;
}
// ───────── several plans for one scan ─────────
const slot = (plan) => ({ plan, undo: [], redo: [], out: null, score: null, cmp: null });
const liveScore = () => (st.out && st.outPlan === st.plan ? { m: st.out.m, rom: st.rom ? st.rom.m : null, warnings: st.out.warnings } : null);
/** Put the plan on screen back in its place in the list. */
function park() { const s = st.plans[st.cur]; if (!s) return; const score = liveScore(); Object.assign(s, { plan: st.plan, undo: st.undo, redo: st.redo, out: score ? st.out : null, score: score && score.rom ? score : null, cmp: st.cmp }); }
function openSlot(i) {
  park(); const goOn = !!st.playing || st.autoplay; stopPlay(); st.autoplay = goOn; st.cur = i; const s = st.plans[i]; if (st.sel) { if (compsOf(s.plan).includes(st.sel)) { viewer.setGizmo(null); st.reveal = st.sel; } else selectComp(null); } // the same component stays in view
  Object.assign(st, { plan: s.plan, undo: s.undo, redo: s.redo, out: s.out, outPlan: s.out ? s.plan : null, cmp: s.cmp, rom: null, mus: null, bal: null, balWas: null, diff: null, adv: null, tuned: null, prompt: null, pose: null, poseKey: null }); st.lastOf[s.plan.kind] = s.plan.preset; paint(); measure();
}
/** Posture, resting arm and native version hold for the patient: pass a change on to the other plans. */
function share() {
  st.plans.forEach((s, i) => { if (i === st.cur) return; const p = withPatient(s.plan, st.plan); if (stable(p) === stable(s.plan)) return; Object.assign(s, { plan: p, undo: shareSteps(s.undo, p, st.plan), redo: shareSteps(s.redo, p, st.plan), out: null, score: null, cmp: null }); });
}
/** Work out the numbers of plans that are not on screen, one at a time, while nothing else is going on. */
async function scoreOthers() {
  if (st.scoring) return; const a = st.a; st.scoring = true;
  try { for (;;) { const s = st.plans.find((x, i) => i !== st.cur && !x.score); if (!s || busy || st.a !== a) return; const plan = s.plan, m = await ask('score', { plan }); if (s.plan === plan) { s.score = m.payload; paint(); } } } finally { st.scoring = false; }
}
function remember() { st.undo.push(st.plan); if (st.undo.length > 60) st.undo.shift(); st.redo = []; }
function step(from, to) { if (!st[from].length) return; st[to].push(st.plan); st.plan = st[from].pop(); if (st.sel && !compsOf(st.plan).includes(st.sel)) selectComp(null); measure(); }
$('#btn-undo').addEventListener('click', () => step('undo', 'redo')); $('#btn-redo').addEventListener('click', () => step('redo', 'undo'));
window.addEventListener('keydown', (e) => {
  if (!st.a || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) step('redo', 'undo'); else step('undo', 'redo'); } else if (e.key === 'Escape') { if (st.sel) selectComp(null); else if (viewer.isolate) { viewer.unface(); tools(); } }
});
const narrow = matchMedia('(max-width: 1000px)'); // the panel is then below the view, so the controls open next to the component instead
narrow.addEventListener('change', () => { if (st.a) paint(); });
/** Select a component: look straight at it, and open its settings in the panel. */
function selectComp(comp) {
  if (!viewer) return; const was = st.sel; st.sel = comp || null;
  if (st.sel && st.sel !== was && st.out) { viewer.face(st.sel); st.tab.plan = 'plan'; for (const c of compsOf(st.plan)) st.open[c] = c === st.sel; st.reveal = st.sel; paint(); } else if (!st.sel && was) { viewer.unface(); paint(); }
  viewer.select(st.sel); viewer.setGizmo(st.sel && st.out ? gizmoFor(st.sel, st.out) : null); paintPop(); if (st.view === 'plan') tools();
}

// ───────── motion: the arm by hand and playback ─────────
/** Show the arm in a position with contact points and, on the sliders, how far each angle is free. */
async function showArm(p, { key: k = null } = {}) {
  st.pose = p; st.poseKey = p ? k : null; if (!st.rom) return; const n = (st.poseN = (st.poseN || 0) + 1), m = await ask('pose', { ...(p || { el: st.plan.rom.hara, plane: 0, er: 0 }), step: 1 }); if (n !== st.poseN || !m.payload || st.view !== 'motion') return;
  st.arm = m.payload.arm; st.limits = m.payload.limits; viewer.setPose(m.payload); hud(p && m.payload.contacts.length ? 'Contact at the red points' : ''); paint();
}
let dragging = false, dragNext = null;
/** While a slider is held only the newest position is asked for; its own marks cannot change, the other two get quick ones. */
async function dragArm(k) {
  dragNext = k; paintArm(st); if (dragging || !st.rom) return; dragging = true;
  try { while (dragNext) { const axis = dragNext; dragNext = null; const n = (st.poseN = (st.poseN || 0) + 1), m = await ask('pose', { ...st.pose, step: 4, axes: ['el', 'plane', 'er'].filter((x) => x !== axis) }); if (n !== st.poseN || !m.payload || st.view !== 'motion' || st.playing) continue; st.limits = { ...st.limits, ...m.payload.limits }; viewer.setPose(m.payload); hud(m.payload.contacts.length ? 'Contact at the red points' : ''); paintArm(st); } } catch (e) { fail(e.message); } finally { dragging = false; }
}
/** Abduction, flexion, extension and both rotations in turn, each from rest to its limit and back; follows a change of the plan. */
function play() {
  const ease = (u) => (1 - Math.cos(2 * Math.PI * u)) / 2, PARTS = [[(u, T, h) => ({ el: h + (T.abd.raw - h) * ease(u), plane: 0, er: 0 }), 2600], [(u, T) => ({ swing: T.flex.raw * ease(u), er: 0 }), 2600], [(u, T) => ({ swing: -T.ext.raw * ease(u), er: 0 }), 1500], [(u, T, h) => ({ el: h, plane: 0, er: T.er0.raw * ease(u) }), 1500], [(u, T, h) => ({ el: h, plane: 0, er: -T.ir0.raw * ease(u) }), 1800]], total = PARTS.reduce((s, p) => s + p[1], 0), t0 = performance.now(); let wait = false, marks = 0;
  const tick = async () => {
    if (!st.playing) return; const now = performance.now(); let t = (now - t0) % total, i = 0; while (t > PARTS[i][1]) t -= PARTS[i++][1];
    if (!wait && st.rom) { wait = true; const step = now - marks > 110 ? 5 : 0, m = await ask('pose', { ...PARTS[i][0](t / PARTS[i][1], st.rom.table, st.plan.rom.hara), step }).catch(() => null); if (step) marks = now; wait = false; if (m && m.payload && st.playing) { st.arm = m.payload.arm; if (m.payload.limits) st.limits = m.payload.limits; viewer.setPose(m.payload); paintArm(st); } }
    if (st.playing) st.playing = requestAnimationFrame(tick);
  };
  stopPlay(); st.poseN = (st.poseN || 0) + 1; st.pose = null; st.poseKey = null; hud(''); st.playing = requestAnimationFrame(tick); paint();
}
function stopPlay() { st.autoplay = false; if (st.playing) { cancelAnimationFrame(st.playing); st.playing = 0; } }

// ───────── views ─────────
for (const b of document.querySelectorAll('.vbtn')) b.addEventListener('click', () => setView(b.dataset.view));
const HELP = { plan: 'Drag to rotate, right-drag to pan, scroll to zoom. Click an implant to adjust it.', motion: 'Drag a slider, or click a movement or a point on the map, to move the arm. Contact shows in red.', muscles: 'Each line is a part of a muscle, from origin to insertion.', xray: 'Computed from the CT. Scroll to zoom, drag to pan, double-click to reset.', slices: 'Scroll on a slice to move it. Coloured lines are the implants, the pale line is the bone after preparation.' };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function setView(v, tab = null, start = true) {
  if (!st.a) return; stopPlay(); st.autoplay = v === 'motion' && start && !calm.matches; st.view = v; paintContact(); if (tab) st.tab[v] = tab; const flat = v === 'xray' || v === 'slices';
  for (const b of document.querySelectorAll('.vbtn')) { const on = b.dataset.view === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
  $('#gl').hidden = flat; $('#flat').hidden = v !== 'xray'; $('#slices').hidden = v !== 'slices'; $('#mouse-help').textContent = HELP[v]; hud(''); hideTip();
  if (v !== 'plan') selectComp(null); if (v !== 'muscles') viewer.setMuscles(null);
  if (!flat) { viewer.setMode(v === 'motion' ? 'motion' : st.show3d === 'before' && v === 'plan' ? 'before' : 'plan'); viewer.setApart(v === 'plan' && st.show3d === 'apart' ? 55 : 0, false); viewer.setBoneOpacity({ scapula: v === 'plan' ? st.see : 1, humerus: v === 'plan' ? st.see : 1 }); viewer.resize(); }
  if (st.out) { if (v === 'motion') { if (st.rom) armReady(); else run(needMotion()); } if (v === 'muscles') { run(needMuscles()); app.paintMuscles(); } if (v === 'xray') run(shootXray()); if (v === 'slices') slices.show(slicesTab()); }
  paint();
}
const HIDDEN = { baseplate: 'Glenosphere and humerus', screws: 'Glenosphere and humerus', sphere: 'Humerus', stem: 'Scapula', liner: 'Scapula and glenosphere', head: 'Scapula' };
const slicesTab = () => (st.plan.kind === 'hemi' ? 'humerus' : st.sl);
function tools() {
  const t = clear($('#tools')), v = st.view, set3d = (x) => { st.show3d = x; if (x === 'before') selectComp(null); viewer.unface(); viewer.setMode(x === 'before' ? 'before' : 'plan'); viewer.setApart(x === 'apart' ? 55 : 0); tools(); };
  if (v === 'plan') t.append(chips([{ v: 'joined', t: 'Joined' }, { v: 'apart', t: 'Apart' }, { v: 'before', t: 'Before' }], st.show3d, set3d, 'Joint'), st.a && st.a.summary.headFit ? chips([{ v: 1, t: `Best-fit sphere Ø${(2 * st.a.summary.headFit.r).toFixed(0)}`, title: st.a.summary.headFit.before ? 'The sphere that fits the native humeral head best, as it was before the disease' : 'The sphere that fits the surface of the humeral head in the scan best' }], viewer.fitOn ? 1 : 0, () => { viewer.showFit(!viewer.fitOn); xray.fit = viewer.fitOn; xray.draw(); tools(); }, 'Best-fit sphere') : '');
  if (v === 'plan' || v === 'motion' || v === 'muscles') t.append(chips([['front', 'Front'], ['side', 'Side'], ['back', 'Back'], ['top', 'Top'], ...(v === 'plan' ? [['glenoid', 'Glenoid']] : [])].map(([k, x]) => ({ v: k, t: x })), null, (x) => { if (x === 'glenoid') viewer.face('baseplate'); else viewer.view(x); tools(); }, 'Camera'));
  if (v === 'plan') { const r = el('input', { type: 'range', min: 0.15, max: 1, step: 0.05, value: st.see, 'aria-label': 'Bone opacity', oninput: () => { st.see = +r.value; viewer.setBoneOpacity({ scapula: st.see, humerus: st.see }); } }); t.append(el('label', { class: 'rng' }, 'Bone', r), st.out ? chips([...compsOf(st.plan).map((c) => ({ v: c, t: COMPONENTS[c] })), ...(viewer.isolate ? [{ v: '', t: 'Whole joint' }] : [])], st.sel, (c) => { if (!c && !st.sel) { viewer.unface(); tools(); } else selectComp(st.sel === c ? null : c); }, 'Adjust') : ''); paintContact(); $('#mouse-help').textContent = viewer.isolate ? `${HIDDEN[viewer.isolate] || ''} hidden. Press Esc or “Whole joint” to go back.` : HELP.plan; }
  if (v === 'xray') { const x = st.xr, go = () => { tools(); run(shootXray()); }; t.append(chips([{ v: 'ap', t: 'True AP' }, { v: 'axial', t: 'Axillary' }, { v: 'outlet', t: 'Outlet (Y)' }], x.view, (q) => { x.view = q; go(); }, 'Projection'), chips([{ v: false, t: 'Planned' }, { v: true, t: 'Before' }], x.before, (q) => { x.before = q; go(); }, 'State'), chips([{ v: 1, t: 'Implants' }], xray.implants ? 1 : 0, () => { xray.implants = !xray.implants; xray.draw(); tools(); }, 'Implants'), chips([{ v: 1, t: 'Best-fit circle' }], xray.fit ? 1 : 0, () => { xray.fit = !xray.fit; viewer.showFit(xray.fit); xray.draw(); tools(); }, 'Best-fit circle'), st.plan.kind === 'reverse' && x.view === 'ap' && !x.before ? chips([{ v: 1, t: 'LSA and DSA' }], xray.angles ? 1 : 0, () => { xray.angles = !xray.angles; xray.draw(); tools(); }, 'Angles') : ''); }
  if (v === 'slices') t.append(st.plan.kind === 'reverse' ? chips([{ v: 'glenoid', t: 'Glenoid side' }, { v: 'humerus', t: 'Humeral side' }], st.sl, (q) => { st.sl = q; slices.show(q); tools(); }, 'Component') : '', chips(Object.entries(WINDOWS).map(([k, w]) => ({ v: k, t: w.t })), slices.win, (q) => { slices.win = q; slices.draw(); tools(); }, 'Contrast'), chips([{ v: 1, t: 'Outlines' }], slices.outlines ? 1 : 0, () => { slices.outlines = !slices.outlines; slices.draw(); tools(); }, 'Outlines'));
}
/** The contact picture, in the corner of the view while the baseplate is shown. */
let contactOf = null;
function paintContact() {
  const box = $('#contact'), map = st.view === 'plan' && viewer && ['baseplate', 'screws'].includes(viewer.isolate) && st.out && st.out.contact, on = !!map && !narrow.matches; box.hidden = !on; if (!on) { contactOf = null; return; }
  if (contactOf !== map) { contactOf = map; clear(box).append(contactChart(map, { left: st.a.summary.side === 'L', size: 200 })); }
}
function paintPop() {
  const p = $('#pop'); p.hidden = !st.sel || !st.out || st.view !== 'plan' || !narrow.matches; if (p.hidden) return; const top = p.scrollTop;
  clear(p).append(el('h3', {}, COMPONENTS[st.sel], el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'btn small ghost', 'aria-label': 'Close', onclick: () => selectComp(null) }, 'Close')), ...(st.sel === 'baseplate' && st.out.contact ? [contactChart(st.out.contact, { left: st.a.summary.side === 'L', size: 150 })] : []), ...controlsFor(app, st.sel).flat().filter(Boolean)); p.scrollTop = top;
}
let plansKey = '';
/** The list of plans above the panel. It is rebuilt only when it changes, so an open menu stays open. */
function drawPlans() {
  const names = planNames(st.plans.map((s, i) => (i === st.cur ? st.plan : s.plan))), k = stable([names, st.cur, st.adding, !!st.addBusy, st.removed && st.removed.plan.preset]); if (k === plansKey) return; plansKey = k;
  const box = $('#plans'), idx = [...box.querySelectorAll('button, select')].indexOf(document.activeElement); clear(box).append(...plansBar(app, names).filter(Boolean)); if (idx >= 0) { const f = box.querySelectorAll('button, select')[idx]; if (f && !f.disabled) f.focus({ preventScroll: true }); }
}
let painting = 0;
/** Rebuild the panel on the next frame, keeping its scroll position and the focused control. */
function paint() { if (painting) return; painting = requestAnimationFrame(() => { painting = 0; draw(); }); }
function draw() {
  if (st.armHeld) { paint(); return; } // the slider under the finger stays; the panel catches up when it is let go
  $('#btn-undo').disabled = !st.undo.length; $('#btn-redo').disabled = !st.redo.length; tools(); paintPop();
  drawPlans(); const defs = TABS[st.view].filter(([k]) => !(k === 'compare' && st.plan && st.plan.kind === 'hemi') && !(k === 'plans' && st.plans.length < 2)), group = st.view === 'xray' || st.view === 'slices' ? 'plan' : st.view; let cur = st.tab[group]; if (!defs.some(([k]) => k === cur)) cur = defs[0][0];
  const n = st.out ? ((st.rom && st.rom.tips) || st.out.tips).filter((t) => t.level === 'warn').length : 0;
  clear($('#tabs')).append(...(defs.length > 1 ? defs.map(([k, t]) => el('button', { type: 'button', role: 'tab', class: `tab ${k === cur ? 'on' : ''}`, 'aria-selected': String(k === cur), onclick: () => { st.tab[group] = k; $('#panel').scrollTop = 0; paint(); } }, t, k === 'tips' && n ? el('span', { class: 'n', title: `${n} to take care of` }, n) : null)) : [])); $('#tabs').hidden = defs.length < 2;
  const p = $('#panel'), py = p.getBoundingClientRect(), hold = [...p.querySelectorAll('[data-comp]')].find((f) => f.open && f.getBoundingClientRect().bottom > py.top && f.getBoundingClientRect().top < py.bottom), y0 = hold && hold.getBoundingClientRect().top, top = p.scrollTop, act = document.activeElement, idx = p.contains(act) ? [...p.querySelectorAll('button, input, select, summary, textarea, canvas')].indexOf(act) : -1;
  clear(p); if (!st.out) { p.append(el('p', { class: 'muted' }, 'Measuring the plan')); return; }
  p.append(...panelFor(app, cur).flat(Infinity).filter(Boolean)); p.scrollTop = top; if (hold && !st.reveal) { const f = p.querySelector(`[data-comp="${hold.dataset.comp}"]`); if (f) p.scrollTop += f.getBoundingClientRect().top - y0; } // open controls stay under the cursor while the results above them change
  if (st.reveal && cur === 'plan') { const f = p.querySelector(`[data-comp="${st.reveal}"]`); st.reveal = null; if (f) p.scrollTop += f.getBoundingClientRect().top - p.getBoundingClientRect().top - 10; } if (idx >= 0) { const f = p.querySelectorAll('button, input, select, summary, textarea, canvas')[idx]; if (f && !f.disabled) f.focus({ preventScroll: true }); }
}

// ───────── files ─────────
async function loadPlan(f) {
  const j = fromFile(await f.text());
  if (!st.a) { pendingPlan = j; const n = $('#plan-note'); n.hidden = false; n.textContent = `Plan read (${PRESETS.find((p) => p.id === j.plan.preset).label}). Now open the scan it belongs to.`; firstPreset = j.plan.preset; return; }
  usePlans(j);
}
/** Put the plans of a file next to the plans on screen (or in place of the first automatic one) and open the one that was open when it was saved. */
function usePlans(j) {
  const a = st.a.summary, bad = mismatch(j.scan, a), p = POSTURE_PRESETS[a.posture.type], rom = { posture: a.posture.type, ir: p.ir, tilt: p.tilt, up: p.up, hara: 12, rhythm: false, shr: 1.9, count: 'trunk' }, first = !st.plans.length, want = j.plans.map((x) => ({ ...x, rom: { ...rom, ...x.rom } })), act = want[j.at]; let left = 0;
  if (first) st.cur = -1; else park();
  const put = (x) => { const i = st.plans.findIndex((s) => sameImplant(s.plan, x)); if (i >= 0) return i; if (st.plans.length >= MAX_PLANS) { left++; return -1; } return st.plans.push(slot(x)) - 1; };
  let at = -1; if (first) { want.forEach(put); at = st.plans.findIndex((s) => sameImplant(s.plan, act)); } else { at = put(act); want.forEach((x) => x !== act && put(x)); }
  st.notes = !st.notes || !j.notes || st.notes.includes(j.notes) ? j.notes || st.notes : `${st.notes}\n${j.notes}`;
  if (at >= 0) { openSlot(at); if (stable(st.plan) !== stable(act)) { remember(); st.plan = act; measure(); } } setView('plan');
  if (bad || left) toast([bad, left ? `Only ${MAX_PLANS} plans fit: ${left} from the file ${left > 1 ? 'were' : 'was'} left out.` : ''].filter(Boolean).join(' '), 'bad');
}
async function makePdf() {
  if (st.pdfBusy) return; st.pdfBusy = true; const view = st.view; paint(); hud('Making the report');
  try {
    while (busy) await nextFrame(); const rom = st.rom || (await needMotion()), muscles = st.mus || (await needMuscles()), balance = st.plan.kind === 'reverse' ? st.bal || (await needBalance()) : null, plan = st.plan, s = st.a.summary, left = s.side === 'L', images = {};
    const shot = async (o) => { viewer.applyMode(false); await nextFrame(); return viewer.snapshot({ w: 1100, h: 900, ...o }); };
    const fit = viewer.fitOn; viewer.showFit(plan.kind === 'hemi'); selectComp(null); viewer.setMuscles(null); viewer.setMode('plan'); viewer.setApart(0, false); viewer.setBoneOpacity({ scapula: 1, humerus: 0.55 });
    images.front = await shot({ view: 'front', dist: 430 }); images.side = await shot({ view: 'side', dist: 430 }); viewer.setBoneOpacity({ scapula: 1, humerus: 1 });
    if (plan.kind === 'reverse') { viewer.setShow('humerus', false); images.glenoid = await shot({ view: 'glenoid', dist: 330 }); viewer.setShow('humerus', true); if (st.out.contact) images.contact = drawContact(st.out.contact, { left, size: 300, dpr: 3, ink: '#1c232d', faint: '#5a6675', bone: '#e2d9c4', bg: '#ffffff' }).toDataURL('image/jpeg', 0.92); }
    viewer.setShow('glenoid', false); images.humerus = await shot({ view: 'front', dist: 430 }); viewer.setShow('glenoid', true);
    if (rom) { const m = await ask('pose', { el: rom.table.abd.raw, plane: 0, er: 0 }); if (m.payload) { viewer.setMode('motion'); viewer.setPose({ ...m.payload, contacts: null }); images.motion = await shot({ view: 'front', dist: 560 }); } }
    for (const before of [true, false]) { const m = await ask('drr', { plan, view: 'ap', before }), x = Object.assign(Object.create(XrayView.prototype), { implants: true, angles: plan.kind === 'reverse', dim: 0.62, fit: plan.kind === 'hemi', circle: st.a.summary.headFit }), cv = document.createElement('canvas'); cv.width = cv.height = 1000; x.canvas = cv; x.draw = () => {}; x.set(m.payload, st.out, left); x.paint(cv, 2, 1, [0, 0], 15); images[before ? 'xrayBefore' : 'xray'] = cv.toDataURL('image/jpeg', 0.88); }
    const v = s.version, version = plan.nativeManual ? { deg: plan.nativeRetro, sd: null, label: 'Entered by hand' } : { deg: v.deg, sd: v.sd, label: `${v.label.charAt(0).toUpperCase()}${v.label.slice(1)}` };
    const seen = new Set(), rank = { warn: 0, tip: 1, info: 2 }, out = { ...st.out, tips: [...((balance && balance.tips) || []), ...((rom && rom.tips) || st.out.tips)].filter((t) => !seen.has(t.id) && seen.add(t.id)).sort((a, b) => rank[a.level] - rank[b.level]) }, blob = buildReport({ summary: s, plan, out, rom, muscles, balance, version, images, notes: st.notes, date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), app: VERSION }).build();
    download(blob, `3dplan-${s.side}-${plan.preset}.pdf`); st.lastPdf = blob; toast('The report is in your downloads.');
    viewer.showFit(fit);
  } catch (e) { fail(e.message); } finally { st.pdfBusy = false; viewer.setBoneOpacity({ scapula: 1, humerus: 1 }); setView(view); }
}
async function makePrint(part) {
  if (st.printBusy) return; st.printBusy = part; st.print.note = ''; paint();
  try { while (busy) await nextFrame(); const m = await ask('print', { plan: st.plan, part, format: st.print.format, opts: { solid: st.print.solid } }), r = m.payload; download(new Blob([r.bytes], { type: st.print.format === '3mf' ? 'model/3mf' : 'model/stl' }), r.name); st.print.note = `${r.name}: ${(r.bytes.length / 1e6).toFixed(1)} MB, ${Math.round(r.volumeMl)} ml${r.watertight ? ', one closed surface' : ''}.`; } finally { st.printBusy = null; hud(''); paint(); }
}
window.addEventListener('beforeunload', (e) => { if (st.undo.length || st.plans.length > 1) e.preventDefault(); });
if (location.hash === '#test') window.__3dplan = { app, get viewer() { return viewer; }, get xray() { return xray; }, get slices() { return slices; }, analyzed: onAnalyzed }; // for the browser test only
