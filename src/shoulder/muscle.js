// Muscles: where the deltoid and cuff run before and after the reconstruction, how their moment arms and lengths change,
// and what the scan says about their quality. Attachments come from open models (see muscle-model.js) fitted to the
// patient's landmarks; paths are elastic strings pulled tight around bone and implant. Everything here is an estimate.
import { add, sub, mul, dot, cross, unit, len, dist, madd, perpTo, rotAxis, mvec, transpose, colsOf, RAD, DEG } from './vec.js';
import { FRAMES, LINES, HUMERUS_HEAD } from './muscle-model.js';
import { rigid } from './ssm.js';
import { SCAP, HUM, CLAV, OTHER } from './segment.js';
import { nearest, sample } from './grid.js';
import { edtSquared } from '../core/morph.js';
import { median } from './anatomy.js';
import { humeralBasis, fieldAt } from './rom.js';
import { humeralEdits, poseAt } from './plan.js';
import { MUSCLE } from '../evidence/evidence.js';

export const GROUPS = {
  deltoid_anterior: 'Deltoid, anterior', deltoid_middle: 'Deltoid, middle', deltoid_posterior: 'Deltoid, posterior',
  supraspinatus: 'Supraspinatus', infraspinatus: 'Infraspinatus', teres_minor: 'Teres minor', subscapularis: 'Subscapularis',
};
export const GROUP_COLOUR = { deltoid_anterior: '#e4572e', deltoid_middle: '#f0803c', deltoid_posterior: '#c8452f', supraspinatus: '#3f88c5', infraspinatus: '#2a9d8f', teres_minor: '#8ab17d', subscapularis: '#9b5de5' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Attachment points of the deltoid and cuff lines on this patient (world, humerus as scanned). */
export function attachments(cx, nativeRetro = 26) {
  const an = cx.an, lm = an.lm, S = FRAMES.dsem.scapula, w = [1, 0.7, 1, 0.8, 1.5];
  const scap = rigid(['AA', 'AI', 'TS', 'PC', 'GC'].map((k) => S[k]), [lm.AA, lm.AI, lm.TS, lm.CP, an.glenoid.faceCentre], w, true);
  const sp = (p) => add(mul(mvec(scap.R, p), scap.s), scap.t);
  const B = humeralBasis(an, nativeRetro), k = an.humerus.head.r / HUMERUS_HEAD.dsem, hc = an.humerus.head.c;
  const hp = (p) => add(hc, mvec(B, [p[2] * k, p[0] * k, p[1] * k])); // model: x anterior, y proximal, z lateral
  const near = an.surfaces.humerus.near, P = an.surfaces.humerus.positions, sn = an.surfaces.scapula.near, SP = an.surfaces.scapula.positions;
  const snapH = (p, m = 14) => { const h = near && near.find(p[0], p[1], p[2], m); return h ? [P[h.i], P[h.i + 1], P[h.i + 2]] : p; };
  const snapS = (p, m = 16, side = null) => { const q = side ? madd(p, side, 7) : p, h = sn && sn.find(q[0], q[1], q[2], m); return h ? [SP[h.i], SP[h.i + 1], SP[h.i + 2]] : p; }; // side: on the muscle's face of the blade, which is only a few millimetres thick
  const clav = clavicleEdge(cx), out = [], ways = {};
  for (const l of LINES) {
    if (l.model !== 'dsem') continue;
    const g = l.muscle === 'deltoid' ? `deltoid_${l.part}` : l.muscle; if (!GROUPS[g]) continue;
    const o = l.points[0], i = l.points[l.points.length - 1];
    ways[g] ||= route(cx, g); const from = o.body === 'clavicle' ? clav((157.5 - o.p[2]) * scap.s) : madd(snapS(sp(o.p), 20, ways[g].side), ways[g].side, 1.5); // the belly begins on the bone, not in it
    const base = snapH(hp(i.p)); // tendons sit on the bone, muscle bellies about 2 mm off it
    out.push({ id: l.id, g, way: ways[g], o: from, i: base, fmax: l.fmax, lopt: l.lopt * scap.s, penn: l.penn });
  }
  return { lines: out, scale: scap.s, headScale: k, est: Object.values(an.est).some(Boolean) || an.humerus.shaftLen < 75 };
}
/** Anterior edge of the lateral clavicle at a distance from its outer end; from the scan if it was segmented. */
export function clavicleEdge(cx) {
  const an = cx.an, S = an.surfaces.clavicle, ac = add(mul(an.lm.AT, 0.55), mul(an.acromion.centre, 0.45)), med = unit(add(mul(an.frame.L, -0.8), mul(an.frame.A, 0.6)));
  const pts = []; if (S) for (let i = 0; i < S.positions.length; i += 9) pts.push([S.positions[i], S.positions[i + 1], S.positions[i + 2]]);
  if (pts.length > 150) {
    const end = pts.reduce((m, p) => (dist(p, ac) < dist(m, ac) ? p : m));
    return (d) => { const sh = pts.filter((p) => Math.abs(dist(p, end) - d) < 3); return sh.length ? sh.reduce((m, p) => (dot(p, an.frame.A) > dot(m, an.frame.A) ? p : m)) : madd(end, med, d); };
  }
  return (d) => madd(add(ac, mul(an.frame.U, 2)), med, d);
}

/** Distance field of the humerus after the cut, in scan position, with the implant's outer shape added. */
function humerusField(cx, ev, vox = 1.6) {
  const { seg, an } = cx, c = ev ? ev.h.centre : an.humerus.head.c, n = 2 * Math.ceil(64 / vox) + 1, dims = [n, n, n], o = c.map((v) => v - (vox * (n - 1)) / 2), N = n ** 3, m = new Uint8Array(N), ed = ev ? humeralEdits(cx, ev.h) : [];
  for (let k = 0, q = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, q++) {
    const p = [o[0] + i * vox, o[1] + j * vox, o[2] + k * vox];
    if (nearest(seg.grid, seg.labels, p) === HUM && ed.every((e) => e.sdf(p) > 0)) m[q] = 1;
  }
  const D = new Float32Array(N), lut = new Uint8Array(256); lut[1] = 1; edtSquared(m, lut, dims, D);
  const E = new Float32Array(N), inv = new Uint8Array(256); inv[0] = 1; edtSquared(m, inv, dims, E, 12);
  for (let q = 0; q < N; q++) D[q] = m[q] ? -(Math.sqrt(Math.min(E[q], 144)) - 0.5) * vox : (Math.sqrt(D[q]) - 0.5) * vox;
  return { grid: { dims, voxel: vox, origin: o }, D };
}
const SEAL = 3; // mm: gaps and holes narrower than twice this are closed; the blade is thinner than a voxel in places, and no muscle passes through it
export function boneOnlyField(cx, vox = 1.6) { // intact scapula and clavicle
  const { seg, an } = cx, c = madd(an.glenoid.faceCentre, an.frame.L, -26), n = 2 * Math.ceil(84 / vox) + 1, dims = [n, n, n], o = c.map((v) => v - (vox * (n - 1)) / 2), N = n ** 3, m = new Uint8Array(N);
  for (let k = 0, q = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const l = nearest(seg.grid, seg.labels, [o[0] + i * vox, o[1] + j * vox, o[2] + k * vox]); if (l === SCAP || l === CLAV) m[q] = 1; }
  const D = new Float32Array(N), lut = new Uint8Array(256); lut[1] = 1; edtSquared(m, lut, dims, D);
  const far = (SEAL / vox) ** 2, w = new Uint8Array(N); for (let q = 0; q < N; q++) if (D[q] >= far) w[q] = 1; const E = new Float32Array(N); edtSquared(w, lut, dims, E); // closing: distance to the space at least SEAL away from bone
  for (let q = 0; q < N; q++) D[q] = w[q] ? (Math.sqrt(D[q]) - 0.5) * vox : SEAL - Math.sqrt(E[q]) * vox;
  return { grid: { dims, voxel: vox, origin: o }, D };
}

/** The side of the scapula on which a muscle runs, the place beside the glenoid that it passes on its way to the humerus, and how far its middle keeps from the scapula (mm). */
export function route(cx, g) {
  const an = cx.an, { L, A, U } = an.frame, G = an.glenoid, at = (up, ant, a, l) => add(add(madd(G.faceCentre, G.up, up), mul(G.ant, ant * G.width * 0.5)), add(mul(A, a), mul(L, l)));
  if (g === 'supraspinatus') return { side: unit(add(U, mul(L, 0.1))), gate: madd(madd(G.supTub, U, 9), L, -3), skin: 3, under: true }; // under the acromion and the clavicle
  if (g === 'infraspinatus') return { side: mul(A, -1), gate: at(5, -1, -9, -7), skin: 4 };
  if (g === 'teres_minor') return { side: mul(A, -1), gate: at(-0.35 * G.height, -0.9, -9, -7), skin: 4 };
  if (g === 'subscapularis') return { side: A, gate: at(-2, 1, 8, -6), skin: 4 };
  return { side: unit(g === 'deltoid_posterior' ? add(mul(A, -1), mul(L, 0.5)) : g === 'deltoid_anterior' ? add(A, mul(L, 0.6)) : L), gate: null, skin: 7, lies: (p) => { const d = sub(p, G.faceCentre); return dot(d, L) < 2 && dot(d, U) < (dot(d, A) > 10 ? 34 : 14); } }; // over the blade and the coracoid it lies on other muscles, not on bare bone
}

/** One joint state (native or reconstructed): obstacle distance for a humeral pose. */
export function jointState(cx, ev = null, scapField = null, vox = undefined) {
  const an = cx.an;
  return { cx, ev, hf: humerusField(cx, ev, vox), sf: scapField || boneOnlyField(cx), Hc: ev ? ev.h.centre : an.humerus.head.c, C: ev ? ev.C : an.humerus.head.c, ball: ev ? { r: ev.h.R + (ev.h.kind === 'reverse' ? 1 : 0) } : { r: an.humerus.head.r } };
}

/** String from o to i around the obstacles. M: humeral rotation about the joint centre; way: route() of its muscle. It is laid on the muscle's own side of the
 *  scapula, or taken over from the position before (start), and pulled tight in small steps; a step or a stretch between two points that would cross the scapula is not taken. Returns { P, L, hum, sca } with contact flags. */
export function pull(J, M, o, i, { n = 24, skin = 2.5, iters = 60, way = null, lift = 0, start = null } = {}) {
  const Mt = transpose(M), C = J.C, Hc = J.Hc, end = add(mvec(M, sub(i, Hc)), C), toH = (p) => add(mvec(Mt, sub(p, C)), Hc), side = way ? way.side : null, gate = way && way.gate, deep = way && !way.under ? side : null, skinS = (way && way.skin) || skin, lies = way && way.lies;
  const dh = (p) => Math.min(fieldAt(J.hf, toH(p)), dist(p, C) - J.ball.r), ds = (p) => fieldAt(J.sf, p);
  const grad = (f, p) => { const e = 0.8, g = [f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]; const l = len(g); return l > 1e-6 ? mul(g, 1 / l) : unit(sub(p, C)); };
  // an arc bulging away from the joint, and towards the muscle's side, so that the string slides on from outside; the cuff goes by way of its gate
  const from = gate || o, mid = mul(add(from, end), 0.5), chord = unit(sub(end, from)); let out = perpTo(sub(mid, C), chord); const ol = len(out);
  out = ol > 3 ? mul(out, 1 / ol) : unit(perpTo(mul(J.cx.an.fossa, 1), chord)); if (side) { const q = add(out, mul(perpTo(side, chord), 1.2)); out = len(q) > 0.2 ? unit(perpTo(q, chord)) : unit(perpTo(side, chord)); }
  const bulge = Math.max(0, J.ball.r + 10 - Math.max(0, dot(sub(mid, C), out))) + 4 + lift, cut = gate ? Math.max(0.2, Math.min(0.6, dist(o, gate) / (dist(o, gate) + dist(gate, end) + 1))) : 0;
  // attachments sit on bone: the clearance tapers off there (t: 0 at the scapula, 1 at the humerus)
  const ease = (t) => Math.min(1, t / 0.17, (1 - t) / 0.17), clearS = (t, p) => (skinS === skin || (lies && !lies(p)) ? skin * ease(t) : skinS * Math.min(1, t / 0.08)), half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  /** A new point is brought off the scapula, on the right side of it. */
  const free = (p, t) => {
    if (!side) return p; if (way.under) { let b = -99, q = p; for (let h = -3; h <= 12; h += 1.5) { const x = madd(p, side, h), d = Math.min(ds(x), 6) - 0.15 * Math.abs(h); if (d > b) { b = d; q = x; } } return q; }
    const own = !gate || t < cut * 0.75; for (let h = 0; h < 40 && ds(p) < clearS(t, p); h++) p = madd(p, own ? side : grad(ds, p), 1.5); return p;
  };
  let m = n / 4, P = Array.from({ length: m + 1 }, (_, k) => { const t = k / m; if (!k) return o; if (k === m) return end; if (t < cut) return free(add(mul(o, 1 - t / cut), mul(gate, t / cut)), t); const u = (t - cut) / (1 - cut); return free(madd(add(mul(from, 1 - u), mul(end, u)), out, bulge * Math.sin(Math.PI * u)), t); });
  if (start && start.length === n + 1) { const shift = sub(end, start[n]); m = n; P = start.map((p, k) => (!k ? o : k === n ? end : free(madd(p, shift, k / n), k / n))); } // the line of the position before: the muscle slides on, it does not jump to another way round the head
  for (;;) { // from coarse to fine: the shape as a whole settles while the pieces are few
    const looks = m <= n / 4 ? [0.17, 0.33, 0.5, 0.67, 0.83] : m <= n / 2 ? [0.25, 0.5, 0.75] : [0.5]; // places along a stretch that are looked at
    for (let it = 0; it < (m === n ? iters : Math.min(24, iters)); it++) for (let pass = 0; pass < 2; pass++) for (let k = 1 + ((it + pass) & 1); k < m; k += 2) {
      const t = k / m; let p = mul(add(P[k - 1], P[k + 1]), 0.5);
      const s = skin * ease(t), a = dh(p); if (a < s) p = madd(p, grad(dh, p), Math.min(s - a, 6));
      const z = clearS(t, p), b = ds(p); if (b < z) p = madd(p, b < -1 && deep ? deep : grad(ds, p), Math.min(z - b, 6));
      if (b < 12 || (looks.length > 1 && b < 30)) { // close to the scapula: neither the step nor the stretches to the neighbours may cross it
        for (const q of [P[k - 1], P[k + 1]]) { let d = 99, h = null, f = 0.5; for (const v of looks) { const x = v === 0.5 ? half(p, q) : add(mul(p, 1 - v), mul(q, v)), e = ds(x); if (e < d) { d = e; h = x; f = v; } } const lim = 0.6 * z; if (d < lim) p = madd(p, d < (looks.length > 1 ? -1 : -2.5) && deep ? deep : grad(ds, h), Math.min((lim - d) * (0.5 / (1 - f)), 6)); }
        if (b < 6 && ds(half(P[k], p)) < -0.5 && ds(P[k]) >= 0) continue;
      }
      P[k] = p;
    }
    if (m >= n) break; const Q = [P[0]]; for (let k = 1; k <= m; k++) Q.push(free(half(P[k - 1], P[k]), (k - 0.5) / m), P[k]); P = Q; m *= 2;
  }
  let L = 0; const hum = [], sca = [];
  for (let k = 0; k <= n; k++) { const t = k / n; if (k) L += dist(P[k], P[k - 1]); hum.push(k > 0 && (k === n || dh(P[k]) < skin * ease(t) + 0.45)); sca.push(k < n && (k === 0 || ds(P[k]) < clearS(t, P[k]) + 0.45)); }
  if (side && !way.under) { // caught on the wrong side of a process of bone (the coracoid): once more from further out, and the better one counts
    const caught = (Q) => { let m = 0; for (let k = 1; k <= n; k++) for (const v of [0.25, 0.5, 0.75, 1]) { if (k === n && v > 0.5) continue; if (ds(add(mul(Q[k - 1], 1 - v), mul(Q[k], v))) < -1) m++; } return m; }, c = caught(P);
    if (c) { if (lift >= 24) return { P, L, hum, sca, caught: c }; const r = pull(J, M, o, i, { n, skin, iters, way, lift: lift + 12 }); if ((r.caught || 0) < c) return r; return { P, L, hum, sca, caught: c }; }
  }
  return { P, L, hum, sca };
}

/** Where the pull leaves the humerus: point and unit direction towards the scapula. */
function pullOn(s) {
  const n = s.P.length - 1; let k = n; while (k > 1 && s.hum[k - 1]) k--; // walk up from the insertion while the string lies on the humerus
  // a gap may hide a second contact (e.g. the tuberosity): continue to the last contact with the humerus
  for (let j = 1; j < k; j++) if (s.hum[j] && !s.sca[j]) { k = j; break; }
  const a = s.P[k], b = s.P[Math.max(0, k - 2)]; return { p: a, dir: unit(sub(b, a)) };
}
/** Moment arms (mm) of a pull about the joint centre: + abduction, + flexion, + external rotation about the shaft. */
function momentArms(cx, C, M, u) {
  const F = cx.an.fossa, U = unit(perpTo(cx.an.frame.U, F)), A = unit(cross(U, F)), t = cross(sub(u.p, C), u.dir), a = mvec(M, cx.an.humerus.axis);
  return { abd: -dot(t, A) * Math.sign(dot(A, cx.an.frame.A)), flex: dot(t, F), er: -dot(t, a) };
}

const ACTIVE = (l) => Math.exp(-(((l - 1) / 0.45) ** 2)); // active force against fibre length (Hill-type, normalised)
export const ABD = [15, 30, 45, 60, 75, 90];

/** Compare the native and reconstructed shoulder over glenohumeral abduction in the scapular plane. */
export function muscleFunction(cx, plan, ev, quality = null) {
  const at = attachments(cx, plan.nativeRetro ?? 26), sf = cx.msf || (cx.msf = boneOnlyField(cx)), N = jointState(cx, null, sf), R = jointState(cx, ev, sf), G = {}, paths = {};
  for (const [k, label] of Object.entries(GROUPS)) G[k] = { label, native: [], rev: [], fmax: 0 };
  const last = new Map(), calc = (J, M, l) => { const key = `${J.ev ? 'r' : 'n'}${l.id}`, s = pull(J, M, l.o, l.i, { way: l.way, start: last.get(key) }), u = pullOn(s); last.set(key, s.P); return { s, ...momentArms(cx, J.C, M, u), L: s.L, dir: u.dir }; };
  const nm = cx.an.glenoid.pre.n; // direction into the socket is -normal
  for (const ang of ABD) {
    const M = poseAt(cx, plan, { ghAbd: ang }), acc = {};
    for (const l of at.lines) {
      const a = calc(N, M, l), b = calc(R, M, l), g = (acc[l.g] = acc[l.g] || { w: 0, n: z0(), r: z0() }); g.w += l.fmax;
      if (ang === 30) l.L30 = a.L;
      l.res = l.res || []; l.res.push({ a, b });
      for (const [t, x] of [[g.n, a], [g.r, b]]) { t.abd += l.fmax * x.abd; t.flex += l.fmax * x.flex; t.er += l.fmax * x.er; t.L += l.fmax * x.L; t.comp += -l.fmax * dot(x.dir, nm); t.sup += l.fmax * dot(x.dir, cx.an.glenoid.up); }
      if (ang === 30) { (paths.native = paths.native || []).push({ id: l.id, g: l.g, P: a.s.P }); (paths.rev = paths.rev || []).push({ id: l.id, g: l.g, P: b.s.P }); }
    }
    for (const [k, g] of Object.entries(acc)) { const d = (t) => Object.fromEntries(Object.entries(t).map(([q, v]) => [q, v / g.w])); G[k].native.push(d(g.n)); G[k].rev.push(d(g.r)); G[k].fmax = g.w; }
  }
  // capacity: strength x moment arm x active length factor, native fibre length taken as optimal at 30 deg
  const fat = (g) => { const q = quality && quality.muscles && quality.muscles[g.startsWith('deltoid') ? 'deltoid' : g === 'teres_minor' ? 'teres_minor' : g]; return q && Number.isFinite(q.fat) ? q.fat / 100 : 0; };
  const cap = (key, sel, sign) => { // torque capacity in N m, averaged over the arc
    let nat = 0, rev = 0; const nA = ABD.length;
    for (const l of at.lines) { if (!sel(l.g)) continue; const f = l.fmax * (1 - fat(l.g)) * Math.cos(l.penn * RAD); l.res.forEach(({ a, b }) => { nat += f * ACTIVE(1 + (a.L - l.L30) / l.lopt) * Math.max(0, sign * a[key]); rev += f * ACTIVE(1 + (b.L - l.L30) / l.lopt) * Math.max(0, sign * b[key]); }); }
    return { native: nat / nA / 1000, rev: rev / nA / 1000 };
  };
  const cuff = (g) => !g.startsWith('deltoid'), del = (g) => g.startsWith('deltoid'), i30 = ABD.indexOf(30);
  for (const g of Object.values(G)) { const a = g.native[i30], b = g.rev[i30]; if (!a) continue; Object.assign(g, { L0: a.L, L1: b.L, dL: b.L - a.L, strain: 0 }); }
  for (const [k, g] of Object.entries(G)) { const ls = at.lines.filter((l) => l.g === k); if (ls.length) g.strain = ls.reduce((s, l) => s + (l.fmax * (l.res[i30].b.L - l.res[i30].a.L)) / l.lopt, 0) / ls.reduce((s, l) => s + l.fmax, 0); }
  return {
    angles: ABD, groups: G, paths, estimated: at.est, scale: at.scale,
    capacity: { abduction: cap('abd', del, 1), externalRotation: cap('er', (g) => g === 'infraspinatus' || g === 'teres_minor' || g === 'deltoid_posterior', 1), internalRotation: cap('er', (g) => g === 'subscapularis', -1), cuffAbduction: cap('abd', cuff, 1) },
    wrap: wrapLost(at, i30),
  };
}
const z0 = () => ({ abd: 0, flex: 0, er: 0, L: 0, comp: 0, sup: 0 });
/** Share of the middle deltoid that still bends around the tuberosity (keeps the joint compressed). */
function wrapLost(at, k) { const w = (s) => { const n = s.P.length - 1, d = unit(sub(s.P[0], s.P[2])), e = unit(sub(s.P[n - 2], s.P[n])); return Math.acos(clamp(dot(d, e), -1, 1)) * DEG; }, m = at.lines.filter((l) => l.g === 'deltoid_middle'); return m.length ? { native: median(m.map((l) => w(l.res[k].a.s))), rev: median(m.map((l) => w(l.res[k].b.s))) } : null; }

// ═══ quality from the scan ═══
const FAT = -100, LEAN = 55; // HU of fat and of healthy muscle without contrast
/** Fat share of a voxel by linear mixing. */
const fatOf = (h) => clamp((LEAN - h) / (LEAN - FAT), 0, 1);
export function goutallier(fatPct) { const t = MUSCLE.fatFractionByGoutallier; let g = 0; for (let k = 0; k < 4; k++) if (fatPct > (t[k] + t[k + 1]) / 2) g = k + 1; return g; }

/**
 * Cuff muscles in the scapular Y-view (a slab through the base of the spine) and the deltoid beside the proximal humerus.
 * Returns { muscles: { name: { fat, areaCm2, fill, grade, n } }, usable, note }.
 */
export function muscleQuality(cx) {
  const { an, seg } = cx, { L, A, U } = an.frame, TS = an.lm.TS, W = dot(sub(an.glenoid.faceCentre, TS), L), g = seg.grid, out = {};
  const px = 1, R = 75, regions = { supraspinatus: [], infraspinatus: [], teres_minor: [], subscapularis: [] }, area = { supraspinatus: 0, infraspinatus: 0, teres_minor: 0, subscapularis: 0 }, full = { ...area };
  let slices = 0; const outline = [];
  for (const back of [26, 29, 32, 35]) { // mm medial to the glenoid face: the Y of body, spine and coracoid
    const o = madd(TS, L, W - back), at = (a, u) => add(o, add(mul(A, a), mul(U, u))), lab = (a, u) => nearest(g, seg.labels, at(a, u)), hu = (a, u) => { let s = 0, n = 0; for (const d of [-1, 0, 1]) for (const e of [-0.7, 0, 0.7]) { const v = sample(g, seg.hu, add(at(a, u + e), mul(L, d)), -2000); if (v > -1500) { s += v; n++; } } return n ? s / n : NaN; };
    // the bone in this plane: junction (body meets spine), tips of the spine, coracoid limb and lower border
    const B = []; for (let u = -110; u <= 60; u += px) for (let a = -70; a <= 60; a += px) if (lab(a, u) === SCAP) B.push([a, u]);
    if (B.length < 60) continue;
    const low = B.reduce((m, p) => (p[1] < m[1] ? p : m)), body = B.filter((p) => p[1] < 0 && p[1] > -45), ba = body.length ? median(body.map((p) => p[0])) : 0;
    const spine = B.reduce((m, p) => (-p[0] + 0.7 * p[1] > -m[0] + 0.7 * m[1] ? p : m)), cora = B.filter((p) => p[1] > -5).reduce((m, p) => (0.75 * p[0] + p[1] > 0.75 * m[0] + m[1] ? p : m), [ba, 0]);
    const bodyA = (u) => { const r = B.filter((p) => Math.abs(p[1] - u) < 2 && p[1] < spine[1] - 8); return r.length ? median(r.map((p) => p[0])) : ba + ((low[0] - ba) * u) / Math.min(-1, low[1]); };
    const aAt = new Map(); for (let u = Math.floor(low[1]); u <= 60; u += px) aAt.set(u, bodyA(u));
    slices++;
    for (let u = Math.floor(low[1]); u <= 60; u += px) for (let a = -R; a <= R; a += px) {
      if (lab(a, u)) continue; const h = hu(a, u); if (!(h > -190 && h < 220)) continue;
      const mid = aAt.get(u); let k = null, inside = true;
      // above the floor of the fossa, between spine and coracoid limb, below the line joining their tips
      const lim = spine[1] + ((cora[1] - spine[1]) * (a - spine[0])) / Math.max(1, cora[0] - spine[0]), floor = B.some((p) => Math.abs(p[0] - a) < 1.5 && p[1] < u);
      if (a > spine[0] && a < cora[0] && floor && u > -4 && u < lim + 1) k = 'supraspinatus';
      else if (a < mid && u < spine[1]) { const s = (u - low[1]) / (spine[1] - low[1]), out2 = low[0] - 14 + (spine[0] - low[0] + 14) * s; inside = a > out2 - 2; if (inside) k = s < 0.28 ? 'teres_minor' : 'infraspinatus'; }
      else if (a > mid && u < cora[1] - 12 && a - mid < 26 && u > low[1] + 4) { let clear = true; for (let q = mid + 2; q < a; q += 2) { const l = lab(q, u); if (l === OTHER || l === CLAV || l === HUM) { clear = false; break; } } if (clear) k = 'subscapularis'; }
      if (!k) continue; full[k] += px * px; regions[k].push(h); if (h > -30) area[k] += px * px;
      if (back === 29) outline.push({ k, a, u, fat: fatOf(h) });
    }
  }
  for (const k of Object.keys(regions)) {
    const v = regions[k]; if (v.length < 80 || !slices) { out[k] = { fat: NaN, areaCm2: NaN, fill: NaN, grade: null, n: v.length }; continue; }
    // the thin fat plane that surrounds every muscle is not infiltration: judge the muscle voxels and the fat inside them
    const m = v.filter((h) => h > -30), fat = (100 * m.reduce((s, h) => s + fatOf(h), 0)) / Math.max(1, m.length), infil = (100 * v.reduce((s, h) => s + fatOf(h), 0)) / v.length;
    out[k] = { fat: m.length > 40 ? Math.max(fat, 0.55 * infil) : infil, fatAll: infil, areaCm2: area[k] / slices / 100, fill: area[k] / Math.max(1, full[k]), grade: null, n: v.length, hu: median(m.length ? m : v) };
    out[k].grade = goutallier(out[k].fat);
  }
  out.deltoid = deltoid(cx);
  const okN = Object.values(out).filter((m) => Number.isFinite(m.fat)).length;
  return { muscles: out, usable: okN >= 3, outline, slices, note: 'Estimated from HU in automatically drawn regions. Contrast, noise, metal and scan edges change the result.' };
}

/** Deltoid thickness and fat share lateral to the proximal humerus. */
function deltoid(cx) {
  const { an, seg } = cx, g = seg.grid, a = an.humerus.axis, c0 = an.humerus.head.c, lat = unit(perpTo(mul(an.humerus.headDir, -1), a)), f = cross(a, lat), th = [], v = [], arr = [];
  for (let d = 5; d <= 75; d += 5) for (let q = -70; q <= 70; q += 10) {
    const dir = add(mul(lat, Math.cos(q * RAD)), mul(f, Math.sin(q * RAD))), c = madd(an.humerus.axisPoint, a, dot(sub(c0, an.humerus.axisPoint), a) - d); let r = 0, on = 0, last = 0, seen = false; const ray = [];
    for (; r < 45; r += 1) if (nearest(g, seg.labels, madd(c, dir, r)) === HUM) { last = r; seen = true; }
    if (!seen) continue; let gap = 0;
    for (r = last + 1.5; r < last + 45; r += 1) { const h = sample(g, seg.hu, madd(c, dir, r), -2000); if (h < -1500) { ray.length = 0; break; } if (h < -45 || h < -250) { gap++; if (gap > 4) break; } else gap = 0; ray.push(h); on++; }
    if (!ray.length || on < 5) continue; const m = ray.slice(0, ray.length - gap); if (m.length > 4) { th.push(m.length); v.push(...m); arr.push(m.length * (last + m.length / 2) * 10 * RAD * 5); }
  }
  if (v.length < 200) return { fat: NaN, areaCm2: NaN, fill: NaN, grade: null, n: v.length };
  const m = v.filter((h) => h > -30 && h < 200), fat = (100 * m.reduce((s, h) => s + fatOf(h), 0)) / Math.max(1, m.length);
  return { fat, areaCm2: NaN, thickness: median(th), volumeMl: arr.reduce((s, x) => s + x, 0) / 1000, grade: goutallier(fat), n: v.length, hu: median(m), fill: 1 };
}
