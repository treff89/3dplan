// Muscle tension and bone load. The deltoid is divided into many lines along its real origin (scapular spine, acromion, clavicle), the cuff into 24.
// For an arm held against gravity the model shares the work between them, and adds the tension of stretched muscle. The pull on the acromion and
// spine then bends that bone, which is treated as a beam whose cross-sections and stiffness are measured on the patient's CT.
// Absolute numbers are estimates; the comparison with the patient's own shoulder and between plans is what they are for.
import { add, sub, mul, dot, cross, unit, len, dist, madd, perpTo, mvec, transpose, RAD, DEG } from './vec.js';
import { SCAP } from './segment.js';
import { nearest, sample } from './grid.js';
import { route, attachments, boneOnlyField, jointState, pull, clavicleEdge } from './muscle.js';
import { humeralBasis, thoraxFrame, armRotation, ROM_DEFAULTS } from './rom.js';
import { LINES } from './muscle-model.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ═══ muscle: what a fibre can do at a length ═══
/** Constants of the muscle and arm model, with where they come from (see research/muscle-model.md). */
export const BODY = {
  armMass: 0.05, armCom: 0.32, height: 1.7, weight: 72, // share of body weight; metres from the joint to the centre of mass of the outstretched arm at 1.70 m
  best: 45, // elevation at which the fibres of the own shoulder have their best length; at rest they are then a little longer than that, about 1.1
  pcsa: { deltoid_anterior: 4.5, deltoid_middle: 15.1, deltoid_posterior: 5, supraspinatus: 7.5, infraspinatus: 12.6, subscapularis: 19.1, teres_minor: 3.5 }, // cm2, middle-aged cadavers (Vila-Dieguez 2027)
  fibre: { deltoid_anterior: 121, deltoid_middle: 102, deltoid_posterior: 114, supraspinatus: 56, infraspinatus: 76, subscapularis: 64, teres_minor: 72 }, // mm, same source
  cuffLift: 0.6, // after a reverse the remaining cuff steers and compresses more than it lifts; with a full share it took over part of the extra work of a lateral glenoid, unlike in the published experiments
  sigma: 40, // N per cm2, between the values used in models of young men (51) and those of older muscle
  width: 0.45, // of the active force-length curve
  passiveK: 4, passiveE: 0.6, // exponential passive curve: reaches the maximal isometric force at 60% stretch
};
export const activeForce = (l) => Math.exp(-(((l - 1) / BODY.width) ** 2));
export const passiveForce = (l) => (l <= 1 ? 0 : (Math.exp((BODY.passiveK * (l - 1)) / BODY.passiveE) - 1) / (Math.exp(BODY.passiveK) - 1));

// ═══ fine deltoid ═══
/** Deltoid lines along the origin, from the medial spine round the acromion to the clavicle. at: 0 medial spine .. 1 clavicle, group, o origin, i insertion (humerus as scanned). */
export function fineDeltoid(cx, nativeRetro = 26, n = [10, 14, 8]) {
  const an = cx.an, lm = an.lm, at = attachments(cx, nativeRetro), S = an.surfaces.scapula, SP = S.positions, near = S.near, fr = an.frame, g0 = an.glenoid.faceCentre;
  const snap = (p, m = 12) => { const h = near && near.find(p[0], p[1], p[2], m); return h ? [SP[h.i], SP[h.i + 1], SP[h.i + 2]] : p; };
  // outer border of the acromion: the farthest surface point in each direction round its middle, from the posterior angle to the tip
  const c = an.acromion.centre, up = unit(cross(sub(lm.AL, lm.AA), sub(lm.AT, lm.AA))), nU = dot(up, fr.U) < 0 ? mul(up, -1) : up, e1 = unit(perpTo(sub(lm.AA, c), nU)), e2 = cross(nU, e1), ang = (p) => Math.atan2(dot(sub(p, c), e2), dot(sub(p, c), e1));
  let end = ang(lm.AT); const midA = ang(lm.AL); if (Math.abs(midA) > 0.05 && Math.sign(end) !== Math.sign(midA)) end += Math.sign(midA) * 2 * Math.PI;
  const P = []; for (let i = 0; i < SP.length; i += 3) { const p = [SP[i], SP[i + 1], SP[i + 2]]; if (dist(p, c) < 42 && Math.abs(dot(sub(p, c), nU)) < 14) P.push(p); }
  const border = (a) => { const d = add(mul(e1, Math.cos(a)), mul(e2, Math.sin(a))); let b = null, m = -1; for (const p of P) { const r = sub(p, c), x = dot(r, d), y = len(sub(r, mul(d, x))); if (x > m && y < 7) { m = x; b = p; } } return b || madd(c, d, 14); };
  // the border as a line with even spacing, smoothed over its neighbours
  const raw = Array.from({ length: 41 }, (_, j) => border((end * j) / 40)), rim = raw.map((_, j) => { const w = raw.slice(Math.max(0, j - 2), j + 3); return mul(w.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / w.length); }), run = [0]; for (let j = 1; j < rim.length; j++) run.push(run[j - 1] + dist(rim[j], rim[j - 1]));
  const rimAt = (t) => { const x = t * run[run.length - 1]; let j = 1; while (j < run.length - 1 && run[j] < x) j++; const u = (x - run[j - 1]) / Math.max(1e-6, run[j] - run[j - 1]); return snap(add(mul(rim[j - 1], 1 - u), mul(rim[j], u)), 8); };
  const spineAt = (d) => { const u = unit(sub(lm.AA, lm.TS)); return snap(add(madd(lm.AA, u, -d), add(mul(fr.A, -7), mul(fr.U, -3))), 18); } /* the lower lip of the crest, at the back */, clav = clavicleEdge(cx);
  const L0 = dist(lm.AA, lm.TS), far = Math.min(0.8 * L0, 85), out = [], src = LINES.filter((l) => l.model === 'dsem' && l.muscle === 'deltoid'), k = at.scale;
  // position of each line of the source model along the same curve: mm from the posterior angle (spine -, acromion +) or along the clavicle
  const place = src.map((l) => { const o = l.points[0]; return { l, m: at.lines.find((q) => q.id === l.id), g: `deltoid_${l.part}`, x: o.body === 'clavicle' ? (157.5 - o.p[2]) * k : l.part === 'posterior' ? -o.p[2] * k : Math.hypot(o.p[0], o.p[2]) * k }; });
  const blend = (g, x, w) => { const q = place.filter((p) => p.g === g).map((p) => ({ ...p, k: Math.exp(-(((p.x - x) / w) ** 2)) + 1e-4 })), sum = q.reduce((s, p) => s + p.k, 0), av = (f) => q.reduce((s, p) => s + p.k * f(p), 0) / sum; return { f: q.reduce((s, p) => s + p.k * p.l.fmax, 0), lopt: av((p) => p.m.lopt), penn: av((p) => p.m.penn), i: [0, 1, 2].map((j) => av((p) => p.m.i[j])) }; };
  const group = (g, N, o, x, w) => { const L = []; for (let j = 0; j < N; j++) { const t = (j + 0.5) / N, b = blend(g, x(t), w); L.push({ g, o: o(t), i: b.i, f: b.f, lopt: b.lopt, penn: b.penn }); } const tot = BODY.pcsa[g] * BODY.sigma, sum = L.reduce((s, q) => s + q.f, 0); for (const q of L) q.fmax = (q.f * tot) / sum; return L; };
  out.push(...group('deltoid_posterior', n[0], (t) => spineAt(far * (1 - t) + 4 * t), (t) => far * (1 - t) + 4 * t, 18));
  out.push(...group('deltoid_middle', n[1], rimAt, (t) => 2 + 48 * k * t, 9));
  out.push(...group('deltoid_anterior', n[2], (t) => clav(6 + (Math.min(62, 55 * k) - 6) * t), (t) => 28 + 26 * t, 12));
  const HP = an.surfaces.humerus.positions, hn = an.surfaces.humerus.near; for (const q of out) { const h = hn && hn.find(q.i[0], q.i[1], q.i[2], 14); if (h) q.i = [HP[h.i], HP[h.i + 1], HP[h.i + 2]]; }
  const mean = (g) => { const q = at.lines.filter((l) => l.g === g), w = q.reduce((s, l) => s + l.fmax, 0); return q.reduce((s, l) => s + l.fmax * l.lopt, 0) / w; }, fib = (l) => ({ ...l, lopt: (l.lopt * BODY.fibre[l.g] * k) / mean(l.g) }), cuff = at.lines.filter((l) => !l.g.startsWith('deltoid')).map((l) => ({ ...fib(l), fmax: (l.fmax * BODY.pcsa[l.g] * BODY.sigma) / at.lines.reduce((s, q) => s + (q.g === l.g ? q.fmax : 0), 0) }));
  out.forEach((q, j) => { q.lopt = fib(q).lopt; q.at = j / (out.length - 1); q.id = `d${j}`; q.way = route(cx, q.g); }); void g0;
  return { lines: out, cuff, est: at.est, scale: k };
}

// ═══ acromion and scapular spine as a beam ═══
/** Stiffness of bone (MPa) from CT density. The acromion is mostly a shell about as thin as a voxel: a voxel half filled with cortex has half of its density and carries half of
 *  the load, so stiffness is taken in proportion to density up to that of full cortex. */
export const modulus = (hu) => 100 + (17000 * clamp(hu, 0, 1500)) / 1500;
/** Cross-sections every 2.5 mm from the base of the spine to the tip of the acromion. */
export function spineBeam(cx) {
  if (cx.beam) return cx.beam; const { seg, an } = cx, lm = an.lm, fr = an.frame, g0 = an.glenoid.faceCentre, lat = (p) => dot(sub(p, g0), fr.L), post = (p) => -dot(sub(p, g0), fr.A), g = seg.grid;
  const onLine = (x) => { const a = lat(lm.TS), b = lat(lm.AA), t = (x - a) / Math.max(1, b - a); return add(mul(lm.TS, 1 - t), mul(lm.AA, t)); };
  const inBone = (p) => nearest(g, seg.labels, p) === SCAP, acr = an.acromion.centre;
  /** The bone cut by the plane at p, joined to the point of bone nearest to p. */
  const section = (p, t, R = 27, h = 0.9) => {
    const e1 = unit(perpTo(fr.U, t)), e2 = cross(t, e1), N = Math.ceil(R / h), W = 2 * N + 1, on = new Uint8Array(W * W), P = (i, j) => add(p, add(mul(e1, (i - N) * h), mul(e2, (j - N) * h))); let best = 1e9, s0 = -1;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const q = P(i, j); if ((i - N) ** 2 + (j - N) ** 2 > N * N || !inBone(q)) continue; if (post(q) < 7 && lat(q) < 6) continue; if (lat(q) < -14 && (i - N) ** 2 + (j - N) ** 2 > (15 / h) ** 2) continue; // medially the spine only, not the blade it stands on
      if (dist(q, lm.CP) < 24) continue; on[i + W * j] = 1; const d = (i - N) ** 2 + (j - N) ** 2; if (d < best) { best = d; s0 = i + W * j; } }
    if (s0 < 0 || Math.sqrt(best) * h > 12) return null; const st = [s0], keep = []; on[s0] = 2; while (st.length) { const v = st.pop(), i = v % W, j = (v / W) | 0; keep.push(v); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < W && y < W && on[x + W * y] === 1) { on[x + W * y] = 2; st.push(x + W * y); } } }
    const da = h * h, pts = keep.map((v) => { const i = v % W, j = (v / W) | 0, q = P(i, j), hu = sample(g, seg.hu, q, 0); return [(i - N) * h, (j - N) * h, modulus(hu), hu]; }); let EA = 0, sx = 0, sy = 0; for (const [x, y, E] of pts) { EA += E * da; sx += E * da * x; sy += E * da * y; }
    const cx0 = sx / EA, cy0 = sy / EA; let xx = 0, yy = 0, xy = 0; for (const q of pts) { q[0] -= cx0; q[1] -= cy0; xx += q[2] * da * q[0] ** 2; yy += q[2] * da * q[1] ** 2; xy += q[2] * da * q[0] * q[1]; }
    return { c: add(p, add(mul(e1, cx0), mul(e2, cy0))), t, e1, e2, EA, xx, yy, xy, area: pts.length * da, pts: pts.filter((q) => q[3] > 180), hu: pts.reduce((s, q) => s + q[3], 0) / pts.length };
  };
  // guide: middle of the spine, base of the acromion, middle of the acromion, tip; then moved to the middle of the bone
  const tip = add(lm.AT, mul(unit(sub(acr, lm.AT)), 5)), root = Math.max(-34, lat(lm.TS) * 0.4), guide = [onLine(root), onLine((root + lat(lm.AA) - 10) / 2), onLine(lat(lm.AA) - 10), add(mul(lm.AA, 0.45), mul(acr, 0.55)), acr, tip];
  for (let r = 0; r < 2; r++) for (let k = 0; k < guide.length - 1; k++) { const t = unit(sub(guide[Math.min(k + 1, guide.length - 1)], guide[Math.max(0, k - 1)])), s = section(guide[k], t); if (s && dist(s.c, guide[k]) < 14) guide[k] = s.c; }
  const cat = (a, b, c, d, u) => [0, 1, 2].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * u + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * u * u + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * u ** 3)), line = [];
  for (let k = 0; k < guide.length - 1; k++) { const a = guide[Math.max(0, k - 1)], b = guide[k], c = guide[k + 1], d = guide[Math.min(guide.length - 1, k + 2)]; for (let u = 0; u < 1; u += 0.05) line.push(cat(a, b, c, d, u)); } line.push(guide[guide.length - 1]);
  const at = [0]; for (let k = 1; k < line.length; k++) at.push(at[k - 1] + dist(line[k], line[k - 1])); const S = [];
  for (let s = 0; s <= at[at.length - 1]; s += 2.5) { let k = 1; while (k < at.length - 1 && at[k] < s) k++; const u = (s - at[k - 1]) / Math.max(1e-6, at[k] - at[k - 1]), p = add(mul(line[k - 1], 1 - u), mul(line[k], u)), t = unit(sub(line[Math.min(line.length - 1, k + 2)], line[Math.max(0, k - 3)])), q = section(p, t); if (q && q.area > 25) S.push({ s, p, ...q }); }
  return (cx.beam = { S, line, length: at[at.length - 1], at });
}
/** Distance along the beam at which a point lies. */
function along(B, p) { let b = 0, m = 1e9; for (let k = 0; k < B.line.length; k++) { const d = dist(B.line[k], p); if (d < m) { m = d; b = k; } } return B.at[b]; }
/** Strain (microstrain) at every section from pulls { o, F, s } on the bone. Returns the largest value per section. */
export function beamStrain(B, loads) {
  return B.S.map((q) => {
    let F = [0, 0, 0], M = [0, 0, 0]; for (const l of loads) if (l.s > q.s) { F = add(F, l.F); M = add(M, cross(sub(l.o, q.c), l.F)); }
    const N = dot(F, q.t), Mx = dot(M, q.e1), My = dot(M, q.e2), T = dot(M, q.t), det = q.xx * q.yy - q.xy * q.xy, a = (-My * q.yy - Mx * q.xy) / det, b = (Mx * q.xx + My * q.xy) / det, w = (2.6 * T) / (q.xx + q.yy); let top = 0;
    const v = q.pts.map(([x, y]) => { const e = N / q.EA + a * x + b * y, g = w * Math.hypot(x, y) / 2; return Math.max(Math.abs(e / 2 + Math.hypot(e / 2, g)), Math.abs(e / 2 - Math.hypot(e / 2, g))); }).sort((x, y) => y - x); top = v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.02))] : 0;
    return top * 1e6;
  });
}

// ═══ holding the arm ═══
/** Scapula and humerus with the arm raised `el` degrees against the trunk: rest posture, then the scapula follows. */
export function armPose(cx, plan, o, el, plane = 30, er = 0) {
  const rest = Math.max(0, o.hara || 0), up = o.up + Math.max(0, el - rest) / (1 + o.shr), T = thoraxFrame(cx.an, { ...o, up }), A = armRotation(el, plane, er), N = transpose(humeralBasis(cx.an, plan.nativeRetro ?? 26));
  const mm = (X, Y) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[3 * i + j] = X[3 * i] * Y[j] + X[3 * i + 1] * Y[3 + j] + X[3 * i + 2] * Y[6 + j]; return r; };
  return { M: mm(T, mm(A, N)), up: mvec(T, [0, 0, 1]), gh: el - (up - o.up) };
}
/** Share the moment b (N mm) between lines with moment arms r and capacity c: least sum of squared effort, pulls only. */
export function share(lines, b) {
  let L = [0, 0, 0]; const f = (l) => l.c * l.c * Math.max(0, dot(L, l.r)), scale = 1e-3;
  for (let it = 0; it < 40; it++) {
    let g = mul(b, -1); const H = [1e-3, 0, 0, 0, 1e-3, 0, 0, 0, 1e-3]; let any = false;
    for (const l of lines) { const x = dot(L, l.r); if (x > 0 || it === 0) { any = true; const w = l.c * l.c; if (x > 0) g = add(g, mul(l.r, w * x)); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) H[3 * i + j] += w * l.r[i] * l.r[j]; } }
    if (!any) break; const d = solve3(H, mul(g, -1)); let s = 1; const e0 = energy(lines, L, b); while (s > 1e-4 && energy(lines, add(L, mul(d, s)), b) > e0 + 1e-9) s /= 2; L = add(L, mul(d, s)); if (len(g) < scale * (1 + len(b))) break;
  }
  const F = lines.map(f); let m = [0, 0, 0]; lines.forEach((l, i) => { m = add(m, mul(l.r, F[i])); }); return { F, miss: len(sub(m, b)) };
}
const energy = (lines, L, b) => { let e = -dot(L, b); for (const l of lines) { const x = dot(L, l.r); if (x > 0) e += 0.5 * l.c * l.c * x * x; } return e; };
function solve3(A, b) { const d = A[0] * (A[4] * A[8] - A[5] * A[7]) - A[1] * (A[3] * A[8] - A[5] * A[6]) + A[2] * (A[3] * A[7] - A[4] * A[6]) || 1e-12, c = (i, j, k) => (b[i] * 0 + 0) || 0; void c; const D = (x, y, z) => x[0] * (y[1] * z[2] - y[2] * z[1]) - y[0] * (x[1] * z[2] - x[2] * z[1]) + z[0] * (x[1] * y[2] - x[2] * y[1]), C = (j) => [A[j], A[3 + j], A[6 + j]]; return [D(b, C(1), C(2)) / d, D(C(0), b, C(2)) / d, D(C(0), C(1), b) / d]; }

export const HOLD = [30, 60, 90];
/** Where the pull leaves the humerus: point and direction towards the scapula. */
function leave(s) { const n = s.P.length - 1; let k = n; while (k > 1 && s.hum[k - 1]) k--; for (let j = 1; j < k; j++) if (s.hum[j] && !s.sca[j]) { k = j; break; } return { p: s.P[k], dir: unit(sub(s.P[Math.max(0, k - 2)], s.P[k])) }; }
/** Where it leaves the origin: direction of the pull on the scapula. */
const pullAt = (s) => unit(sub(s.P[Math.min(2, s.P.length - 1)], s.P[0]));

/**
 * One shoulder (ev = null: the patient's own) in all test positions.
 * cuffOf: share of strength left in each cuff muscle (0..1). ref: fibre lengths of the own shoulder, to express stretch.
 */
export function loadCase(cx, plan, ev, { o, lines, cuffOf, ref = null, sf = null, holds = HOLD, plane = 30, steps = { n: 16, iters: 20 }, vox = 2 }) {
  const J = jointState(cx, ev, sf || (cx.msf ||= boneOnlyField(cx)), vox), B = spineBeam(cx), d = cx.demo || {}, m = (d.weightKg || BODY.weight) * BODY.armMass, h = (d.heightCm ? d.heightCm / 100 : BODY.height), com = (BODY.armCom * 1000 * h) / BODY.height, W = m * 9.81;
  const all = [...lines.lines, ...lines.cuff], run = (pose, from = null) => all.map((l, i) => { const s = pull(J, pose.M, l.o, l.i, { ...steps, way: l.way, start: from && from[i].s.P }); return { L: s.L, s, ...leave(s) }; });
  const rest = armPose(cx, plan, o, Math.max(5, o.hara || 0), plane), R = run(rest), mid = armPose(cx, plan, o, BODY.best, plane), Lref = ref || run(mid, R).map((q) => q.L); // the own shoulder with the arm slightly raised: fibres near their best length and just without passive tension
  const norm = (i, L) => 1 + (L - Lref[i]) / (all[i].lopt * Math.cos((all[i].penn || 0) * RAD));
  const strength = (l) => l.fmax * (l.g.startsWith('deltoid') ? 1 : cuffOf[l.g] ?? 1) * (cuffOf[l.g.startsWith('deltoid') ? 'deltoid' : ''] ?? 1);
  let before = R; const at = (pose, active) => {
    const Q = (before = run(pose, before)), lens = Q.map((q, i) => norm(i, q.L)), pas = Q.map((q, i) => strength(all[i]) * passiveForce(lens[i])), arm = mvec(pose.M, mul(cx.an.humerus.axis, -1)), w = mul(pose.up, -W); let b = mul(cross(mul(arm, com), w), -1);
    const r = Q.map((q) => cross(sub(q.p, J.C), q.dir)); Q.forEach((q, i) => { b = sub(b, mul(r[i], pas[i])); });
    const res = active ? share(Q.map((q, i) => ({ r: r[i], c: strength(all[i]) * activeForce(lens[i]) * (all[i].g.startsWith('deltoid') || !ev ? 1 : BODY.cuffLift) })), b) : { F: Q.map(() => 0), miss: 0 }, F = res.F.map((f, i) => f + pas[i]); let sum = w; Q.forEach((q, i) => { sum = add(sum, mul(q.dir, F[i])); });
    const loads = lines.lines.map((l, i) => ({ o: l.o, s: l.g === 'deltoid_anterior' ? -1 : along(B, l.o), F: mul(pullAt(Q[i].s), F[i]) })), strain = beamStrain(B, loads), D = lines.lines.length;
    return { M: pose.M, F, act: res.F.map((f, i) => f / Math.max(1, strength(all[i]) * activeForce(lens[i]))), lens, L: Q.map((q) => q.L), r, strain, peak: Math.max(0, ...strain), joint: mul(sum, 1), deltoid: F.slice(0, D).reduce((s, x) => s + x, 0), miss: res.miss, gh: pose.gh, paths: Q.map((q) => q.s.P), dirs: Q.map((q) => q.dir), pas };
  };
  return { C: J.C, ref: Lref, rest: { ...at(rest, false), Lrest: R.map((q) => q.L) }, hold: holds.map((el) => ({ el, ...at(armPose(cx, plan, o, el, plane), true) })) };
}
/** Settings shared by the own and the planned shoulder. */
export function loadSetup(cx, plan) {
  const o = { ...ROM_DEFAULTS, ...(plan.rom || {}), shr: (plan.rom && plan.rom.shr) || 1.9 }, key = `${plan.nativeRetro ?? 26}`; cx.fine = cx.fine || {}; const lines = (cx.fine[key] ||= fineDeltoid(cx, plan.nativeRetro ?? 26));
  return { o, lines };
}
export { DEG };
