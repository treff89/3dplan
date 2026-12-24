// The planning case: everything between a segmented scan and the page. Runs inside the worker (and in tests).
import { add, sub, mul, dot, cross, unit, len, madd, perpTo, mvec, mmul, transpose, RAD, DEG } from './vec.js';
import { analyzeAnatomy, median } from './anatomy.js';
import { autoPlan as basePlan, contactMap, evaluate, evalGlenoid, placeHumerus, poseAt, glenoidEdits, humeralEdits, humeralDensity, aimScrews, autoHumerus, insertsFor, bestStem, refitPlate, PRESETS, sysG, sysH, sysP, val, NATIVE_RETRO } from './plan.js';
import { glenoidMeshes, humeralMeshes } from '../implants/geometry.js';
import { faceFits, fits, pairs, holeName, trayFor } from '../implants/catalogue.js';
import { boneField, meshField } from './mesh.js';
import { cutAtTop, dropLoose, metal } from './loose.js';
import { protrusion, OUTSIDE } from './protrusion.js';
import { romContext, romTable, elevationTable, romMap, poseMatrix, poseSwing, armMatrix, swingAngles, armLimits, poseContacts, thoraxFrame, armRotation, humeralBasis, ROM_DEFAULTS, POSTURE_PRESETS, SHARA_VERTICAL } from './rom.js';
import { armPose, loadSetup } from './load.js';
import { AUTO, tune } from './optimise.js';
import { muscleQuality, muscleFunction, GROUPS } from './muscle.js';
import { SCAP, HUM, CLAV } from './segment.js';
import { nearest, sample } from './grid.js';
import { nativeVersion, VERSION_CONST } from './version.js';
import { TARGETS, TIPS, NATIVE, POSTURE, BONE } from '../evidence/evidence.js';

const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : v);
const num = Number.isFinite;
/** Resting abduction of the arm on standing films: 12 +- 8.3 degrees (doi 10.1016/j.jseint.2025.05.001). */
export const HARA_MEAN = 12;

/** Build the case. demo: { age, sex, heightCm, weightKg, contrast }. */
export function buildCase(seg, demo = {}, onProgress = () => {}, volume = null) {
  onProgress(0.1, 'Finding the landmarks');
  let an = analyzeAnatomy(seg); const loose = dropLoose(seg, an.glenoid); if (loose) { seg.loose = (seg.loose || 0) + loose; if (loose > 0.2) an = analyzeAnatomy(seg); } seg.metal ||= metal(seg);
  const cx = { seg, an, sex: demo.sex || null, demo };
  onProgress(0.55, 'Judging the native version of the humerus');
  try { cx.version = nativeVersion(seg, an.humerus, volume); if (cx.version.method === 'estimated' && !(cx.version.deg >= -10 && cx.version.deg <= 65)) cx.version = { ...cx.version, deg: NATIVE_RETRO, sd: 11, mae: VERSION_CONST.mae, method: 'assumed', label: `population mean: the shape of the bone gave ${cx.version.deg}°, which is not believable` }; } catch { cx.version = { deg: NATIVE_RETRO, sd: 11, mae: VERSION_CONST.mae, method: 'assumed', label: 'population mean: it could not be judged from this scan' }; }
  onProgress(0.6, 'Measuring bone density');
  cx.density = boneDensity(cx);
  onProgress(0.7, 'Assessing the muscles');
  try { cx.quality = muscleQuality(cx); } catch { cx.quality = { muscles: {}, usable: false, note: 'The muscles could not be assessed in this scan.' }; }
  if (demo.contrast) cx.quality.note = 'Contrast was given: muscle fat is underestimated. ' + cx.quality.note;
  cx.walch = walch(an);
  cx.postureType = an.posture.scapIR <= 36 ? 'A' : an.posture.scapIR < 47 ? 'B' : 'C';
  return cx;
}

/** Glenoid vault and proximal humeral density in HU, and overall warnings. */
export function boneDensity(cx) {
  const { an, seg } = cx, g = an.glenoid, v = { sub: [], vault: [] };
  for (let x = -12; x <= 12; x += 1.5) for (let y = -9; y <= 9; y += 1.5) for (let h = 1; h <= 18; h += 1) {
    if (Math.hypot(x, y) > 12) continue; const p = add(madd(g.centre, g.n, -h), add(mul(g.up, x), mul(g.ant, y)));
    if (nearest(seg.grid, seg.labels, p) !== SCAP) continue; (h <= 5 ? v.sub : v.vault).push(sample(seg.grid, seg.hu, p));
  }
  const h = humeralDensity(cx), canal = an.humerus.canal.filter((c) => num(c.cortex) && c.h < -30), cort = canal.length ? median(canal.map((c) => c.cortex)) : NaN;
  const cysts = v.vault.filter((x) => x < 0).length / Math.max(1, v.vault.length);
  return { subchondral: v.sub.length ? median(v.sub) : NaN, vault: v.vault.length ? median(v.vault) : NaN, lowShare: 100 * cysts, vaultDepth: vaultDepth(cx), ...h, cortex: cort };
}
function vaultDepth(cx) { // bone available behind the centre of the glenoid, along the scapular axis
  const { an, seg } = cx, d = mul(an.fossa, -1); let last = 0; for (let h = 0.5; h < 60; h += 0.5) { if (nearest(seg.grid, seg.labels, madd(an.glenoid.centre, d, h)) === SCAP) last = h; else if (h - last > 2.5) break; } return last;
}

/** Glenoid wear pattern (Walch-like), from version, biconcavity and head position. A suggestion for the surgeon to confirm. */
export function walch(an) {
  const g = an.glenoid, bi = g.versionAnt - g.versionPost, s = an.subluxation;
  if (g.version > 8 || (g.version > 4 && s < 42)) return 'D';
  if (g.pre.version < -25) return 'C';
  if (bi > 9 && s > 55 && g.wearMm > 2.5) return 'B2'; // two facets alone are common in healthy glenoids
  if (g.version <= -15 || (s >= 70 && g.version < -12)) return 'B3';
  if (s > 60) return 'B1';
  return g.wearMm > 3 ? 'A2' : 'A1';
}
/** Superior wear pattern of cuff arthropathy (Favard-like). */
export function favard(an) { const d = an.glenoid.inclination - an.glenoid.pre.inclination, i = an.glenoid.inclination - 7; if (an.glenoid.wearSup > 2.5 || i > 12) return an.glenoid.wearSup > 5 ? 'E3' : 'E2'; if (an.glenoid.wearMm > 3) return 'E1'; return d > 5 ? 'E2' : 'E0'; }

/** Everything the page shows about the patient before planning. */
export function summary(cx) {
  const { an } = cx, g = an.glenoid, h = an.humerus, d = cx.density, native = {}; for (const n of NATIVE) native[n.id] = { label: n.label, unit: n.unit, ref: cx.sex === 'F' ? n.female : cx.sex === 'M' ? n.male : [(n.male[0] + n.female[0]) / 2, Math.max(n.male[1], n.female[1]) + Math.abs(n.male[0] - n.female[0]) / 2] };
  const bmi = cx.demo.heightCm && cx.demo.weightKg ? cx.demo.weightKg / (cx.demo.heightCm / 100) ** 2 : null;
  return {
    side: cx.seg.side, voxel: cx.seg.grid.voxel, demo: { ...cx.demo, bmi: bmi ? r1(bmi) : null },
    glenoid: { version: r1(g.version), inclination: r1(g.inclination), rsaAngle: r1(g.inferiorIncl), height: r1(g.height), width: r1(g.width), preVersion: r1(g.pre.version), preInclination: r1(g.pre.inclination), wear: r1(g.wearMm), walch: cx.walch, favard: favard(an), biconcave: r1(g.versionAnt - g.versionPost), vault: r1(d.vaultDepth), centre: g.centre, faceCentre: g.faceCentre, n: g.n, up: g.up, ant: g.ant },
    humerus: { headD: r1(2 * h.head.r), headPreD: r1(2 * h.headPre.r), nsa: r1(h.nsa), offset: r1(h.offset.medial), headAboveGT: r1(h.headAboveGT), shaftLen: r1(h.shaftLen), axis: h.axis, axisPoint: h.axisPoint, headC: h.head.c, canal: h.canal.map((c) => ({ h: c.h, inner: c.inner, outer: c.outer, cortex: c.cortex })) },
    version: { ...cx.version, constMae: VERSION_CONST.mae },
    joint: { subluxation: r1(an.subluxation), csa: r1(an.csa), ahd: r1(an.acromion.ahd), acromion: r1(an.acromion.thickness), gap: r1(an.headOffset.gap) },
    posture: { ...Object.fromEntries(Object.entries(an.posture).map(([k, v]) => [k, r1(v)])), type: cx.postureType },
    density: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, r1(v)])), bone: boneWarnings(cx), muscles: cx.quality,
    frame: an.frame, fossa: an.fossa, lm: an.lm, est: an.est, quality: an.quality, native, headFit: headFit(h),
    scan: scanWarnings(cx),
  };
}
function scanWarnings(cx) {
  const { an, seg } = cx, w = [], q = an.quality;
  if (q.humerusRms > 2 || q.scapulaRms > 3) w.push({ level: 'bad', text: q.humerusRms > 2 && q.scapulaRms > 2.8 ? 'What was found here does not look like a shoulder: possibly the hip in a scan of the whole body, or metal. Do not use this plan. Try the other side, or load a scan of the shoulder alone.' : `The ${q.humerusRms > 2 ? 'humerus' : 'scapula'} differs strongly from a normal one: a fracture, severe wear or a fault in the separation of the bones. Check the outlines on the slices before using anything here.` });
  if (q.scapulaSeen < 0.6) w.push({ level: 'bad', text: `Only about ${Math.round(10 * q.scapulaSeen) * 10}% of the scapula is in this scan: the plane of the scapula, version, inclination and everything built on them are not reliable.` });
  else if (an.est.TS || an.est.AI) w.push('The medial border or the tip of the scapula is outside the scan: the scapular plane and the version were estimated from a shape model (usually within a few degrees). Check them.');
  const o = an.headOffset, off = Math.hypot(o.post, o.sup, Math.max(0, o.gap - 4)), way = Math.abs(o.sup) >= Math.max(Math.abs(o.post), o.gap - 4) ? (o.sup > 0 ? 'above' : 'below') : Math.abs(o.post) > o.gap - 4 ? (o.post > 0 ? 'behind' : 'in front of') : 'away from';
  if (q.scapulaSeen < 0.6) { /* the joint cannot be placed */ } else if (off > 9 && way === 'above') w.push(`The head stands ${Math.round(o.sup)} mm too high in the socket, as with a large cuff tear. Lengthening is calculated from its normal place, so the arm will gain more than that against today.`);
  else if (off > 13 && !(q.humerusRms > 2 && q.scapulaRms > 2.8)) w.push({ level: 'bad', text: `The head is out of the socket in this scan: its centre lies ${Math.round(off)} mm ${way} its place. Lengthening and motion are calculated from a reduced joint; the comparison of the muscles with the own shoulder means nothing here.` });
  if (seg.loose > 0.2) w.push({ level: 'bad', text: `Loose pieces of bone (${r1(seg.loose)} ml) lie in front of the glenoid: a fracture of the rim or loose bodies. They were left out, and the baseplate is planned on the bone behind them. Check the slices.` });
  const cutTop = cutAtTop(seg, HUM, an.humerus.head.c, an.humerus.head.r + 6); if (cutTop > 60) w.push({ level: 'bad', text: 'The scan starts below the top of the humeral head: head, tuberosity and cut are guessed there.' });
  else if (!num(an.acromion.ahd) || cutAtTop(seg, SCAP) > 60) w.push('The top of the acromion or scapula is outside the scan: motion upwards, muscle lines and the load on the acromion are not reliable.');
  if (seg.metal.humerus > 0.25 || seg.metal.scapula > 0.25) w.push({ level: 'bad', text: `Metal, or a vein full of contrast medium, lies in or beside the ${seg.metal.humerus > 0.25 && seg.metal.scapula > 0.25 ? 'humerus and the scapula' : seg.metal.humerus > 0.25 ? 'humerus' : 'scapula'} (${r1(seg.metal.humerus + seg.metal.scapula)} ml). Bone edges, density and sizes near it are not reliable. A plate, nail or joint replacement is not removed in the plan.` });
  if (an.humerus.shaftLen >= 60 && !an.humerus.axisFromModel && an.humerus.axisRms > 1.8) w.push({ level: 'bad', text: 'The humeral shaft is not straight: a fracture, a healed one or a strong bow. Check the axis of the stem on the slices and the X-ray.' });
  if (an.humerus.shaftLen < 40) w.push({ level: 'bad', text: 'The humeral shaft is missing from this scan, or cut off along its side: its direction is a guess from the shape of the head, and with it stem, size and version. Only the glenoid side can be planned from this scan.' });
  else if (an.humerus.shaftLen < 75) w.push('Only a short piece of the humeral shaft was scanned: the stem axis and size are uncertain.');
  if (q.scapulaRms > 1.6 && q.scapulaRms <= 3) w.push('The scapula differs from the shape model more than usual: check the landmarks and the bone separation.');
  if (seg.grid.voxel > 1.05) w.push('Low resolution scan: small measurements are uncertain.');
  if (an.humerus.head.rms > 1.4) w.push('The humeral head is not round (collapse, fracture or osteophytes): the native centre is an estimate.');
  return w;
}
export function boneWarnings(cx) {
  const d = cx.density, by = Object.fromEntries(BONE.map((b) => [b.id, b])), out = [];
  const low = (v, id, text) => { if (num(v) && v < by[id].hu) out.push({ level: 'warn', text: `${text} (${Math.round(v)} HU, below ${Math.round(by[id].hu)}).`, why: by[id].meaning, refs: by[id].refs }); };
  low(d.meta, 'stemlessMeta', 'Very soft metaphyseal bone: avoid a stemless implant and consider cement or a longer stem');
  low(d.head, 'osteoHead', 'Low bone density in the humeral head suggests osteoporosis');
  low(d.gt, 'osteoGT', 'Very low density in the greater tuberosity: handle it with care');
  if (num(d.vault) && d.vault < 150) out.push({ level: 'warn', text: `Soft bone in the glenoid vault (${Math.round(d.vault)} HU): plan long, divergent screws and avoid over-reaming.`, why: 'Planning rule of this tool, not a validated cut-off.', refs: [] });
  if (d.lowShare > 12) out.push({ level: 'warn', text: `Cysts or voids fill about ${Math.round(d.lowShare)}% of the glenoid vault: check central fixation on the slices.`, why: 'Share of the vault below 0 HU.', refs: [] });
  if (num(d.vaultDepth) && d.vaultDepth < 18) out.push({ level: 'warn', text: `Little depth in the glenoid vault (${Math.round(d.vaultDepth)} mm): a graft or augment may be needed.`, why: 'Planning rule of this tool, not a validated cut-off.', refs: [] });
  if (num(d.cortex) && d.cortex < 2.5) out.push({ level: 'warn', text: `Thin humeral cortex (${r1(d.cortex)} mm): risk of fracture when broaching.`, why: 'Planning rule of this tool, not a validated cut-off.', refs: [] });
  return out;
}

// ═══ a plan ═══
/** Measurements, targets, tips and meshes of a plan. withMeshes false for quick comparisons. */
export function evaluatePlan(cx, plan, { meshes = true } = {}) {
  const ev = evaluate(cx, plan), ge = ev.ge, m = {}, add_ = (id, value, extra = {}) => { m[id] = { value, ...extra }; };
  if (ge) {
    add_('glenVersion', plan.glen.version); add_('glenInclination', plan.glen.tilt); add_('overhang', ge.overhang); add_('seating', ge.seat.pct); add_('lateralisation', ge.lateralFace); add_('distalisation', ev.distalisation);
    add_('lsa', ev.lsa); add_('dsa', ev.dsa); add_('humRetroversion', plan.hum.retro);
    const inf = ge.screws.find((s) => s.id === 'I'); add_('screwLen', Math.max(inf && inf.on ? inf.l : 0, ge.central ? ge.central.l : 0, plan.glen.post || 0));
  } else { add_('headSizeDiff', ev.hemi.headDiff); add_('corDev', ev.hemi.corDev); add_('headHeightAboveGT', ev.hemi.aboveGT, cx.an.humerus.head.rms < 0.9 ? { own: cx.an.humerus.headAboveGT } : {}); }
  if (ev.stem && num(ev.stem.fill)) add_('canalFill', ev.stem.fill);
  const out = { m: rate(plan, m), extra: extras(cx, plan, ev), pose: { C: ev.C, Hc: ev.h.centre, T: ev.T }, sites: sites(cx, plan, ev), warnings: planWarnings(cx, plan, ev), ctx: context(cx, plan, ev) };
  const texts = outsideTexts(plan, ev), lip = ev.hemi && ev.hemi.cover; if (texts.length) out.outside = { texts, marks: [] };
  if (meshes) { out.meshes = planMeshes(cx, plan, ev); const x = texts.length && protrusion(cx, ev, out.meshes.filter((q) => q.side === 'humerus')); if (x) { out.outside.marks = x.marks; if (x.mesh) out.meshes.push(x.mesh); } if (lip && lip.max > OVERHANG) out.outside.marks.push({ where: 'head', mm: r1(lip.max), side: lip.side, p: lip.p, out: lip.dir, word: 'overhang' }); if (ev.ge) out.contact = contactMap(cx, ev.ge.g); }
  return { ev, out };
}
/** Traffic light against the evidence targets. */
export function rate(plan, m) {
  for (const [id, x] of Object.entries(m)) { const t = TARGETS.find((q) => q.id === id); if (!t || !num(x.value)) { x.status = 'none'; continue; } if (plan.kind === 'hemi' && id.startsWith('rom')) { x.status = 'none'; x.why = 'The motion targets are for reverse replacements. Here the bones touch as in the native joint, mostly the tuberosity on the acromion with the arm unrotated.'; continue; } const v = x.value; x.label = t.label; x.unit = t.unit; x.good = t.good; x.warn = t.warn; x.why = t.why; if (num(x.own)) { x.good = [x.own - 2.5, x.own + 2]; x.warn = [x.own - 4.5, x.own + 4]; x.why = `The own head of this patient stands ${r1(x.own)} mm above the tuberosity, and the new one should too. ${t.why}`; } x.refs = t.refs; x.strength = t.strength; x.consensus = t.consensus; x.status = v >= t.good[0] - 1e-6 && v <= t.good[1] + 1e-6 ? 'ok' : v >= t.warn[0] - 1e-6 && v <= t.warn[1] + 1e-6 ? 'near' : 'out'; }
  return m;
}
function extras(cx, plan, ev) {
  const e = { global: r1(ev.lateralisation), anterior: r1(ev.anterior), gtAcromion: r1(ev.tension.acromion), stem: ev.stem ? { fill: ev.stem.fill, canal: ev.stem.canal, canalMm: r1(ev.stem.canalMm), beyondScan: ev.stem.beyondScan, breach: ev.breach ? r1(ev.breach.mm) : null, cortex: r1(ev.stem.cortex) } : null };
  if (ev.ge) { const g = ev.ge; Object.assign(e, { reamMl: r1(g.seat.reamMl), reamMax: r1(g.seat.reamMax), seatHU: Math.round(g.seat.hu), screws: g.screws.map((s) => ({ ...s, inside: r1(s.inside), hu: Math.round(s.hu), angle: Math.round(s.angle) })), post: g.post && { inside: g.post.inside, exit: g.post.exit }, central: g.central, corrV: r1(g.correctionV), corrT: r1(g.correctionT), corMedial: r1(g.lateral), scanLong: r1(ev.scanMove.distal), sizeMatch: ev.sizeMatch, plateLow: r1(g.plateLow) }); }
  else Object.assign(e, { hemi: Object.fromEntries(Object.entries(ev.hemi).map(([k, v]) => [k, typeof v === 'number' ? r1(v) : v])) });
  return e;
}
/** Geometry the handles and the alignment lines need. */
function sites(cx, plan, ev) {
  const h = ev.h, s = { hum: { o: h.o, axis: h.axis, m: h.m, k: h.k, e: h.e, w: h.w, seat: h.seat, q: h.q, centre: h.centre, cutPoint: h.cutPoint, R: h.R } };
  if (ev.ge) { const g = ev.ge.g; s.glen = { b: g.b, n: g.n, u: g.u, a: g.a, centre: g.centre, R: g.R, plateR: g.plateR, screws: g.screws.map((x) => ({ id: x.id, on: x.on, p: x.p, dir: x.dir, l: x.l })) }; }
  const an = cx.an; s.angles = { sgt: an.glenoid.supTub, acr: an.lm.ACL || an.lm.AL, gtLat: ev.rmove.gtLat, gtTop: ev.rmove.gtTop }; // points of the LSA and DSA, arm hanging
  return s;
}
const OVERHANG = 1.5; // mm of a hemi head beyond the native bone that is marked
/** The sphere that fits the native humeral head best: the one before the disease where the shape model could tell, otherwise the scanned surface. */
export const headFit = (h) => { const p = h.headPre && h.headPre.rms < 1.5 ? h.headPre : null, q = p || h.head; return { c: q.c, r: q.r, before: !!p }; };
/** The humeral component outside the bone, in words. */
function outsideTexts(plan, ev) {
  const b = ev.breach, w = [], lip = ev.hemi && ev.hemi.cover; if (lip && lip.max > OVERHANG) w.push(`The head overhangs the native bone by ${r1(lip.max)} mm on the ${lip.side} side: take a smaller head or turn its offset.`); if (!b) return w; const cup = plan.kind === 'reverse' && !ev.h.onlay;
  if (b.top.mm >= OUTSIDE) w.push(`The ${cup ? 'cup' : 'top of the stem'} comes through the bone below the cut: ${r1(b.top.mm)} mm on the ${b.top.side} side. Move it, change the size, or cut higher.`);
  if (b.shaft.mm >= OUTSIDE) w.push(`The stem comes through the shaft: ${r1(b.shaft.mm)} mm on the ${b.shaft.side} side. Choose another size, or move or tilt it.`);
  return w;
}
function planWarnings(cx, plan, ev) {
  const w = [], g = ev.ge;
  if (g) {
    if (!ev.sizeMatch) w.push('The polyethylene does not match the glenosphere diameter.');
    else if (!pairs(g.g.sphere, ev.h.insert)) w.push(g.g.sphere.poly ? 'A polyethylene glenosphere needs a metal liner.' : 'A metal liner needs a polyethylene glenosphere.');
    if (!fits(g.g.plate, g.g.sphere)) w.push('The maker does not combine this glenosphere with this baseplate.');
    if (ev.h.tray && ev.h.tray.stems && ev.h.stem && !ev.h.tray.stems.includes(ev.h.stem.item.variant)) w.push(`The ${ev.h.tray.label.toLowerCase()} does not go with this stem.`);
    if (ev.h.tray && ev.h.tray.only && !ev.h.tray.only(ev.h.insert)) w.push('This offset is made with the medium and long 0° metal inserts only.');
    { const f = ev.h.sys.faceDeg.find((x) => x.id === plan.hum.face), st = (ev.h.sys.stems || []).find((x) => x.id === plan.hum.stem); if (f && ev.h.insert.angle == null && !faceFits(f, 2 * g.g.R, st)) w.push(`The ${f.label} is not made for this ${f.takes && !f.takes.includes(2 * g.g.R) ? 'sphere size' : 'stem'}.`); }
    if (ev.h.sys.matched && Math.abs(ev.h.face - ev.h.sys.matched) > 0.6) w.push(`The maker pairs the angles of stem and insert so that they give ${ev.h.sys.matched}°; this pair gives ${r1(ev.h.face)}°.`);
    if (ev.h.insert.noSpacer && plan.hum.spacer) w.push(ev.h.insert.noSpacer);
    if (ev.h.sys.spacerPlus != null && plan.hum.spacer && val(ev.h.insert.plus) !== ev.h.sys.spacerPlus) w.push(`The maker allows the spacer with a +${ev.h.sys.spacerPlus} liner only.`);
    if (g.seat.pct < 50) w.push('Less than half of the baseplate rests on bone.');
    if (g.post && g.post.inside < 0.85) w.push('The central post or peg leaves the glenoid vault.');
    if (g.central && g.central.inside < 0.7) w.push('Much of the central screw lies outside bone.');
    if (g.screws.filter((s) => s.on && s.inside > 14).length < 2) w.push('Fewer than two peripheral screws hold more than 14 mm of bone.');
    for (const s of g.screws) if (s.on && s.exit) w.push(`The ${holeName(g.g.screws.find((q) => q.id === s.id)).toLowerCase()} screw projects more than 3 mm beyond the far cortex.`);
    if (g.seat.reamMax > 7) { const d = g.seat.reamDir, where = Math.abs(d) < 45 ? 'upper' : Math.abs(d) > 135 ? 'lower' : d > 0 ? 'front' : 'back'; w.push(`Reaming reaches ${r1(g.seat.reamMax)} mm deep at the ${where} edge: consider ${g.g.plate.wedge ? 'a larger augment' : 'an augment'}, a graft or less correction.`); }
  }
  w.unshift(...outsideTexts(plan, ev));
  if (ev.stem) { if (ev.stem.press > 1.2) w.push(`The stem reaches ${r1(ev.stem.press)} mm into the inner cortex: choose a smaller stem, move it, or ream.`); if (ev.stem.beyondScan) w.push('The stem tip lies beyond the scanned part of the humerus: its fit there is unknown.'); }
  if (ev.hemi && ev.hemi.proud > 1.5) w.push(`The head stands ${r1(ev.hemi.proud)} mm proud of the native joint surface: take a smaller head or cut lower.`);
  return w;
}

/** Flat facts for the evidence tips. */
export function context(cx, plan, ev, rom = null, elev = null) {
  const { an } = cx, d = cx.density, q = cx.quality.muscles || {}, f = (k) => (q[k] ? q[k].fat : NaN), bmi = cx.demo.heightCm && cx.demo.weightKg ? cx.demo.weightKg / (cx.demo.heightCm / 100) ** 2 : NaN, g = ev.ge, plate = g && g.g.plate, aug = plate && plate.wedge ? val(plate.wedge.deg) : NaN;
  const c = {
    procedure: plan.kind, type: ev.h.sys.type === 'either' ? (ev.h.onlay ? 'onlay' : 'inlay') : ev.h.sys.type, stemType: ev.h.sys.type, sex: cx.demo.sex, age: cx.demo.age, heightCm: cx.demo.heightCm, bmi,
    glenVersion: an.glenoid.version, glenInclination: an.glenoid.inclination, walch: cx.walch, subluxation: an.subluxation, acromionThickness: an.acromion.thickness,
    scapIR: plan.rom ? plan.rom.ir : an.posture.scapIR, hara: plan.rom ? plan.rom.hara : an.posture.haraScan, postureType: plan.rom ? plan.rom.posture : null,
    huHead: d.head, huGT: d.gt, huMeta: d.meta, huGlenoid: d.vault, deltoidFat: f('deltoid'), ssFat: f('supraspinatus'), isFat: f('infraspinatus'), tmFat: f('teres_minor'), scFat: f('subscapularis'), deltoidVolIndex: q.deltoid ? q.deltoid.volumeMl : NaN,
    cut: plan.hum.cut, canalFill: ev.stem ? ev.stem.fill : NaN, distalisation: g ? ev.distalisation : NaN, lateralisation: g ? g.lateralFace : NaN, lsa: g ? ev.lsa : NaN, dsa: g ? ev.dsa : NaN, retroversion: plan.hum.retro, nativeRetro: plan.nativeRetro, versionMethod: plan.nativeManual ? 'manual' : cx.version && cx.version.method, versionSd: cx.version ? cx.version.sd : NaN,
  };
  Object.assign(c, { csa: an.csa, glenHeight: an.glenoid.height, cuff: cx.demo.cuff || 'supra', humSys: plan.hum.sys, glenSys: plan.glen && plan.glen.sys, faceDeg: ev.h.face, constrained: ev.h.insert ? Boolean(ev.h.insert.constrained) : undefined });
  if (g) Object.assign(c, { screwsOn: g.screws.filter((s) => s.on).length + (g.central ? 1 : 0), planVersion: plan.glen.version, planTilt: plan.glen.tilt, seating: g.seat.pct, overhang: g.overhang, sphereD: 2 * g.g.R, augmentDeg: aug, correctionDeg: Math.hypot(g.correctionV, g.correctionT) });
  else Object.assign(c, { headDiff: ev.hemi.headDiff, corDev: ev.hemi.corDev });
  if (rom) Object.assign(c, { romER0: rom.er0.angle, romIR0: rom.ir0.angle, romAdd: rom.add.angle, romAbd: rom.abd.angle, romFlex: rom.flex.angle, romExt: rom.ext.angle });
  if (elev) Object.assign(c, { elevMean: elev.mean.all, elevEarly: elev.early });
  return c;
}
export function tipsFor(c) { const o = { warn: 0, tip: 1, info: 2 }; return TIPS.filter((t) => { try { return t.test(c); } catch { return false; } }).map(({ id, level, text, refs, when }) => ({ id, level, text: typeof text === 'function' ? text(c) : text, refs, when })).sort((a, b) => o[a.level] - o[b.level]); }

// ═══ meshes ═══
export function boneMeshes(cx) {
  const out = []; for (const [part, l] of [['scapula', SCAP], ['humerus', HUM], ['clavicle', CLAV]]) { const s = cx.an.surfaces[part]; if (!s) continue; const m = part === 'clavicle' ? meshField(s.field, [], { stride: 2 }) : meshField(s.field, [], { stride: 1 }); if (m) out.push({ part, label: l, positions: m.positions, indices: m.indices }); }
  return out;
}
export function planMeshes(cx, plan, ev) {
  const out = [], S = cx.an.surfaces;
  if (ev.ge) { out.push({ part: 'scapula', bone: true, ...pick(meshField(S.scapula.field, glenoidEdits(ev.ge.g), { stride: 1 })) }); for (const m of glenoidMeshes(ev.ge.g)) out.push({ ...m, side: 'glenoid' }); }
  const hm = meshField(S.humerus.field, humeralEdits(cx, ev.h), { stride: 1 }); if (hm) out.push({ part: 'humerus', bone: true, ...pick(hm) });
  for (const m of humeralMeshes(ev.h)) out.push({ ...m, side: 'humerus' });
  return out;
}
const pick = (m) => ({ positions: m.positions, indices: m.indices });

// ═══ motion ═══
export function posturePlan(cx, prefs = {}) { // default simulation posture from the patient's own scapula, corrected for lying down
  const t = cx.postureType, p = POSTURE_PRESETS[t]; return { posture: t, ir: p.ir, tilt: p.tilt, up: p.up, hara: HARA_MEAN, rhythm: false, shr: 1.9, count: 'trunk', ...prefs };
}
/** Rotation of the humerus with the arm at rest: the posture's scapula and the resting abduction. */
export function restPose(cx, plan, o) { return mmul(thoraxFrame(cx.an, o), mmul(armRotation(o.hara || 0, 0, 0), transpose(humeralBasis(cx.an, plan.nativeRetro ?? NATIVE_RETRO)))); }
/** Position of the arm in the muscle and load model at rest. */
export function poseOfRest(cx, plan) { const { o } = loadSetup(cx, { ...plan, rom: { ...posturePlan(cx), ...(plan.rom || {}) } }); return armPose(cx, plan, o, Math.max(5, o.hara || 0), 30).M; }
/** Adds the muscle and bone numbers to the facts for the tips. */
export function withBalance(c, b) { return Object.assign(c, { stretch: b.deltoid.front, stretchBefore: b.deltoid.before, longer: b.deltoid.longer, effort: b.deltoid.effort, boneRatio: b.bone.ratio, boneZone: b.bone.zone, jointAngle: b.joint.angle, jointEdge: b.joint.edge, jointRest: b.joint.rest, tasksLost: b.motion.tasks.n - b.motion.tasks.done, taskRows: b.motion.tasks.rows, scStretch: b.groups.subscapularis.stretch - b.groups.subscapularis.before, isStretch: b.groups.infraspinatus.stretch - b.groups.infraspinatus.before, armElevation: b.motion.elevation, acrHU: b.bone.hu, balance: b.parts }); }
export function runRom(cx, plan, ev, opts = {}, { maps = true } = {}) {
  const R = romContext(cx, plan, ev, opts), t = romTable(R), elev = elevationTable(R), m = {};
  for (const [id, k] of [['romAbd', 'abd'], ['romAdd', 'add'], ['romFlex', 'flex'], ['romExt', 'ext'], ['romER0', 'er0'], ['romIR0', 'ir0']]) m[id] = { value: t[k].angle };
  m.romElev = { value: elev.mean.all };
  return { R, out: { table: t, elev, m: rate(plan, m), maps: maps ? [romMap(R, 0), romMap(R, 90)] : null, opts: R.o, rest: t.rest, tips: tipsFor(context(cx, plan, ev, t, elev)) } };
}
/** swing: flexion (+) or extension (-) from the resting arm instead of an elevation in a plane. */
export function romPose(R, { el = 0, plane = 0, er = 0, swing = null }) { const M = swing != null ? poseSwing(R, swing, R.o.hara, er) : armMatrix(R, { el, plane, er }); return { M, contacts: poseContacts(R, M), C: R.C, Hc: R.ev.h.centre, arm: swing != null ? swingAngles(swing, R.o.hara, er) : { el, plane, er } }; }

/** A larger ball must free this much more useful motion (degrees in all: mean elevation, external rotation, extension and adduction) to be taken. */
const BALL_GAIN = 20;
/** Skeletally large: a glenoid higher than 40 mm (the average man has 39.5) in a patient not known to be under 168 cm, or a patient of 183 cm or more. */
export const largeFrame = (cx) => { const tall = cx.demo && num(cx.demo.heightCm) ? cx.demo.heightCm : null; return tall >= 183 || (cx.an.glenoid.height > 40 && !(tall && tall < 168)); };
/** Automatic plan. It starts with the smaller ball. In a skeletally large patient the larger ones are tried too, and one is taken if the motion test shows clearly less impingement without a longer arm or a worse seat. */
export function autoPlan(cx, presetId, prefs = {}) {
  let plan = basePlan(cx, presetId, prefs); if (plan.kind !== 'reverse' || prefs.ball || !largeFrame(cx)) return plan;
  const look = (p) => { const ev = evaluate(cx, p), R = romContext(cx, p, ev, { ...posturePlan(cx), coarse: true }), t = romTable(R), up = elevationTable(R).mean.all; return { d: 2 * ev.ge.g.R, up, free: up + Math.min(t.er0.angle, 60) + Math.min(t.ext.angle, 50) + Math.min(t.add.angle, 30), long: ev.distalisation, seat: ev.ge.seat.pct }; };
  let now = null; for (const ball of [39, 42]) {
    const G = sysG(plan.glen.sys), p = basePlan(cx, presetId, { ...prefs, ball, plate: plan.glen.plate }), d = (q) => val(G.spheres.find((s) => s.id === q.glen.sphere).d); if (d(p) <= d(plan) || !fits(G.baseplates.find((b) => b.id === p.glen.plate), G.spheres.find((s) => s.id === p.glen.sphere))) continue;
    now ||= look(plan); const x = look(p); if (x.free - now.free >= BALL_GAIN && x.up >= now.up - 3 && x.long <= Math.max(25, now.long + 1) && x.seat >= now.seat - 4) { plan = p; now = x; }
  }
  return plan;
}
/** Automatic plan, then the changes that improve the balance of motion, muscle tension and bone load for this patient (see optimise.js). Returns { plan, steps }. */
export function bestPlan(cx, presetId, prefs = {}, onStep = () => {}) {
  const plan = autoPlan(cx, presetId, prefs); plan.rom = plan.rom || posturePlan(cx); if (plan.kind !== 'reverse') return { plan, steps: [] };
  const T = tune(cx, plan, { ...AUTO, large: largeFrame(cx), onStep }); return { plan: T.plan, steps: T.log, from: T.first, to: T.a, tried: T.n };
}
/** Compare glenospheres (size, offset, eccentricity) by simulated motion: a quick table to choose from. */
export function compareSpheres(cx, plan, opts, onProgress = () => {}) {
  const sys = sysG(plan.glen.sys), hs = sysH(plan.hum.sys), liners = new Set(hs.inserts.map((i) => val(i.d))), pl = sys.baseplates.find((b) => b.id === plan.glen.plate), list = sys.spheres.filter((s) => liners.has(val(s.d)) && fits(pl, s)), out = [];
  list.forEach((s, k) => {
    onProgress(k / list.length, `Testing ${s.label}`);
    const p = { ...plan, glen: { ...plan.glen, sphere: s.id }, hum: { ...plan.hum, tray: trayFor(hs, plan.hum.tray, val(s.d), s.poly) } }, ins = insertsFor(p, hs, val(s.d)); if (!ins.length) return; if (!ins.some((i) => i.id === p.hum.insert)) { const h0 = val((hs.inserts.find((i) => i.id === plan.hum.insert) || ins[0]).h); p.hum.insert = ins.reduce((m, i) => (Math.abs(val(i.h) - h0) < Math.abs(val(m.h) - h0) ? i : m)).id; }
    const ev = evaluate(cx, p), Rc = romContext(cx, p, ev, opts), t = romTable(Rc), elev = elevationTable(Rc), g = (k2) => (k2 === 'elev' ? elev.mean.all : t[k2].angle);
    // reward the arcs patients use, with diminishing returns beyond the target; half of the credit for elevation goes to its mean over all arm rotations and planes
    const sc = [['abd', 90, 0.5], ['elev', 80, 0.9], ['add', 15, 2.2], ['flex', 120, 0.4], ['ext', 40, 1.2], ['er0', 40, 1.5], ['ir0', 60, 1.2]].reduce((a, [q, tgt, w]) => a + w * Math.min(1.15, Math.max(-0.4, g(q) / tgt)), 0);
    out.push({ id: s.id, label: s.label, insert: p.hum.insert, abd: g('abd'), elev: g('elev'), add: g('add'), flex: g('flex'), ext: g('ext'), er: g('er0'), ir: g('ir0'), overhang: r1(ev.ge.overhang), distal: r1(ev.distalisation), lateral: r1(ev.ge.lateralFace), score: sc - 0.12 * Math.max(0, ev.distalisation - 22) - 0.12 * Math.max(0, 2 - ev.distalisation) - 0.15 * Math.max(0, 3 - ev.ge.overhang) - 0.03 * Math.max(0, val(s.d) - 36) - 0.05 * Math.max(0, ev.ge.lateralFace - 6) });
  });
  return out.sort((a, b) => b.score - a.score);
}

export { evaluate, evalGlenoid, placeHumerus, humeralEdits, poseAt, aimScrews, autoHumerus, insertsFor, bestStem, refitPlate, PRESETS, sysG, sysH, sysP, val, NATIVE_RETRO, muscleFunction, GROUPS, thoraxFrame, humeralBasis, POSTURE_PRESETS, ROM_DEFAULTS, SHARA_VERTICAL, POSTURE, armLimits };
export { sub, cross, unit, len, perpTo, mvec, mmul, transpose, RAD, DEG, dot };
