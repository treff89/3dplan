// Web Worker: reading, anonymisation, decoding, segmentation, planning, motion and muscle analysis all run here, on the
// user's own device. Nothing is sent anywhere (the page forbids every network connection).
// main -> worker
//   {type:'scan', files}                         -> scanned   (CT series found)
//   {type:'analyze', seriesId, side?, preset, demo?} -> pickSide (wide scan) | analyzed (patient, bones, first plan)
//   {type:'other', preset}                       -> analyzed  (the opposite shoulder of the same scan)
//   {type:'auto', preset, prefs}                 -> auto      (a fresh automatic plan)
//   {type:'redo', what, plan}                    -> auto      (re-aim screws, re-fit the humeral side, keep the rest)
//   {type:'evaluate', plan, seq}                 -> evaluated (measurements, targets, tips, meshes)
//   {type:'rom', plan, opts, seq}                -> rom
//   {type:'pose', el, plane, er, step?, axes?, seq} -> pose   (humerus rotation and contact points; with step also how far each angle is free)
//   {type:'muscles', plan, seq}                  -> muscles
//   {type:'drr', view, plan, before, seq}        -> drr
//   {type:'compare', plan, opts, seq}            -> compared
//   {type:'balance', plan, seq}                 -> balanced  (motion with the scapula, muscle tension, bone load, stability)
//   {type:'advice', plan, seq}                  -> advised   (nearby single changes and what each does)
//   {type:'tune', plan, seq}                    -> tuned     (search for a better configuration from here)
//   {type:'demo', demo}                          -> summary   (age, sex, height, weight typed in by the user)
//   {type:'print', plan, part, format, opts}     -> printed   (STL / 3MF of the planned position)
// worker -> main also: {type:'progress', fraction, label}, {type:'error', message, during}
import { StudyLoader } from '../dicom/index.js';
import { setWasmBinaries } from '../dicom/codecs.js';
import charlsWasm from '@cornerstonejs/codec-charls/decodewasm';
import manifoldWasm from 'manifold-3d/manifold.wasm';
import { cadReady } from '../implants/cad.js';
import openjpegWasm from '@cornerstonejs/codec-openjpeg/decodewasm';
import { removeTable } from '../core/table.js';
import { segmentShoulder, SEG } from '../shoulder/segment.js';
import { volumeBox, resample } from '../shoulder/grid.js';
import { drr } from '../shoulder/drr.js';
import * as K from '../shoulder/case.js';
import { printModel } from '../shoulder/print.js';
import { assess } from '../shoulder/balance.js';
import { slim, effects, suggestions, fineTune, autoBest } from '../shoulder/advice.js';

const shapesReady = cadReady(manifoldWasm); // detailed implant shapes
setWasmBinaries({ charls: charlsWasm, openjpeg: openjpegWasm });
const loader = new StudyLoader();
let series = [], held = null, cx = null, last = null, motion = null; // held: decoded volume; last: { plan, ev }; motion: { key, R }
const KEEP_BYTES = 9e8;
const post = (m, t) => self.postMessage(m, t || []);
const progress = (fraction, label) => post({ type: 'progress', fraction, label });
const tick = () => new Promise((r) => setTimeout(r, 0));

self.onmessage = async (e) => {
  const m = e.data, f = handlers[m.type];
  try { if (f) await f(m); } catch (err) { console.error(err); post({ type: 'error', seq: m.seq, during: m.type, code: err && err.code, message: (err && err.message) || String(err) }); }
};

const handlers = {
  async scan({ files }) {
    const src = files.map((f) => ({ name: f.webkitRelativePath || f.name, size: f.size, read: () => f.arrayBuffer() }));
    try {
      const result = await loader.scan(src, (p) => progress(p.total ? p.done / p.total : 0, p.message || 'Reading files…'));
      series = result.series; held = null; post({ type: 'scanned', result });
    } catch (e) { if (e.code === 'NO_CT_SERIES') post({ type: 'scanned', result: e.result, message: e.message }); else throw e; }
  },
  async analyze({ seriesId, side = null, preset, demo }) {
    const info = series.find((s) => s.id === seriesId);
    if (!held || held.id !== seriesId) {
      progress(0.01, 'Decoding images');
      const vol = await loader.buildVolume(seriesId, (p) => progress(0.12 * (p.total ? p.done / p.total : 0), 'Decoding images'));
      removeTable(vol); held = { id: seriesId, vol, info }; await tick(); // the scanner table is as dense as bone
    }
    if (!side) {
      const b = volumeBox(held.vol);
      if (b.max[0] - b.min[0] > SEG.wideMm) { const p = coronal(held.vol, b); post({ type: 'pickSide', seriesId, image: p }, [p.gray.buffer]); return; }
    }
    await build(side, preset, demo);
  },
  async other({ preset, demo }) { if (!held) throw new Error('Open the scan again to plan the other shoulder.'); await build(cx.seg.side === 'R' ? 'L' : 'R', preset, demo); },
  auto({ preset, prefs, seq }) { const { plan, tuned, prompt } = autoBest(cx, preset, prefs || {}, (f) => progress(f, 'Trying configurations')); post({ type: 'auto', seq, plan, tuned, prompt }); },
  redo({ what, plan, seq }) {
    const p = structuredClone(plan);
    if (what === 'plate') K.refitPlate(cx, p);
    if (what === 'screws') p.glen.screws = K.aimScrews(cx, p);
    if (what === 'humerus') { if (p.kind === 'reverse') K.autoHumerus(cx, p, K.sysH(p.hum.sys)); else p.hum = K.autoPlan(cx, p.preset, { nativeRetro: p.nativeRetro }).hum; }
    if (what === 'stem') p.hum.stem = K.bestStem(cx, p, p.kind === 'reverse' ? K.sysH(p.hum.sys) : K.sysP(p.hum.sys));
    post({ type: 'auto', seq, plan: p });
  },
  evaluate({ plan, seq }) {
    const { ev, out } = K.evaluatePlan(cx, plan); last = { plan, ev };
    const o = { ...K.ROM_DEFAULTS, ...K.posturePlan(cx), ...(plan.rom || {}) };
    out.pose.rest = K.restPose(cx, plan, o); // the arm at rest beside the body, for display
    out.tips = K.tipsFor(out.ctx);
    post({ type: 'evaluated', seq, plan, payload: out }, buffers(out.meshes));
  },
  rom({ plan, opts, seq }) {
    const ev = evOf(plan);
    const { R, out } = K.runRom(cx, plan, ev, opts || {}); motion = { R };
    post({ type: 'rom', seq, payload: out }, out.maps.map((m) => m.v.buffer));
  },
  /** Numbers of a plan that is not on screen: leaves the plan and the motion test on screen alone. */
  score({ plan, seq }) { const { ev, out } = K.evaluatePlan(cx, plan, { meshes: false }); post({ type: 'scored', seq, payload: { m: out.m, rom: K.runRom(cx, plan, ev, {}, { maps: false }).out.m, warnings: out.warnings } }); },
  pose({ el, plane, er, swing, step = 0, axes, seq }) { if (!motion) { post({ type: 'pose', seq, payload: null }); return; } const r = K.romPose(motion.R, { el, plane, er, swing }); if (step) r.limits = K.armLimits(motion.R, r.arm, { step, axes }); post({ type: 'pose', seq, payload: r }); },
  muscles({ plan, seq }) { const ev = evOf(plan); const f = K.muscleFunction(cx, plan, ev, cx.quality); const M = K.poseAt(cx, plan, { ghAbd: 30 }), c = cx.an.humerus.head.c; f.pose = { M, Hc: ev.h.centre, C: ev.C, contacts: null }; f.nativePose = { M, Hc: c, C: c }; post({ type: 'muscles', seq, payload: f }); },
  demo({ demo, seq }) { Object.assign(cx.demo, demo); cx.sex = cx.demo.sex || null; post({ type: 'summary', seq, payload: K.summary(cx) }); }, // corrected or completed patient details
  drr({ view, plan, before, seq }) {
    let move = null, removed = null, P = null;
    if (plan && !before) { const ev = evOf(plan), M = K.poseAt(cx, plan, { ghAbd: 14 }), ed = K.humeralEdits(cx, ev.h); move = { M, from: ev.h.centre, to: ev.C }; removed = (p) => ed.some((e) => p.every((v, a) => v > e.box.min[a] && v < e.box.max[a]) && e.sdf(p) < 0); P = move; }
    const r = drr(cx, view, { move, removed }); post({ type: 'drr', seq, payload: { ...r, move: P, before: !!before } }, [r.gray.buffer]);
  },
  /** What the plan does to motion, muscles and bone. from: the numbers of the plan before the last change, to say what it did. */
  balance({ plan, seq }) {
    const a = assess(cx, plan, evOf(plan)), p = slim(a, { lines: true }), T = K.poseOfRest(cx, plan); p.pose = { M: T, Hc: evOf(plan).h.centre, C: evOf(plan).C, contacts: null }; p.tips = K.tipsFor(K.withBalance(K.context(cx, plan, evOf(plan)), p)); post({ type: 'balanced', seq, payload: p });
  },
  difference({ from, to, seq }) { post({ type: 'differs', seq, payload: effects(from, to) }); },
  advice({ plan, seq }) { post({ type: 'advised', seq, payload: suggestions(cx, plan, { large: K.largeFrame(cx) }, (f) => progress(f, 'Trying nearby changes')) }); },
  tune({ plan, seq }) { post({ type: 'tuned', seq, payload: fineTune(cx, plan, { large: K.largeFrame(cx) }, (f) => progress(f, `Trying configurations, ${Math.round(100 * f)}%`)) }); },
  compare({ plan, opts, seq }) { const list = K.compareSpheres(cx, plan, opts || {}, (f, l) => progress(f, l)); post({ type: 'compared', seq, payload: list }); },
  async print({ plan, part, format, opts, seq }) {
    progress(0.1, 'Preparing the 3D print'); await tick();
    const r = printModel(cx, plan, evOf(plan), { part, format, ...(opts || {}) }, (f, l) => progress(f, l)); post({ type: 'printed', seq, payload: r }, [r.bytes.buffer]);
  },
};

const evOf = (plan) => { if (!last || JSON.stringify(last.plan) !== JSON.stringify(plan)) last = { plan, ev: K.evaluate(cx, plan) }; return last.ev; };
const buffers = (ms) => ms.flatMap((m) => [m.positions.buffer, m.indices.buffer]);

/** Segment one shoulder, measure it and make the first plan. */
async function build(side, preset, demo) {
  const { vol, info } = held; last = null; motion = null; cx = null;
  const seg = await segmentShoulder(vol, { side }, (f, l) => progress(0.12 + 0.75 * f, l));
  const d = { age: info.age ? parseInt(info.age, 10) : null, sex: info.sex === 'M' || info.sex === 'F' ? info.sex : null, heightCm: info.heightCm, weightKg: info.weightKg, contrast: info.contrast, ...(demo || {}) };
  await shapesReady; cx = K.buildCase(seg, d, (f, l) => progress(0.7 + 0.2 * f, l), vol);
  if (vol.data.byteLength > KEEP_BYTES) held = null;
  progress(0.92, 'Placing the implant'); await tick();
  const { plan, tuned, prompt } = autoBest(cx, preset || 'isa-inlay', {}, (f) => progress(0.92 + 0.08 * f, 'Trying configurations for this shoulder')); plan.rom = K.posturePlan(cx);
  const meshes = K.boneMeshes(cx), hu = seg.hu.slice(), labels = seg.labels.slice();
  post({
    type: 'analyzed', payload: { summary: K.summary(cx), plan, tuned, prompt, meshes, grid: seg.grid, hu, labels, bothSides: !!seg.bothSides, canSwitch: !!held, series: { label: info.label, patientPosition: info.patientPosition } },
  }, [...buffers(meshes), hu.buffer, labels.buffer]);
}

/** Bone projection from the front, for choosing the side in a scan that holds both shoulders. */
function coronal(vol, box) {
  const g = resample(vol, box, 2.5), [nx, ny, nz] = g.dims, gray = new Uint8ClampedArray(nx * nz);
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { let s = -1024; for (let y = 0; y < ny; y++) s = Math.max(s, g.hu[x + nx * (y + ny * z)]); gray[x + nx * (nz - 1 - z)] = Math.max(0, Math.min(255, (s - 60) / 4.4)); }
  return { w: nx, h: nz, gray };
}
