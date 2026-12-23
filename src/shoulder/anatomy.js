// Anatomy of the segmented shoulder: scapular frame, glenoid face and its pre-disease estimate, humeral head, shaft and
// tuberosities. Right-shoulder space (see grid.js): lateral -x, anterior -y, superior +z.
import { add, sub, mul, dot, cross, unit, len, dist, madd, perpTo, rotAxis, mmul, mvec, colsOf, fitPlane, fitCircle2, solve3, RAD, DEG } from './vec.js';
import { SCAP, HUM, CLAV } from './segment.js';
import { boneField, meshField, normals } from './mesh.js';
import { model, fitSSM, vertexOf, startsAt, rigid, Near } from './ssm.js';
import { sample, nearest, LAT, ANT, SUP } from './grid.js';
import { shapeFrame, headFromShape } from './version.js';

const rot = (ax, d) => rotAxis(ax, d * RAD), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const at3 = (P, i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
const mean = (ps) => { const s = [0, 0, 0]; for (const p of ps) for (let a = 0; a < 3; a++) s[a] += p[a]; return s.map((v) => v / ps.length); };
export const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
export const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))] : NaN; };

/** Least-squares sphere with trimming. pts: [[x,y,z]]. */
export function fitSphere(pts, trim = 0.9, iters = 6) {
  let P = pts, c = mean(pts), r = 24;
  for (let it = 0; it < iters; it++) {
    const m = mean(P), A = [0, 0, 0, 0, 0, 0, 0, 0, 0], b = [0, 0, 0];
    let q = 0; for (const p of P) q += dot(sub(p, m), sub(p, m)); q /= P.length;
    for (const p of P) { const d = sub(p, m), s = dot(d, d) - q; for (let i = 0; i < 3; i++) { b[i] += s * d[i] / 2; for (let j = 0; j < 3; j++) A[3 * i + j] += d[i] * d[j]; } }
    const x = solve3(A, b); if (!x || x.some((v) => !Number.isFinite(v))) return null;
    c = add(m, x); r = Math.sqrt(q + dot(x, x));
    const e = pts.map((p) => Math.abs(dist(p, c) - r)), lim = quantile(e, trim); P = pts.filter((_, i) => e[i] <= lim);
  }
  const res = P.map((p) => dist(p, c) - r);
  return { c, r, rms: Math.sqrt(res.reduce((s, v) => s + v * v, 0) / res.length), n: P.length };
}

/** Bone surfaces used for the fits (coarser) and for display. */
export function surfaces(seg) {
  const out = {};
  for (const [k, l] of [['scapula', SCAP], ['humerus', HUM], ['clavicle', CLAV]]) {
    const f = boneField(seg, l); if (!f) { out[k] = null; continue; }
    const m = meshField(f, [], { stride: seg.grid.voxel < 1 ? 2 : 1, smooth: 4 }); if (!m) { out[k] = null; continue; }
    out[k] = { field: f, positions: m.positions, indices: m.indices, normals: normals(m.positions, m.indices) };
  }
  return out;
}

const pts = (S) => Array.from({ length: S.positions.length / 3 }, (_, i) => at3(S.positions, i));

/** Shaft direction (proximal) and head end from the whole bone. */
function shaftGuess(H, scapC) {
  const P = pts(H), c = mean(P); let C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const p of P) { const d = sub(p, c); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[3 * i + j] += d[i] * d[j]; }
  let v = [0.1, 0.1, 1]; for (let i = 0; i < 60; i++) v = unit([C[0] * v[0] + C[1] * v[1] + C[2] * v[2], C[3] * v[0] + C[4] * v[1] + C[5] * v[2], C[6] * v[0] + C[7] * v[1] + C[8] * v[2]]);
  const h = P.map((p) => dot(sub(p, c), v)), hi = Math.max(...h.slice(0, 1), ...[h.reduce((a, b) => Math.max(a, b), -1e9)]), lo = h.reduce((a, b) => Math.min(a, b), 1e9);
  const e1 = mean(P.filter((_, i) => h[i] > hi - 15)), e2 = mean(P.filter((_, i) => h[i] < lo + 15));
  return dist(e1, scapC) < dist(e2, scapC) ? v : mul(v, -1);
}

export function analyzeAnatomy(seg, S = surfaces(seg)) {
  if (!S.scapula || !S.humerus) throw new Error('The scapula or the humerus could not be separated.');
  const { grid } = seg, box = { min: grid.origin, max: grid.origin.map((v, a) => v + (grid.dims[a] - 1) * grid.voxel) };
  // scan limits: outside the CT the grid holds -1024; the fit must not treat the cut end as surface
  const Pm = model('scapula');
  const scPts = pts(S.scapula), scC = mean(scPts), hNear = new Near(S.humerus.positions);
  const d = scPts.map((p) => { const h = hNear.find(p[0], p[1], p[2], 45); return h ? h.d : 99; }), lim = Math.max(quantile(d, 0.03), 2);
  const joint = mean(scPts.filter((_, i) => d[i] <= lim));

  // ── scapula model ──
  const mGC = mean(Pm.sets.G.map((i) => at3(Pm.mean, i))), Rs = [];
  for (const y of [-35, 0, 35]) for (const r of [-32, 0, 32]) Rs.push(mmul(rot(Z, y), rot(Y, r)));
  const fit = fitSSM(Pm, S.scapula, startsAt(mGC, joint, Rs), { box });
  const G = new Set(Pm.sets.G), skip = new Set(G); // the joint surface and two rings around it do not steer the pre-disease fit
  for (let k = 0; k < 2; k++) { const add2 = []; for (let t = 0; t < Pm.faces.length; t += 3) { const f = [Pm.faces[t], Pm.faces[t + 1], Pm.faces[t + 2]]; if (f.some((i) => skip.has(i))) add2.push(...f); } add2.forEach((i) => skip.add(i)); }
  const pre = fitSSM(Pm, S.scapula, null, { box, skip, start: fit });
  const L0 = (k) => vertexOf(fit, Pm.lm[k]), snap = (p, max = 5) => { const h = S.scapula.near.find(p[0], p[1], p[2], max); return h ? at3(S.scapula.positions, h.i / 3) : p; };
  const inScan = (p) => p.every((v, a) => v > box.min[a] + 2 && v < box.max[a] - 2);
  const lm = {}; const est = {};
  for (const k of ['TS', 'AI', 'AA', 'AL', 'AT', 'CP']) { const p = L0(k); est[k] = !inScan(p); lm[k] = est[k] ? p : snap(p); }

  // ── glenoid face on the patient's own surface ──
  const face0 = Pm.sets.G.map((i) => vertexOf(fit, i)), pl0 = fitPlane(face0); let n0 = pl0.n; const gc0 = mean(face0);
  if (dot(n0, sub(gc0, scC)) < 0) n0 = mul(n0, -1);
  const mv = new Near(fit.verts), cand = [];
  for (let i = 0; i < scPts.length; i++) {
    const p = scPts[i]; if (dist(p, gc0) > 32) continue;
    const nn = at3(S.scapula.normals, i); if (dot(nn, n0) < 0.45) continue;
    const h = mv.find(p[0], p[1], p[2], 9); if (h && G.has(h.i / 3)) cand.push(p);
  }
  const use = cand.length > 60 ? cand : face0;
  const trimPlane = (P) => { let Q = P, f = null; for (let k = 0; k < 4; k++) { f = fitPlane(Q); const e = P.map((p) => Math.abs(dot(sub(p, f.c), f.n))), l = quantile(e, 0.92); Q = P.filter((_, i) => e[i] <= Math.max(l, 0.4)); } if (dot(f.n, n0) < 0) f.n = mul(f.n, -1); return f; };
  const face = trimPlane(use);
  // scapular frame: L medial-to-lateral (trigonum to glenoid centre), A normal to the scapular plane, U in the plane
  const gcAll = face.c, L = unit(sub(gcAll, lm.TS)); let A = unit(cross(sub(lm.AI, lm.TS), L)); if (dot(A, ANT) < 0) A = mul(A, -1);
  let U = unit(cross(A, L)); if (dot(U, sub(lm.TS, lm.AI)) < 0) U = mul(U, -1);
  const frame = { L, A, U };
  // most lateral point of the acromion in the scapular plane (what an AP film shows), used for CSA, LSA and DSA
  { const ac = mean([lm.AL, lm.AT, lm.AA]), P = scPts.filter((p) => dist(p, ac) < 32 && dist(p, lm.CP) > 22 && dot(sub(p, gcAll), U) > 12); if (P.length > 50) { const q = P.map((p) => dot(p, L)), hi = quantile(q, 0.995); lm.ACL = mean(P.filter((_, i) => q[i] >= hi)); } else lm.ACL = lm.AL; }
  const fossaPts = Pm.sets.FL.map((i) => vertexOf(fit, i)), fs = (() => { let sx = 0, sy = 0, xx = 0, xy = 0; for (const p of fossaPts) { const x = dot(sub(p, lm.TS), L), y = dot(sub(p, lm.TS), U); sx += x; sy += y; xx += x * x; xy += x * y; } const n = fossaPts.length; return (n * xy - sx * sy) / (n * xx - sx * sx); })();
  const fossaDeg = Math.atan(fs) * DEG, fossa = unit(add(L, mul(U, fs))); // supraspinatus fossa line, towards lateral
  const angles = (n) => ({ version: Math.atan2(dot(n, A), dot(n, L)) * DEG, incl: Math.atan2(dot(n, U), dot(n, L)) * DEG - fossaDeg });
  // in-plane outline -> height, width, best-fit circle of the lower part
  const up = unit(perpTo(U, face.n)), an = unit(perpTo(A, face.n));
  const uv = use.map((p) => { const q = sub(p, face.c); return [dot(q, an), dot(q, up)]; });
  const M = 48, rim = Array.from({ length: M }, () => null);
  for (const q of uv) { const k = Math.floor(((Math.atan2(q[1], q[0]) / (2 * Math.PI) + 1) % 1) * M), r = Math.hypot(...q); if (!rim[k] || r > rim[k].r) rim[k] = { r, q }; }
  const R2 = rim.filter(Boolean).map((x) => x.q), v0 = quantile(R2.map((q) => q[1]), 0.02), v1 = quantile(R2.map((q) => q[1]), 0.98), u0 = quantile(R2.map((q) => q[0]), 0.02), u1 = quantile(R2.map((q) => q[0]), 0.98);
  const low = R2.filter((q) => q[1] < v0 + 0.55 * (v1 - v0)), ci = low.length > 8 ? fitCircle2(low) : null;
  let circ = ci && Number.isFinite(ci.r) && ci.r > 9 && ci.r < 20 ? { c: [ci.c ? ci.c[0] : ci.x, ci.c ? ci.c[1] : ci.y], r: ci.r } : { c: [(u0 + u1) / 2, v0 + (u1 - u0) / 2], r: (u1 - u0) / 2 };
  const toW = (q) => add(face.c, add(mul(an, q[0]), mul(up, q[1])));
  // drop the circle centre onto the actual surface along the face normal
  const onFace = (p) => { let b = null; for (let i = 0; i < use.length; i++) { const e = sub(use[i], p), h = dot(e, face.n), r = len(sub(e, mul(face.n, h))); if (r < 3 && (!b || r < b.r)) b = { r, h }; } return b ? madd(p, face.n, b.h) : p; };
  const inferior = trimPlane(use.filter((p) => dot(sub(p, face.c), up) < v0 + 0.62 * (v1 - v0)));
  const preFace = trimPlane(Pm.sets.G.map((i) => vertexOf(pre, i)));
  const wear = use.map((p) => dot(sub(p, preFace.c), preFace.n)), concav = Pm.sets.G.map((i) => dot(sub(vertexOf(pre, i), preFace.c), preFace.n));
  const half = (f) => { const w = use.filter((p) => f(sub(p, face.c))).map((p) => -dot(sub(p, preFace.c), preFace.n)); return w.length ? median(w) : 0; };
  const an0 = angles(face.n), anI = angles(inferior.n), anP = angles(preFace.n);
  // biconcavity: how much better two half-planes (anterior / posterior) describe the face than one
  const antP = use.filter((p) => dot(sub(p, face.c), an) > 1), posP = use.filter((p) => dot(sub(p, face.c), an) < -1);
  const vA = antP.length > 20 ? angles(trimPlane(antP).n).version : an0.version, vP = posP.length > 20 ? angles(trimPlane(posP).n).version : an0.version;
  const glenoid = {
    centre: onFace(toW(circ.c)), faceCentre: face.c, n: face.n, up, ant: an, r: circ.r, height: v1 - v0, width: u1 - u0, circle: circ,
    version: an0.version, inclination: an0.incl, inferiorIncl: anI.incl, inferiorVersion: anI.version, versionAnt: vA, versionPost: vP,
    infEdge: v0, supEdge: v1, pre: { version: anP.version, inclination: anP.incl, n: preFace.n, c: preFace.c },
    wearMm: Math.max(0, median(concav) - median(wear)), wearPost: half((d2) => dot(d2, an) < 0) - half((d2) => dot(d2, an) > 0), wearSup: half((d2) => dot(d2, up) > 0) - half((d2) => dot(d2, up) < 0),
    nPts: use.length, own: use === cand, rim: R2.map(toW), supTub: vertexOf(fit, Pm.lm.SG),
  };

  // ── humerus ──
  const humerus = humerusAnatomy(seg, S.humerus, scC, box), sph = humerus.head, a = humerus.axis, hfit = humerus.fit;
  // ── relations ──
  const rel = sub(sph.c, glenoid.faceCentre), post = -dot(rel, A), subl = 50 + (100 * post) / (2 * sph.r);
  const tipLat = lm.ACL, csaV = sub(tipLat, toW([0, v0])), gl = sub(toW([0, v1]), toW([0, v0]));
  const cor = (v) => [dot(v, L), dot(v, U)], g2 = cor(gl), c2 = cor(csaV), csa = Math.acos((g2[0] * c2[0] + g2[1] * c2[1]) / (Math.hypot(...g2) * Math.hypot(...c2))) * DEG;
  const acr = acromion(seg, S.scapula, lm, frame, sph);
  const shara = Math.acos(Math.max(-1, Math.min(1, dot(unit(perpTo(mul(a, -1), A)), mul(fossa, -1))))) * DEG;
  const posture = { scapIR: Math.atan2(dot(L, ANT), dot(L, LAT)) * DEG, upward: Math.asin(Math.max(-1, Math.min(1, dot(fossa, SUP)))) * DEG, tilt: Math.atan2(dot(U, ANT), dot(U, SUP)) * DEG, shara, ghAbd: shara - 90, haraScan: Math.acos(Math.max(-1, Math.min(1, dot(a, SUP)))) * DEG };
  return { lm, est, frame, fossa, fossaDeg, glenoid, humerus, fit, pre, subluxation: subl, headOffset: { post, sup: dot(rel, U), gap: dot(rel, L) - sph.r }, csa, acromion: acr, posture, quality: { scapulaRms: fit.rms, scapulaSeen: fit.inside, humerusRms: hfit.rms, humerusSeen: hfit.inside }, surfaces: S };
}

/**
 * Direction the articular surface faces: the axis of the spherical cap, found on the bone surface itself. The cap grows from
 * the first guess w0 outwards until the surface leaves the sphere in each direction (the anatomic neck). P, N: points and
 * normals, W: area weights. Returns { n, c, r, rim: mean polar angle of the edge, seen: share of directions with an edge }.
 */
export function articularCap(P, N, W, c0, r0, w0, up) {
  let c = c0, r = r0, w = w0; const n = P.length; let D = null;
  const polar = () => { D = P.map((p, i) => { const d = sub(p, c), l = len(d) || 1e-6; return { l, u: mul(d, 1 / l), al: dot(d, N[i]) / l }; }); };
  for (let it = 0; it < 12; it++) {
    polar(); const tol = it < 4 ? 1.6 : 0.8, g = []; for (let i = 0; i < n; i++) if (Math.abs(D[i].l - r) < tol && D[i].al > 0.97 && dot(D[i].u, w) > 0.26) g.push(i);
    if (g.length < 60) return null;
    let v = [0, 0, 0]; for (const i of g) v = madd(v, D[i].u, W ? W[i] : 1); w = unit(v);
    const f = fitSphere(g.map((i) => P[i]), 0.95, 2); if (f && dist(f.c, c0) < 5 && Math.abs(f.r - r0) < 4) { c = mul(add(c, f.c), 0.5); r = (r + f.r) / 2; }
  }
  polar(); const t = unit(cross(w, up)), s = cross(w, t), rim = [], lims = [], A = D.map((d) => [Math.acos(Math.max(-1, Math.min(1, dot(d.u, w)))) * DEG, Math.atan2(dot(d.u, s), dot(d.u, t)) * DEG, Math.abs(d.l - r) < 0.8 && d.al > 0.95]);
  for (let q = -180; q < 180; q += 10) {
    const h = new Float64Array(54), on = new Float64Array(54);
    for (let i = 0; i < n; i++) { if (A[i][0] > 104 || Math.abs(((A[i][1] - q + 540) % 360) - 180) > 8) continue; const k = Math.floor(A[i][0] / 2), a = W ? W[i] : 1; h[k] += a; if (A[i][2]) on[k] += a; }
    let lim = 0; for (let k = 10; k < 50; k++) { const tot = h[k] + h[k + 1]; if (!tot) continue; if (on[k] + on[k + 1] < 0.6 * tot) break; lim = 2 * k + 2; }
    if (lim > 30) { lims.push(lim); const z = lim * RAD, y = q * RAD; rim.push(add(mul(w, Math.cos(z)), mul(add(mul(t, Math.cos(y)), mul(s, Math.sin(y))), Math.sin(z)))); }
  }
  if (rim.length < 20) return null;
  const pl = fitPlane(rim), nn = dot(pl.n, w) < 0 ? mul(pl.n, -1) : pl.n;
  return { n: unit(add(nn, w)), cap: w, plane: nn, c, r, rim: median(lims), seen: rim.length / 36, spread: quantile(lims, 0.85) - quantile(lims, 0.15) };
}

/** Head, tuberosities, shaft axis and canal of the humerus. toward: any point on the glenoid side. */
export function humerusAnatomy(seg, H, scC, box) {
  const Hm = model('humerus');
  const ax0 = shaftGuess(H, scC), HP = pts(H), hc = mean(HP);
  const xs = unit(perpTo(sub(scC, hc), ax0)), F0 = colsOf(xs, cross(ax0, xs), ax0), topH = HP.reduce((m, p) => Math.max(m, dot(p, ax0)), -1e9);
  const headPt = mean(HP.filter((p) => dot(p, ax0) > topH - 14)), mTop = mean(Hm.sets.top.map((i) => at3(Hm.mean, i)));
  const hfit = fitSSM(Hm, H, startsAt(mTop, headPt, Array.from({ length: 12 }, (_, i) => mmul(F0, rot(Z, 30 * i)))), { box, tries: 6, focus: (i) => Hm.mean[3 * i + 2] > -20 });
  const Hset = new Set(Hm.sets.H), hmv = new Near(hfit.verts), art = [];
  for (let i = 0; i < HP.length; i++) { if (dist(HP[i], headPt) > 45) continue; const h = hmv.find(HP[i][0], HP[i][1], HP[i][2], 7); if (h && Hset.has(h.i / 3)) art.push(HP[i]); }
  const artM = Hm.sets.H.map((i) => vertexOf(hfit, i)), sphM = fitSphere(artM, 0.95), sph = (art.length > 80 && fitSphere(art, 0.85)) || sphM;
  const hskip = new Set(Hm.sets.H), hpre = fitSSM(Hm, H, null, { box, skip: hskip, start: hfit }), sphP = fitSphere(Hm.sets.H.map((i) => vertexOf(hpre, i)), 0.95);
  // shaft axis from slice centres below the surgical neck
  // the shape model carries its own shaft axis; it takes over when the scan shows too little of the shaft
  const mv0 = [], fv0 = []; for (let i = 0; i < Hm.mean.length / 3; i += 2) { mv0.push(at3(Hm.mean, i)); fv0.push(vertexOf(hfit, i)); }
  const T = rigid(mv0, fv0, null, true), mDir = unit(mvec(T.R, Z)), lowV = Array.from({ length: Hm.mean.length / 3 }, (_, i) => i).filter((i) => Hm.mean[3 * i + 2] < -15 && Hm.mean[3 * i + 2] > -52), mPt = mean(lowV.map((i) => vertexOf(hfit, i)));
  const slices = shaftAxis(seg, mDir, headPt, sph.c, sph.r), wS = Math.max(0, Math.min(1, (slices.used - 14) / 26)), ref = madd(sph.c, mDir, -(sph.r + 40));
  const onAx = (o, v) => madd(o, v, dot(sub(ref, o), v) / dot(v, v)), dirB = unit(add(mul(slices.dir, wS), mul(mDir, 1 - wS))), ptB = add(mul(onAx(slices.point, slices.dir), wS), mul(onAx(mPt, mDir), 1 - wS));
  const axis = { dir: dirB, point: ptB, rms: slices.rms, length: slices.length, fromModel: 1 - wS, modelGap: Math.acos(Math.min(1, dot(slices.dir, mDir))) * DEG, at: (p) => madd(ptB, dirB, dot(sub(p, ptB), dirB)) };
  // direction the articular surface faces, from the patient's own surface; a deformed head falls back on the shape model
  const a = axis.dir, shape = shapeFrame(hfit.verts, sph.c, sph.r, a, axis.point), hs = headFromShape(shape);
  const own = []; for (let i = 0; i < HP.length; i++) if (dist(HP[i], sph.c) < sph.r + 12) own.push(i);
  const capO = articularCap(own.map((i) => HP[i]), own.map((i) => at3(H.normals, i)), null, sph.c, sph.r, hs.n, a);
  // a leak of the cap over a smooth neck shows as disagreement with the direction the whole shape predicts
  const gapDeg = capO ? Math.acos(Math.max(-1, Math.min(1, dot(capO.n, hs.n)))) * DEG : null, wO = capO && capO.seen > 0.8 && sph.rms < 1.2 ? 0.5 * Math.max(0, Math.min(1, (20 - gapDeg) / 10)) : 0, okO = wO > 0.25;
  const nn = unit(wO ? add(mul(capO.n, wO), mul(hs.n, 1 - wO)) : hs.n), neckC = madd(sph.c, nn, Hm.vec.neckFrac * sph.r);
  const headDir = unit(perpTo(nn, a)), nsa = 180 - Math.acos(Math.max(-1, Math.min(1, dot(nn, a)))) * DEG;
  const hsnap = (p) => { const h = H.near.find(p[0], p[1], p[2], 5); return h ? at3(H.positions, h.i / 3) : p; };
  const GTs = Hm.sets.GT.map((i) => vertexOf(hfit, i)), LTs = Hm.sets.LT.map((i) => vertexOf(hfit, i));
  const gtTop = hsnap(GTs.reduce((m, p) => (dot(p, a) > dot(m, a) ? p : m))), gtLat = hsnap(GTs.reduce((m, p) => (dot(p, headDir) < dot(m, headDir) ? p : m)));
  const headTop = madd(sph.c, a, sph.r);
  const humerus = {
    axis: a, axisPoint: axis.point, axisRms: axis.rms, axisFromModel: axis.fromModel, axisModelGap: axis.modelGap, shaftLen: axis.length, headDir, head: sph, headModel: sphM, headPre: sphP, neck: { c: neckC, n: nn, from: okO ? 'surface' : 'model', modelGap: gapDeg }, nsa,
    gtTop, gtLat, lt: hsnap(mean(LTs)), top: headTop, headAboveGT: dot(sub(headTop, gtTop), a), fit: hfit, canal: canalProfile(seg, a, axis.point, dot(sub(gtTop, axis.point), a)),
    shape, offset: { medial: dot(sub(sph.c, axis.at(sph.c)), headDir), height: 0 }, deltoidInsertion: madd(madd(axis.at(sph.c), a, -4.4 * sph.r), headDir, -8), distalCut: axis.length < 60,
  };
  return humerus;
}

/** Straight shaft axis from the centroids of axial slices of the humerus below the surgical neck. */
function shaftAxis(seg, dir0, headPt, hc, hr) {
  const { labels, grid, hu } = seg, [nx, ny, nz] = grid.dims, nn = nx * ny; let dir = dir0, point = hc, rms = 0, length = 0, used = 0;
  // voxels where the edge of the scan cuts the bone: a slice through them is a partial section, its centre lies off the axis
  const cut = (x, y, z, v) => x < 3 || y < 3 || z < 3 || x > nx - 4 || y > ny - 4 || z > nz - 4 || hu[v - 3] < -1000 || hu[v + 3] < -1000 || hu[v - 3 * nx] < -1000 || hu[v + 3 * nx] < -1000 || hu[v - 3 * nn] < -1000 || hu[v + 3 * nn] < -1000;
  const V = [], E = []; for (let z = 0, v = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, v++) if (labels[v] === HUM && !((x + y + z) & 1)) { V.push([grid.origin[0] + x * grid.voxel, grid.origin[1] + y * grid.voxel, grid.origin[2] + z * grid.voxel]); E.push(cut(x, y, z, v)); }
  for (let it = 0; it < 4; it++) {
    const st = 2, B = new Map(); let far = 0;
    for (let i = 0; i < V.length; i++) {
      const p = V[i], h = -dot(sub(p, hc), dir) - hr; if (h < 0) continue;
      const k = Math.floor(h / st); let b = B.get(k); if (!b) B.set(k, (b = [0, 0, 0, 0, 0])); b[0] += p[0]; b[1] += p[1]; b[2] += p[2]; b[3]++; if (E[i]) b[4]++;
    }
    const last = Math.max(...B.keys()); for (let k = Math.ceil(16 / st), miss = 0; k <= last && miss < 2; k++) { const q = B.get(k); if (!q || q[4] > 0.02 * q[3] + 1) miss++; else { miss = 0; far = (k + 1) * st; } }
    // skip the flare just below the neck and the last slices at the edge of the scan
    const from = Math.min(38, 22 + 0.3 * (far - 22)), C = [...B].filter(([k, b]) => k * st >= from && k * st < far - 2 && k * st < 170 && b[3] > 25 && b[4] <= 0.02 * b[3] + 1).sort((a, b) => a[0] - b[0]).map(([, b]) => [b[0] / b[3], b[1] / b[3], b[2] / b[3]]);
    length = far; used = C.length * st; if (C.length < 4) break;
    const m = mean(C); let v = dir;
    const K = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (const p of C) { const d = sub(p, m); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K[3 * i + j] += d[i] * d[j]; }
    for (let i = 0; i < 40; i++) v = unit([K[0] * v[0] + K[1] * v[1] + K[2] * v[2], K[3] * v[0] + K[4] * v[1] + K[5] * v[2], K[6] * v[0] + K[7] * v[1] + K[8] * v[2]]);
    if (dot(v, dir) < 0) v = mul(v, -1);
    if (C.length * st < 24 && dot(v, dir) < Math.cos(12 * RAD)) break; // too short a shaft to trust
    dir = v; point = m; rms = Math.sqrt(C.reduce((s, p) => { const d = sub(p, m); return s + dot(d, d) - dot(d, v) ** 2; }, 0) / C.length);
  }
  return { dir, point, rms, length, used, at: (p) => madd(point, dir, dot(sub(p, point), dir)) };
}

/** Endosteal and outer diameters along the shaft: [{ h (mm along the axis from `point`, + proximal), inner, outer, hu, cortex, ring }]; ring: points of the
 *  inner cortex as [x, y] mm from the axis along u and w (the canal need not be centred on the axis). */
export function canalProfile(seg, dir, point, hTop, step = 3) {
  const { grid, hu, labels } = seg, u = unit(perpTo(Math.abs(dir[0]) < 0.8 ? X : Y, dir)), w = cross(dir, u), out = [], n = 24;
  for (let h = Math.floor(hTop); h > hTop - 230; h -= step) {
    const c = madd(point, dir, h), inner = [], outer = [], cort = [], core = [], ring = []; let miss = 0;
    if (nearest(grid, labels, c) !== HUM) { if (h < hTop - 60) break; continue; }
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * k) / n, d = add(mul(u, Math.cos(a)), mul(w, Math.sin(a))), prof = []; let r = 0;
      for (; r < 34; r += 0.4) { const p = madd(c, d, r); if (nearest(grid, labels, p) !== HUM && nearest(grid, labels, madd(c, d, r + 0.8)) !== HUM) break; prof.push(sample(grid, hu, p, -1024)); }
      if (r >= 34 || prof[prof.length - 1] < -900) { miss++; continue; }
      const pk = Math.max(...prof.slice(Math.max(0, prof.length - 14))), thr = Math.max(250, pk * 0.5); let q = prof.length - 1;
      while (q > 0 && prof[q] < thr && prof.length - q < 6) q--; // outer edge partial volume
      while (q > 0 && prof[q] >= thr) q--;
      ring.push([(q + 1) * 0.4 * Math.cos(a), (q + 1) * 0.4 * Math.sin(a)]); inner.push((q + 1) * 0.4); outer.push(r); cort.push(r - (q + 1) * 0.4); for (let i = 0; i < Math.min(q, prof.length) - 3; i++) core.push(prof[i]);
    }
    if (miss > n / 4 || inner.length < 8) { if (h < hTop - 60) break; continue; }
    out.push({ h, inner: 2 * median(inner), outer: 2 * median(outer), cortex: median(cort), hu: core.length ? median(core) : NaN, ring });
  }
  out.u = u; out.w = w; return out;
}

/** Acromion thickness near its lateral edge and the acromiohumeral distance. */
function acromion(seg, S, lm, fr, head) {
  const { grid, labels } = seg, c = mul(add(add(lm.AL, lm.AT), lm.AA), 1 / 3), th = [];
  const med = unit(perpTo(sub(lm.TS, c), fr.U)), ap = unit(perpTo(fr.A, fr.U));
  for (let i = 3; i <= 12; i += 1.5) for (let j = -10; j <= 10; j += 2) {
    const p = add(add(c, mul(med, i)), mul(ap, j)); let run = 0, best = 0;
    for (let h = -16; h <= 16; h += 0.4) { if (nearest(grid, labels, madd(p, fr.U, h)) === SCAP) { run += 0.4; best = Math.max(best, run); } else run = 0; }
    if (best > 2 && best < 22) th.push(best);
  }
  let ahd = Infinity; const P = S.positions;
  for (let i = 0; i < P.length; i += 3) { const p = [P[i], P[i + 1], P[i + 2]]; const q = sub(p, head.c); if (dot(q, fr.U) < head.r * 0.5 || dot(q, fr.L) < -0.55 * head.r || dot(q, fr.A) > 0.5 * head.r || dist(p, c) > 34) continue; ahd = Math.min(ahd, dist(p, head.c) - head.r); }
  return { thickness: th.length > 8 ? median(th) : NaN, ahd, centre: c };
}
export { LAT, ANT, SUP };
