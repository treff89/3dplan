// Saved plans (JSON). A plan holds settings only: no images and nothing that identifies the patient. Values read from a file
// are checked one by one, so an edited or damaged file cannot put anything unexpected into the page.
import { PRESETS, HOLE_IDS, glenoid, humerus, hemi } from '../implants/catalogue.js';
import { MAX_PLANS } from './plans.js';

export const FORMAT = '3dplan';
const n = (v, lo, hi, d) => { const x = typeof v === 'number' && Number.isFinite(v) ? v : d; return x == null ? x : Math.min(hi, Math.max(lo, x)); };
const pick = (list, id, d) => ((list || []).some((x) => x.id === id) ? id : d);
const bool = (v) => v === true;

/** Parts that were listed under another name in older versions: the 15 degree PRIMA plate exists only with a modular peg. */
const RENAMED = { 'prima/25s15': '25m15', ...Object.fromEntries(['32-14', '32-16', '36-16', '40-18', '40-20'].map((x) => [`fx-v135/${x}`, `n${x}`])) }; // the wide V135 stems exist as the 70 mm Mini only

export const fingerprint = (s) => ({ side: s.side, glenoidHeight: s.glenoid.height, headDiameter: s.humerus.headD, voxel: s.voxel });
/** How well a saved plan matches the open scan: null when it fits, else a sentence. */
export function mismatch(fp, s) {
  if (!fp || typeof fp !== 'object') return 'The file does not say which shoulder it was made for: check that it is this one.';
  if (fp.side !== s.side) return `The plan was made for a ${fp.side === 'L' ? 'left' : 'right'} shoulder, and a ${s.side === 'L' ? 'left' : 'right'} one is open.`;
  if (Math.abs(fp.glenoidHeight - s.glenoid.height) > 1.5 || Math.abs(fp.headDiameter - s.humerus.headD) > 1.5) return 'The bone sizes differ from those stored with the plan: it may belong to another scan.';
  return null;
}
/** others: further plans for the same scan, in order; at: the place of `plan` among them. */
export function toFile({ plan, others = [], at = 0, summary, notes, app, series }) {
  return JSON.stringify({ format: FORMAT, version: 1, app: app || null, savedAt: new Date().toISOString(), scan: fingerprint(summary), shoulderSide: summary.side, slices: (series && series.sliceMm) || null, plan, ...(others.length ? { others, at } : {}), notes: String(notes || '').slice(0, 4000) }, null, 1);
}
/** Text of a file -> { plan, plans, at, notes, scan }; plans[at] is the plan that was on screen. Throws a readable error. */
export function fromFile(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('This file is not a saved plan.'); }
  if (!j || j.format !== FORMAT || !j.plan) throw new Error('This file is not a plan saved by 3dplan.');
  const plan = cleanPlan(j.plan), plans = []; let at = 0; // a further plan that cannot be read is left out, the rest still opens
  (Array.isArray(j.others) ? j.others.slice(0, MAX_PLANS - 1) : []).forEach((p, i) => { try { plans.push(cleanPlan(p)); if (i < j.at) at++; } catch { /* unknown system */ } });
  plans.splice(at, 0, plan);
  return { plan, plans, at, notes: typeof j.notes === 'string' ? j.notes.slice(0, 4000) : '', scan: j.scan && typeof j.scan === 'object' ? { side: j.scan.side === 'L' ? 'L' : 'R', glenoidHeight: +j.scan.glenoidHeight || 0, headDiameter: +j.scan.headDiameter || 0, voxel: +j.scan.voxel || 0 } : null };
}
export function cleanPlan(p) {
  const pre = PRESETS.find((x) => x.id === p.preset); if (!pre) throw new Error('The plan uses an implant system this version does not know.');
  const out = { v: 1, preset: pre.id, kind: pre.tag, nativeRetro: n(p.nativeRetro, -60, 110, 26) }, H = p.hum || {}, G = p.glen || {};
  if (p.nativeManual === true) out.nativeManual = true;
  if (pre.tag === 'hemi') {
    const s = hemi(pre.humerus); out.hum = { sys: s.key, head: pick(s.heads, H.head, s.heads[0].id), ecc: n(H.ecc, 0, 10, 0), eccDir: n(H.eccDir, -360, 360, 0), retro: n(H.retro, -60, 110, 25), varus: n(H.varus, -15, 15, 0), flex: n(H.flex, -15, 15, 0), cut: n(H.cut, -20, 20, 0), ml: n(H.ml, -15, 15, 0), ap: n(H.ap, -15, 15, 0), gap: n(H.gap, -5, 15, 0) };
    if (s.stems) out.hum.stem = pick(s.stems, H.stem, s.stems[0].id);
  } else {
    const hs = humerus(pre.humerus), okG = hs.glenoids || [pre.glenoid], gs = glenoid(okG.includes(G.sys) ? G.sys : pre.glenoid);
    out.glen = {
      sys: gs.key, plate: pick(gs.baseplates, RENAMED[`${gs.key}/${G.plate}`] || G.plate, gs.defaults.baseplate), sphere: pick(gs.spheres, G.sphere, gs.defaults.sphere),
      version: n(G.version, -45, 45, 0), tilt: n(G.tilt, -45, 45, 0), roll: n(G.roll, -180, 180, 0), ap: n(G.ap, -20, 20, 0), si: n(G.si, -25, 25, 0), depth: n(G.depth, -20, 20, 0), augDir: n(G.augDir, -360, 360, 0), eccRoll: n(G.eccRoll, -360, 360, 0),
      post: G.post == null ? null : n(G.post, 0, 60, null), central: G.central == null ? null : n(G.central, 0, 70, null), ...(typeof G.centralD === 'number' ? { centralD: n(G.centralD, 4, 10, 6.5) } : {}), screws: {},
    };
    for (const k of HOLE_IDS) { const s = (G.screws || {})[k]; if (s) out.glen.screws[k] = { on: bool(s.on), up: n(s.up, -40, 40, 0), ant: n(s.ant, -40, 40, 0), l: n(s.l, 8, 70, 24), ...(typeof s.kind === 'string' && /^[a-z0-9-]{1,12}$/.test(s.kind) ? { kind: s.kind } : {}) }; }
    out.hum = {
      sys: hs.key, stem: hs.stems ? pick(hs.stems, RENAMED[`${hs.key}/${H.stem}`] || H.stem, hs.stems[0].id) : null, tray: pick(hs.trays, H.tray, hs.trays[0] && hs.trays[0].id), insert: pick(hs.inserts, H.insert, hs.inserts[0].id), face: pick(hs.faceDeg, H.face, hs.faceDeg[0].id),
      retro: n(H.retro, -60, 110, 20), varus: n(H.varus, -15, 15, 0), flex: n(H.flex, -15, 15, 0), cut: n(H.cut, -20, 20, 0), ml: n(H.ml, -15, 15, 0), ap: n(H.ap, -15, 15, 0), trayDir: n(H.trayDir, -360, 360, 0), spacer: n(H.spacer, 0, 20, 0),
    };
  }
  const r = p.rom; if (r && typeof r === 'object') out.rom = { posture: ['neutral', 'A', 'B', 'C', 'plane', 'custom'].includes(r.posture) ? r.posture : 'A', ir: n(r.ir, -10, 90, 32), tilt: n(r.tilt, -20, 60, 23), up: n(r.up, -50, 50, -14), hara: n(r.hara, -10, 60, 0), rhythm: bool(r.rhythm), shr: n(r.shr, 0.5, 6, 1.9), count: r.count === 'rest' ? 'rest' : 'trunk' };
  return out;
}
