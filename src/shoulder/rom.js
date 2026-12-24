// Impingement-free range of motion. The reconstructed joint is a ball joint about the glenosphere (or head) centre; the
// humerus with its implant is moved through standard arcs until it touches the prepared scapula, clavicle or its own
// component rim touches the scapular neck. Angles are given for the trunk (thorax) frame, so the resting posture of the
// scapula and the resting abduction of the arm (HARA) change the result, as they do in patients.
import { add, sub, mul, dot, cross, unit, len, dist, madd, perpTo, rotAxis, mmul, mvec, transpose, colsOf, RAD, DEG } from './vec.js';
import { SCAP, HUM, CLAV } from './segment.js';
import { nearest } from './grid.js';
import { edtSquared } from '../core/morph.js';
import { glenoidEdits, humeralEdits } from './plan.js';
import { POSTURE_PRESETS, ARM } from './posture.js';
import { cupMouth, humeralSkin } from '../implants/geometry.js';

/** SHARA 104 with the arm vertical = a supraspinatus fossa line sloping 14 deg down laterally (mean standing film). */
export const SHARA_VERTICAL = 104;
export { POSTURE_PRESETS, ARM };
export const ROM_DEFAULTS = { posture: 'A', ir: 32, tilt: 23, up: -14, hara: 0, rhythm: false, shr: 1.9, tol: 0.4, tolImplant: 0.2 };

const LAT = [1, 0, 0], ANTx = [0, 1, 0], UPx = [0, 0, 1]; // thorax coordinates: lateral, anterior, up (right-handed for a right shoulder)

/** Thorax axes in world space for a scapular posture. */
export function thoraxFrame(an, o) {
  const F = an.fossa, Uf = unit(perpTo(an.frame.U, F)), A = unit(cross(Uf, F)); // lateral, up, anterior of the scapula
  const B = colsOf(F, dot(A, an.frame.A) > 0 ? A : mul(A, -1), Uf);
  // scapula to thorax: upward rotation about the anterior axis, anterior tilt about the lateral axis, internal rotation about vertical
  const R = mmul(rotAxis(UPx, o.ir * RAD), mmul(rotAxis(LAT, -o.tilt * RAD), rotAxis(ANTx, -o.up * RAD)));
  return mmul(B, transpose(R));
}
/** Humeral axes (lateral, anterior, proximal) of the scanned bone, neutral when the forearm points forward. */
export function humeralBasis(an, nativeRetro) {
  const a = an.humerus.axis, em = unit(mvec(rotAxis(a, -nativeRetro * RAD), an.humerus.headDir));
  return colsOf(mul(em, -1), cross(em, a), a);
}
/** Rotation of the humerus in thorax coordinates. el: elevation (deg), plane: 0 abduction, 90 flexion, -90 extension; er: external rotation. */
export function armRotation(el, plane, er) {
  const p = plane * RAD, dir = [Math.cos(p), Math.sin(p), 0], ax = cross([0, 0, -1], dir);
  const S = rotAxis(ax, el * RAD); return mmul(S, rotAxis(UPx, -er * RAD));
}

/** Fixed bone as a signed-ish distance field (mm, 0 at the surface, negative inside). */
export function obstacleField(cx, plan, ev, { vox = 1.25, half = 82 } = {}) {
  const { seg, an } = cx, C = ev.C, n = Math.ceil(half / vox) * 2 + 1, dims = [n, n, n], o = C.map((v) => v - (vox * (n - 1)) / 2), N = n * n * n, m = new Uint8Array(N);
  const edits = ev.ge ? glenoidEdits(ev.ge.g) : [], reamBox = edits[0] ? edits[0].box : null, R = ev.h.R;
  for (let k = 0, q = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, q++) {
    const p = [o[0] + i * vox, o[1] + j * vox, o[2] + k * vox], l = nearest(seg.grid, seg.labels, p);
    if (l !== SCAP && l !== CLAV) continue;
    if (reamBox && l === SCAP && p.every((v, a) => v > reamBox.min[a] && v < reamBox.max[a]) && edits[0].sdf(p) < 0) continue;
    if (!ev.ge && dist(p, C) < R + 2.2) continue; // hemi: the joint surface itself
    m[q] = l;
  }
  const lut = new Uint8Array(256); lut[SCAP] = 1; lut[CLAV] = 1; const D = new Float32Array(N); edtSquared(m, lut, dims, D);
  const inv = new Uint8Array(256); inv[0] = 1; const E = new Float32Array(N); edtSquared(m, inv, dims, E, 8);
  for (let q = 0; q < N; q++) D[q] = m[q] ? -(Math.sqrt(Math.min(E[q], 64)) - 0.5) * vox : (Math.sqrt(D[q]) - 0.5) * vox;
  void an; return { grid: { dims, voxel: vox, origin: o }, D, label: m };
}

function field(f, x, y, z) {
  const g = f.grid, n = g.dims[0], v = g.voxel, a = (x - g.origin[0]) / v, b = (y - g.origin[1]) / v, c = (z - g.origin[2]) / v;
  if (!(a >= 0 && b >= 0 && c >= 0 && a < n - 1 && b < n - 1 && c < n - 1)) return 50;
  const i = a | 0, j = b | 0, k = c | 0, s = a - i, t = b - j, u = c - k, q = i + n * (j + n * k), D = f.D, P = n * n;
  return ((D[q] * (1 - s) + D[q + 1] * s) * (1 - t) + (D[q + n] * (1 - s) + D[q + n + 1] * s) * t) * (1 - u) + ((D[q + P] * (1 - s) + D[q + P + 1] * s) * (1 - t) + (D[q + P + n] * (1 - s) + D[q + P + n + 1] * s) * t) * u;
}
export const fieldAt = (f, p) => field(f, p[0], p[1], p[2]);

/** Sample points of the moving humerus relative to its joint centre: { P: Float32Array(3n), kind: Uint8Array } (0 bone, 1 implant rim). */
export function movingPoints(cx, plan, ev, { cell = 1.8, reach = 80 } = {}) {
  const { seg, an } = cx, h = ev.h, S = an.surfaces.humerus, ed = humeralEdits(cx, h), c = h.centre, seen = new Set(), out = [], kind = [];
  const put = (p, k) => { const d = sub(p, c); if (len(d) > reach) return; const key = `${Math.round(d[0] / cell)},${Math.round(d[1] / cell)},${Math.round(d[2] / cell)}`; if (!k && seen.has(key)) return; seen.add(key); out.push(d[0], d[1], d[2]); kind.push(k); };
  for (let i = 0; i < S.positions.length; i += 3) { const p = [S.positions[i], S.positions[i + 1], S.positions[i + 2]]; if (ed.every((e) => e.sdf(p) > -0.1)) put(p, 0); }
  if (h.sys.type !== 'resurfacing') { // edge of the resected bone
    for (let j = 0; j < 72; j++) { const a = (2 * Math.PI * j) / 72, d = add(mul(h.e, Math.cos(a)), mul(h.w, Math.sin(a))); let r = 0; for (let q = 5; q < 38; q += 0.4) if (nearest(seg.grid, seg.labels, madd(madd(h.cutPoint, h.k, -0.8), d, q)) === HUM) r = q; if (r) put(madd(madd(h.cutPoint, h.k, -0.4), d, r), 0); }
  }
  const skin = h.kind === 'reverse' ? humeralSkin(h) : null; // tray and liner as they are, without the bearing surface
  if (skin) { for (const p of skin) if (dot(sub(p, h.seat), h.k) > -0.5 && len(sub(p, c)) > h.R + 0.35) put(p, 1); } else if (h.kind === 'reverse') {
    const fe = unit(perpTo(h.e, h.f)), fw = cross(h.f, fe), ro = Math.max(cupMouth(h.R, h.jump) + 1.6, h.metaR * (h.onlay ? 1 : 0.9));
    for (let j = 0; j < 60; j++) { const a = (2 * Math.PI * j) / 60, d = add(mul(fe, Math.cos(a)), mul(fw, Math.sin(a))); for (const [r, z] of [[ro - 0.7, 0], [ro, -0.8], [ro, -3], ...(h.trayH > 4 ? [[ro, -6], [ro, -9]] : [])]) { const p = add(madd(h.rim, h.f, z), mul(d, r)); if (dot(sub(p, h.seat), h.k) > -0.5) put(p, 1); } }
  }
  return { P: new Float32Array(out), kind: Uint8Array.from(kind) };
}

export function romContext(cx, plan, ev, opts = {}) {
  const o = { ...ROM_DEFAULTS, ...(plan.rom || {}), ...opts };
  const key = `${o.coarse ? 2 : 1}|${ev.C.map((v) => v.toFixed(2))}|${JSON.stringify(plan.glen || null)}`; if (!cx.obst || cx.obst.key !== key) cx.obst = { key, f: obstacleField(cx, plan, ev, o.coarse ? { vox: 2 } : {}) }; // unchanged while only the humeral side moves
  return { cx, plan, ev, o, f: cx.obst.f, body: movingPoints(cx, plan, ev, o.coarse ? { cell: 2.6 } : {}), N: transpose(humeralBasis(cx.an, plan.nativeRetro ?? 26)), C: ev.C };
}

/** World rotation of the humerus (about the joint centre) for an arm position; scapular rhythm optionally shares the elevation. */
export function poseMatrix(R, el, plane, er) {
  const o = R.o; let up = o.up; if (o.rhythm && el > 0 && plane > -45 && plane <= 100) up += el / (1 + o.shr);
  return mmul(thoraxFrame(R.cx.an, { ...o, up }), mmul(armRotation(el, plane, er), R.N));
}
/** Flexion (+) or extension (-) that starts from the resting arm, which hangs a little abducted (hara) in most patients. */
export function poseSwing(R, deg, hara, er = 0) {
  const o = R.o; let up = o.up; if (o.rhythm && deg > 0) up += deg / (1 + o.shr);
  return mmul(thoraxFrame(R.cx.an, { ...o, up }), mmul(mmul(rotAxis(LAT, deg * RAD), armRotation(hara, 0, er)), R.N));
}
/** Least clearance in a pose: { d, i } (stops early once below `stop`). */
export function clearance(R, M, stop = -1e9, only = -1) {
  const { P, kind } = R.body, C = R.C, f = R.f; let d = 1e9, at = -1;
  for (let i = 0, k = 0; k < kind.length; i += 3, k++) {
    if (only >= 0 && kind[k] !== only) continue;
    const x = P[i], y = P[i + 1], z = P[i + 2];
    let v = field(f, M[0] * x + M[1] * y + M[2] * z + C[0], M[3] * x + M[4] * y + M[5] * z + C[1], M[6] * x + M[7] * y + M[8] * z + C[2]) - (kind[k] ? R.o.tolImplant : R.o.tol);
    if (v < d) { d = v; at = k; if (d < stop) break; }
  }
  return { d, i: at };
}
const worldPt = (R, M, k) => add(mvec(M, [R.body.P[3 * k], R.body.P[3 * k + 1], R.body.P[3 * k + 2]]), R.C);

/** Which structures touch. */
export function contactSite(R, M, k) {
  const an = R.cx.an, p = worldPt(R, M, k), lm = an.lm, d = (q) => dist(p, q), rel = sub(p, an.glenoid.faceCentre), acr = Math.min(d(lm.AL), d(lm.AT), d(lm.AA), d(an.acromion.centre)), cor = Math.min(d(lm.CP), d(add(mul(lm.CP, 0.6), mul(an.glenoid.supTub, 0.4))));
  const lab = nearest(R.f.grid, R.f.label, p), up = dot(rel, an.frame.U), G = an.glenoid, y = dot(rel, G.up), x = dot(rel, G.ant), out = Math.abs(dot(rel, unit(cross(G.up, G.ant))));
  const rim = Math.hypot(x / (G.width / 2), y / (G.height / 2)) < 1.5 && out < 10 && y < G.height / 2 + 5; // on or close to the edge of the glenoid, the root of the coracoid included
  const fixed = lab === CLAV ? 'clavicle' : rim || (up < 4 && cor > 20) ? (up < 4 ? 'scapular neck' : 'glenoid rim') : acr < cor ? 'acromion' : 'coracoid';
  let part = 'component rim';
  if (!R.body.kind[k]) { const h = an.humerus, q = add(R.ev.h.centre, [R.body.P[3 * k], R.body.P[3 * k + 1], R.body.P[3 * k + 2]]), g = Math.min(dist(q, h.gtTop), dist(q, h.gtLat)), l = dist(q, h.lt); const med = dot(sub(q, h.axisPoint), h.headDir); part = Math.min(g, l) < 20 ? (g < l ? 'greater tuberosity' : 'lesser tuberosity') : med > 0 ? 'calcar' : 'proximal shaft'; }
  return { fixed, part, p };
}

/** Sweep fn(angle) -> matrix from `from` to `to`; returns the last free angle, or the first interval if the start is in contact. */
function sweep(R, fn, from, to, step = 1) {
  const s = Math.sign(to - from) || 1; let a = from, free = clearance(R, fn(a), 0).d >= 0, blocked = !free, last = from, hit = null;
  if (!free) hit = { a, M: fn(a) };
  while ((to - a) * s > 0) {
    a += s * step; const M = fn(a), c = clearance(R, M, 0), ok = c.d >= 0;
    if (free && !ok) { hit = { a, M, i: c.i }; return { angle: last, site: contactSite(R, M, c.i), startBlocked: blocked, limit: false }; }
    if (ok) { free = true; last = a; }
    if (!free && Math.abs(a - from) > 25) break; // stays in contact: no usable arc
  }
  if (!free) { const c = clearance(R, hit.M); return { angle: from, site: contactSite(R, hit.M, c.i), startBlocked: true, limit: false, none: true }; }
  return { angle: last, site: null, startBlocked: blocked, limit: true };
}

/** All standard motions. */
export function romTable(R) {
  const h = R.o.hara, P = (el, pl, er = 0) => poseMatrix(R, el, pl, er), out = {};
  const run = (k, fn, a, b, val = (x) => x) => { const r = sweep(R, fn, a, b); out[k] = { ...r, raw: r.angle, angle: Math.round(val(r.angle)) }; };
  run('abd', (x) => P(x, 0), h, 150);
  run('add', (x) => (x >= 0 ? P(x, 0) : P(-x, 180)), h, -60, (x) => -x);
  run('scap', (x) => P(x, 30), h > 0 ? h : 0, 150);
  run('flex', (x) => poseSwing(R, x, h), 0, 160);
  run('ext', (x) => poseSwing(R, -x, h), 0, 90);
  run('er0', (x) => P(h, 0, x), 0, 90);
  run('ir0', (x) => P(h, 0, -x), 0, 110);
  run('er60', (x) => P(60, 0, x), 0, 100);
  run('ir60', (x) => P(60, 0, -x), 0, 100);
  // hand behind the back: internal rotation in 20 deg of extension
  run('irb', (x) => poseSwing(R, -20, h, -x), 0, 110);
  const rest = P(h, 0), c = clearance(R, rest), rim = R.ev.h.kind === 'reverse' ? clearance(R, rest, -1e9, 1) : null;
  out.rest = { clearance: c.d, site: c.d < 0 ? contactSite(R, rest, c.i) : null, rim: rim ? rim.d : null, shara: SHARA_VERTICAL + (R.o.up + 14) * -1 + h, hara: h };
  return out;
}

/** Arm rotations at which elevation is tested (internal negative), and the planes: 0 to the side, 30 the plane of the scapula, 90 to the front. */
export const ELEV_ROT = [-60, -45, -30, -15, 0, 15, 30, 45, 60];
export const ELEV_PLANES = [['abd', 0], ['scap', 30], ['flex', 90]];
const BONE = { acromion: 'acromion', coracoid: 'coracoid', clavicle: 'clavicle', 'scapular neck': 'glenoid', 'glenoid rim': 'glenoid' };
/** Highest elevation before contact with the arm held in each rotation, and the bone that stops it (after Fleet et al. 2026, 10.1016/j.jse.2026.12.025).
 *  A rotation that is not free at the side starts at the first free elevation. */
export function elevationTable(R, { rots = ELEV_ROT, planes = ELEV_PLANES, top = 150 } = {}) {
  const h = Math.max(0, R.o.hara), rows = planes.map(([id, plane]) => ({ id, plane, cells: rots.map((er) => {
    const from = id === 'flex' ? 0 : h, M = (x) => (id === 'flex' ? poseSwing(R, x, h, er) : poseMatrix(R, x, plane, er)), free = (x) => clearance(R, M(x), 0).d >= 0;
    let a = from; while (a <= 90 && !free(a)) a += 5; if (a > 90) { const c = clearance(R, M(from)); return { er, angle: null, bone: BONE[contactSite(R, M(from), c.i).fixed] }; }
    while (a < top && free(a + 4)) a += 4; let k = 0; while (k < 3 && a < top && free(a + 1)) { a += 1; k++; } if (a >= top) return { er, angle: top, bone: null };
    const X = M(a + 1), site = contactSite(R, X, clearance(R, X).i); return { er, angle: a, bone: BONE[site.fixed], part: site.part };
  }) }));
  const all = rows.flatMap((r) => r.cells), avg = (l) => (l.length ? Math.round(l.reduce((s, c) => s + (c.angle || 0), 0) / l.length) : null), count = {}; for (const c of all) count[c.bone || 'none'] = (count[c.bone || 'none'] || 0) + 1;
  return { rots, rows, mean: { ...Object.fromEntries(rows.map((r) => [r.id, avg(r.cells)])), all: avg(all) }, count, early: all.filter((c) => (c.bone === 'glenoid' || c.bone === 'coracoid') && (c.angle || 0) < 60).length, n: all.length };
}

/** Free map over elevation (rows) and rotation (columns) for one plane: Int8Array clearance in 0.5 mm, contacts negative. */
export function romMap(R, plane = 0, { el = [-20, 140], er = [-90, 90], step = 5 } = {}) {
  const ne = Math.round((el[1] - el[0]) / step) + 1, nr = Math.round((er[1] - er[0]) / step) + 1, v = new Int8Array(ne * nr);
  for (let i = 0; i < ne; i++) for (let j = 0; j < nr; j++) { const e = el[0] + i * step, c = clearance(R, e >= 0 ? poseMatrix(R, e, plane, er[0] + j * step) : poseMatrix(R, -e, plane + 180, er[0] + j * step), -4).d; v[i * nr + j] = Math.max(-100, Math.min(100, Math.round(c * 2))); }
  return { plane, el, er, step, ne, nr, v };
}
/** World rotation for an arm set by hand; negative elevation is the opposite plane. */
export const armMatrix = (R, { el = 0, plane = 0, er = 0 }) => (el < 0 ? poseMatrix(R, -el, plane + 180, er) : poseMatrix(R, el, plane, er));
/** The same three angles for a swing forwards or backwards from the resting arm (poseSwing). */
export function swingAngles(deg, hara, er = 0) {
  const A = mmul(rotAxis(LAT, deg * RAD), armRotation(hara, 0, er)), d = mvec(A, [0, 0, -1]), el = Math.acos(Math.max(-1, Math.min(1, -d[2]))) * DEG, plane = el < 0.5 ? 0 : Math.atan2(d[1], d[0]) * DEG;
  const Z = mmul(transpose(armRotation(el, plane, 0)), A); return { el, plane, er: -Math.atan2(Z[3], Z[0]) * DEG };
}
/** For each of the three angles, the other two held: every stretch free of contact over its whole range, in whole degrees, and what stops the arm at the ends of the present one
 *  (if the arm is in contact where it is: the nearest one of more than a degree or two). { el: { free, runs: [[lo, hi], ...], at: index of that stretch or -1, sites: [low end, high end] } ... };
 *  a site of null means nothing touches up to the end of the range. step > 1 is quicker and may miss a contact narrower than that. */
export function armLimits(R, arm, { step = 1, axes = ['el', 'plane', 'er'] } = {}) {
  const out = {};
  for (const k of axes) {
    const [a, b] = ARM[k], v = Math.round(Math.max(a, Math.min(b, arm[k]))), M = (x) => armMatrix(R, { ...arm, [k]: x }), ok = (x) => clearance(R, M(x), 0).d >= 0, runs = [];
    let x = a, was = ok(a), from = was ? a : null; const turn = (y, now) => { if (now) from = y; else runs.push([from, y - 1]); was = now; };
    while (x < b) { const y = Math.min(b, x + step), now = ok(y); if (now !== was) { let z = x + 1; while (z < y && ok(z) === was) z++; turn(z, now); } x = y; } if (was) runs.push([from, b]);
    const gap = ([lo, hi]) => Math.max(lo - v, v - hi, 0), size = (r) => gap(r) + (gap(r) && r[1] - r[0] < 2 ? 1000 : 0), at = runs.reduce((m, r, i) => (m < 0 || size(r) < size(runs[m]) ? i : m), -1), site = (y) => { const X = M(y), { fixed, part } = contactSite(R, X, clearance(R, X).i); return { fixed, part }; };
    out[k] = { free: at >= 0 && gap(runs[at]) === 0, runs, at, sites: at < 0 ? [null, null] : [runs[at][0] > a ? site(runs[at][0] - 1) : null, runs[at][1] < b ? site(runs[at][1] + 1) : null] };
  }
  return out;
}
/** Contact points (world) in a pose, for display. */
export function poseContacts(R, M, max = 160) {
  const { P, kind } = R.body, C = R.C, out = [];
  for (let k = 0; k < kind.length && out.length < max; k++) { const q = add(mvec(M, [P[3 * k], P[3 * k + 1], P[3 * k + 2]]), C); if (fieldAt(R.f, q) - (kind[k] ? R.o.tolImplant : R.o.tol) < 0) out.push(q); }
  return out;
}
export { DEG };
