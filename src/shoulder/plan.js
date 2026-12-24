// Implant placement: turns a plan (sizes, angles, offsets) into component positions, measures it against the anatomy,
// and proposes a first plan automatically. Right-shoulder space, mm and degrees.
//   version  + anteversion, - retroversion (relative to the scapular axis: trigonum to glenoid centre)
//   tilt     + superior, - inferior (relative to the supraspinatus fossa line)
import { add, sub, mul, dot, cross, unit, len, dist, madd, perpTo, rotAxis, mvec, mmul, colsOf, transpose, RAD, DEG } from './vec.js';
import { glenoid as sysG, faceFits, fits, pairs, centralLengths, trayFor, trayTakes, turnedHoles, holesOf, screwKind, humerus as sysH, hemi as sysP, PRESETS, val } from '../implants/catalogue.js';
import { backSurface, cupMouth, glenPoint, plateEdge, skinEach, wedgeReach } from '../implants/geometry.js';
import { boneLeft, cutCentre } from './bonefield.js';
import { SCAP, HUM } from './segment.js';
import { nearest, sample } from './grid.js';
import { median } from './anatomy.js';

export const NATIVE_RETRO = 26; // population mean, only used when version.js cannot judge the bone
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const byId = (a, id) => a.find((x) => x.id === id) || a[0];
const isScap = (cx, p) => nearest(cx.seg.grid, cx.seg.labels, p) === SCAP;
const isHum = (cx, p) => nearest(cx.seg.grid, cx.seg.labels, p) === HUM;

/** Direction of the glenoid component axis for a version and tilt. */
export function glenAxis(an, version, tilt) {
  const { A } = an.frame, F = an.fossa, Uf = unit(perpTo(an.frame.U, F)), v = version * RAD, t = tilt * RAD;
  return unit(add(add(mul(F, Math.cos(t) * Math.cos(v)), mul(A, Math.sin(v) * Math.cos(t))), mul(Uf, Math.sin(t))));
}
/** Version and tilt of a direction, same reference. */
export function glenAngles(an, n) { const Uf = unit(perpTo(an.frame.U, an.fossa)); return { version: Math.atan2(dot(n, an.frame.A), dot(n, an.fossa)) * DEG, tilt: Math.asin(clamp(dot(n, Uf), -1, 1)) * DEG }; }

// ═══ glenoid ═══
export function placeGlenoid(cx, plan) {
  const an = cx.an, G = plan.glen, sys = sysG(G.sys), plate = byId(sys.baseplates, G.plate), sph = byId(sys.spheres, G.sphere);
  const n = glenAxis(an, G.version, G.tilt), Uf = unit(perpTo(an.frame.U, an.fossa));
  let u = unit(perpTo(Uf, n)); if (G.roll) u = mvec(rotAxis(n, G.roll * RAD), u);
  const a = unit(cross(u, n)), fu = an.glenoid.up, fa = an.glenoid.ant;
  const b = madd(add(add(an.glenoid.centre, mul(fu, G.si)), mul(fa, G.ap)), n, -G.depth);
  const lat = val(plate.lat), R = val(sph.d) / 2, cor = val(sph.cor), ecc = val(sph.ecc), cover = val(sph.cover);
  const ue = G.eccRoll ? mvec(rotAxis(n, G.eccRoll * RAD), u) : u;
  const centre = add(add(madd(b, n, cor + lat + (val(plate.raise) || 0)), mul(ue, -ecc)), mul(u, -(val(sph.drop) || 0))), augDir = plate.wedge && plate.wedge.dir != null ? plate.wedge.dir : G.augDir || 0, back = backSurface(plate, augDir);
  const po = plate.post, pl = { d: val(po.d), l: clampTo(po.lOptions || [po.l], G.post) };
  const at = po.at ? (Array.isArray(po.at[0]) ? po.at : [po.at]) : [[0, 0]]; // where the post or posts stand on the plate
  const g = { sys, plate, sphere: sph, postAt: at, b, n, u, a, R, cover, centre, lat, cor, ecc, augDir, back, reach: wedgeReach(plate, augDir), edge: plateEdge(plate), plateR: (val(plate.d) || (val(plate.w) + val(plate.h)) / 2) / 2, post: po.type === 'screw' ? { d: pl.d, l: 0 } : pl, screws: [], central: null };
  const cs = sys.centralScrew;
  if (centralLengths(sys, plate, pl.l).length && G.central !== 0) g.central = { d: val(plate.centralD) || (cs.ds && cs.ds.includes(G.centralD) ? G.centralD : val(cs.d)), l: G.central || cs.lengths[Math.floor(cs.lengths.length / 2)], from: plate.from ?? cs.from ?? 0, at: at[0] };
  if (plate.boss) g.boss = { d: val(plate.boss.d), l: val(plate.boss.l) };
  // peripheral screws
  const z = (plate.seat != null ? plate.seat : val(plate.t) - 2.4) + lat; // under the head of the screw
  g.holes = turnedHoles(sys, plate, augDir);
  for (const { id, x, y, ...own } of g.holes) {
    const s = (G.screws && G.screws[id]) || {}, p = glenPoint(g, x, y, z), kind = screwKind(sys, own, s.kind), fixed = !kind.lock, away = fixedAim(kind, x, y);
    const up = fixed ? away[0] : clamp(s.up || 0, -40, 40), ant = fixed ? away[1] : clamp(s.ant || 0, -40, 40); // a locking screw may have only one direction
    const dir = unit(add(add(mul(n, -1), mul(u, Math.tan(up * RAD))), mul(a, Math.tan(ant * RAD))));
    g.screws.push({ id, on: s.on !== false, p, dir, l: s.l || kind.lengths[0], d: kind.d, kind: kind.id, up, ant, x, y, lock: kind.lock, angle: Math.acos(clamp(-dot(dir, n), -1, 1)) * DEG, lengths: kind.lengths });
  }
  return g;
}
/** Direction (degrees up, front) of a screw that cannot be aimed: along the plate's axis, or `away` degrees outwards from it. */
export const fixedAim = (kind, x, y) => { const q = Math.hypot(x, y) || 1, t = Math.tan(kind.away * RAD); return [Math.atan((t * x) / q) * DEG, Math.atan((t * y) / q) * DEG]; };
const clampTo = (opts, want) => { const v = opts.map(val); return want == null ? v[0] : v.reduce((m, x) => (Math.abs(x - want) < Math.abs(m - want) ? x : m), v[0]); };

/** Bone volumes removed on the glenoid side, as edits for meshField and as a point test. */
export function glenoidEdits(g) {
  const local = (p) => { const d = sub(p, g.b); return [dot(d, g.u), dot(d, g.a), dot(d, g.n)]; };
  const Rs = g.R + 0.8, zs = Math.max(0.6, dot(sub(g.centre, g.b), g.n) - g.R * Math.sin(g.cover * RAD) - 0.5), ec = local(g.centre);
  const box = (r) => ({ min: g.b.map((v) => v - r), max: g.b.map((v) => v + r) });
  const ream = (p) => { // under the plate down to its back surface, and a clearance ring for the glenosphere
    const [x, y, z] = local(p), rho = Math.hypot(x, y), rp = g.edge(x, y), s = rho < rp ? 1 : rp / rho;
    const plate = Math.max(rho - rp - 0.4, g.back(x * s, y * s) - z), ring = Math.max(Math.hypot(x - ec[0], y - ec[1]) - Rs, zs - z);
    return Math.max(Math.min(plate, ring), z - 26);
  };
  const edits = [{ sdf: ream, box: box(g.R + 28) }], z0 = g.back(0, 0);
  if (g.post.l) for (const [x, y] of g.postAt) edits.push(drill(glenPoint(g, x, y, g.back(x, y)), mul(g.n, -1), g.post.l, g.post.d / 2));
  if (g.boss) edits.push(drill(glenPoint(g, 0, 0, z0), mul(g.n, -1), g.boss.l, g.boss.d / 2));
  if (g.central) edits.push(drill(glenPoint(g, ...g.central.at, g.back(...g.central.at) - g.central.from), mul(g.n, -1), g.central.l, g.central.d / 2 - 0.4));
  for (const s of g.screws) if (s.on) edits.push(drill(s.p, s.dir, s.l, s.d / 2 - 0.3));
  return edits;
}
export function drill(p, dir, l, r) {
  const q = madd(p, dir, l);
  return { sdf: (x) => { const d = sub(x, p), h = dot(d, dir), e = Math.hypot(d[0] - h * dir[0], d[1] - h * dir[1], d[2] - h * dir[2]); return Math.max(e - r, h - l, -h - 1); }, box: { min: p.map((v, a) => Math.min(v, q[a]) - r - 1), max: p.map((v, a) => Math.max(v, q[a]) + r + 1) } };
}

/** Points on the plate's bearing surface: [x, y] in polar rings. */
const discPts = (r, k = 7) => { const out = []; for (let i = 0; i < k; i++) { const q = ((i + 0.5) / k) * r, n = Math.round(6 + 6 * i); for (let j = 0; j < n; j++) out.push([q * Math.cos((2 * Math.PI * j) / n), q * Math.sin((2 * Math.PI * j) / n), q / n]); } return out; };

/** Seating (%) of the back surface on bone after reaming, reaming depth and volume, and density under the plate. */
export function seating(cx, g) {
  const P = discPts(1).map(([x, y, a]) => { const e = g.edge(x, y) - 0.4; return [x * e, y * e, a * e * e]; }); let w = 0, on = 0, vol = 0; const hu = [], miss = [], deep = [];
  for (const [x, y, a] of P) {
    const z = g.back(x, y); w += a;
    const c1 = isScap(cx, glenPoint(g, x, y, z - 0.6)), c2 = isScap(cx, glenPoint(g, x, y, z - 1.6));
    if (c1 && c2) { on += a; for (let h = 1.5; h <= 7; h += 1.5) hu.push(sample(cx.seg.grid, cx.seg.hu, glenPoint(g, x, y, z - h))); } else miss.push([x, y]);
    let t = 0; for (let h = 0.4; h < 16 && h - t < 2.5; h += 0.8) if (isScap(cx, glenPoint(g, x, y, z + h))) t = h; // bone lateral to the back surface is reamed; not the coracoid beyond a gap
    deep.push([t, a, x, y]); vol += t * a * 2 * Math.PI * (1 / 7);
  }
  deep.sort((a, b) => b[0] - a[0]); let q = 0, s = 0; while (q < deep.length - 1 && (s += deep[q][1]) < 0.04 * w) q++; const dMax = deep[q][0]; // the deepest part, without single points at a spur
  const low = deep.filter((d) => d[0] > 0.7 * dMax).reduce((m, d) => [m[0] + d[2] * d[1], m[1] + d[3] * d[1]], [0, 0]);
  const m = miss.length ? miss.reduce((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]) : null;
  return { pct: (100 * on) / w, reamMax: dMax, reamDir: Math.atan2(low[1], low[0]) * DEG, reamMl: vol / 1000, hu: hu.length ? median(hu) : NaN, gapDir: m ? Math.atan2(m[1], m[0]) * DEG : null };
}

/** Contact of the plate's back with bone, for display: a grid over the plate seen from the front. Values in 0.1 mm: 0 or more = on bone, with that
 *  much bone reamed away; -1 .. -99 = a gap of that depth; -100 = no bone within 10 mm (the plate overhangs the glenoid); 127 = outside the plate. x superior, y anterior. */
export function contactMap(cx, g, step = 0.7) {
  let r = 0; for (let k = 0; k < 72; k++) r = Math.max(r, g.edge(Math.cos((k * Math.PI) / 36), Math.sin((k * Math.PI) / 36))); const n = 2 * Math.ceil(r / step) + 1, h = (n - 1) / 2, v = new Int8Array(n * n).fill(127), count = { on: 0, gap: 0, over: 0 }, gaps = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = (i - h) * step, y = (j - h) * step; if (Math.hypot(x, y) > g.edge(x, y)) continue; const z = g.back(x, y), bone = (q) => isScap(cx, glenPoint(g, x, y, z + q)); let c;
    if (bone(-0.6) && bone(-1.6)) { c = 0; for (let q = 0.4; q < 12; q += 0.4) if (bone(q)) c = Math.min(126, Math.round(10 * q)); count.on++; } else { let q = 0.6; while (q < 10 && !(bone(-q) && bone(-q - 1))) q += 0.4; c = q >= 10 ? -100 : -Math.max(1, Math.round(10 * q)); if (q >= 10) count.over++; else { count.gap++; gaps.push(q); } }
    v[i * n + j] = c;
  }
  const edge = Array.from({ length: 73 }, (_, k) => { const a = (k * Math.PI) / 36, q = g.edge(Math.cos(a), Math.sin(a)); return [q * Math.cos(a), q * Math.sin(a)]; }), at = (p) => { const d = sub(p, g.b); return [dot(d, g.u), dot(d, g.a)]; };
  const all = Math.max(1, count.on + count.gap + count.over); gaps.sort((p, q) => p - q);
  return { n, step, v, pct: (100 * count.on) / all, over: (100 * count.over) / all, deepest: gaps.length > 0.01 * all ? gaps[Math.floor(0.95 * (gaps.length - 1))] : 0, edge, post: (g.post.l ? g.post.d : g.boss ? g.boss.d : g.central ? g.central.d : 0) / 2, postAt: g.postAt, screws: g.screws.filter((s) => s.on).map((s) => ({ id: s.id, at: at(s.p), r: s.d / 2 })), rim: glenoidRim(cx, g, at) };
}
/** Outline of the glenoid face around the plate, in the plate's frame: where bone ends just below the level of the face. */
function glenoidRim(cx, g, at) {
  const out = []; for (let k = 0; k < 72; k++) { const a = (k * Math.PI) / 36, c = Math.cos(a), s = Math.sin(a); let r = 0; for (let q = 3; q < 30; q += 0.5) { let on = false; for (const z of [2, 0, -2, -4]) if (isScap(cx, glenPoint(g, q * c, q * s, z))) { on = true; break; } if (on) r = q; else if (q - r > 2) break; } out.push([r * c, r * s]); } void at; return out;
}

/** Bone path of a screw or post: length held in bone, first exit, mean density. */
export function bonePath(cx, p, dir, l, step = 0.6) {
  let inside = 0, started = false, exit = null; const hu = [];
  for (let h = 0; h <= l; h += step) { const q = madd(p, dir, h), s = isScap(cx, q); if (s) { inside += step; started = true; exit = null; hu.push(sample(cx.seg.grid, cx.seg.hu, q)); } else if (started && exit == null) exit = h; }
  return { inside, exit, hu: hu.length ? hu.reduce((a, b) => a + b, 0) / hu.length : NaN };
}

/** Aim the peripheral screws: longest dense path inside the cone allowed by the plate; length to the far cortex. */
export function aimScrews(cx, plan) {
  const g = placeGlenoid(cx, plan), out = {};
  for (const s of g.screws) {
    let best = null; const lock = s.lock, L = s.lengths, max = L[L.length - 1];
    // away from the central post: superior screws up, inferior down
    const tries = lock ? [-3, -2, -1, 0, 1, 2, 3].map((i) => (i * lock) / 3) : [0];
    for (let u of tries) for (let a of tries) {
      if (!lock) { u = s.up; a = s.ant; } else if (Math.hypot(u, a) > lock + 0.1) continue;
      if (lock && (u * s.x + a * s.y) / Math.hypot(s.x, s.y) < (s.id === 'S' ? -0.01 : -0.4 * lock - 0.01)) continue; // not towards the central post
      const dir = unit(add(add(mul(g.n, -1), mul(g.u, Math.tan(u * RAD))), mul(g.a, Math.tan(a * RAD))));
      let hold = 0, end = 0, gap = 0, score = 0; const x1 = unit(perpTo(g.a, dir)), x2 = cross(dir, x1), rr = s.d / 2;
      for (let h = 0; h <= max; h += 0.8) { const q = madd(s.p, dir, h); if (isScap(cx, q)) { const cover = [[rr, 0], [-rr, 0], [0, rr], [0, -rr]].filter(([i, j]) => isScap(cx, add(q, add(mul(x1, i), mul(x2, j))))).length / 4; hold += 0.8; end = h; gap = 0; score += 0.8 * clamp(sample(cx.seg.grid, cx.seg.hu, q) / 400, 0.3, 2) * cover - (h > 5 ? 1.1 * (1 - cover) : 0); } else if (hold > 0) { gap += 0.8; if (gap > 2.4) break; } else if (h > 10) break; }
      const near = lock ? Math.hypot(u, a) / lock : 0; // ties: prefer the straighter screw
      if (hold > 0 && (!best || score - 0.8 * near > best.score)) best = { score: score - 0.8 * near, u, a, end, hold };
    }
    const need = best ? best.end + 1.5 : 0, l = L.filter((x) => x <= need + 1.5).pop();
    out[s.id] = best && l ? { on: s.on, up: Math.round(best.u), ant: Math.round(best.a), l } : { on: false, up: 0, ant: 0, l: L[0] };
    if (best && best.hold < 9 && s.id !== 'S' && s.id !== 'I') out[s.id].on = false; out[s.id].hold = best ? best.score : 0; if (s.kind) out[s.id].kind = s.kind;
  }
  const extra = Object.keys(out).filter((k) => k !== 'S' && k !== 'I' && out[k].on).sort((a, b) => out[b].hold - out[a].hold).slice(4 - ['S', 'I'].filter((k) => out[k]).length); for (const k of extra) out[k].on = false; // four screws are enough; the best-held ones
  for (const k of Object.keys(out)) delete out[k].hold;
  return out;
}

export function evalGlenoid(cx, plan) {
  const g = placeGlenoid(cx, plan), an = cx.an, seat = seating(cx, g);
  const rimInf = madd(an.glenoid.faceCentre, an.glenoid.up, an.glenoid.infEdge), sphInf = madd(g.centre, g.u, -g.R);
  const bodyPath = g.post.l ? g.postAt.map(([x, y]) => bonePath(cx, glenPoint(g, x, y, g.back(x, y) - 1), mul(g.n, -1), g.post.l - 1)).reduce((m, q) => (q.inside < m.inside ? q : m)) : null;
  // centre of the bone face without any implant: how far the joint centre moves relative to the native face
  const screws = g.screws.map((s) => { const q = bonePath(cx, s.p, s.dir, s.l); return { id: s.id, on: s.on, l: s.l, inside: q.inside, hu: q.hu, exit: q.exit != null && s.l - q.exit > 3, angle: s.angle }; });
  const cp = g.central ? bonePath(cx, glenPoint(g, ...g.central.at, g.back(...g.central.at) - g.central.from), mul(g.n, -1), g.central.l) : null;
  return {
    g, seat, version: plan.glen.version, tilt: plan.glen.tilt, overhang: dot(sub(rimInf, sphInf), an.frame.U),
    lateral: dot(sub(g.centre, an.glenoid.pre.c), an.fossa), lateralFace: g.cor + g.lat, post: bodyPath ? { inside: bodyPath.inside / Math.max(1, g.post.l - 1), exit: bodyPath.exit } : null,
    screws, central: cp ? { inside: cp.inside / g.central.l, l: g.central.l, hu: cp.hu } : null,
    plateLow: dot(sub(madd(g.b, g.u, -g.edge(-1, 0)), rimInf), an.frame.U), correctionV: plan.glen.version - an.glenoid.inferiorVersion, correctionT: plan.glen.tilt - an.glenoid.inferiorIncl,
  };
}

// ═══ humerus ═══
/** Frame of the humeral component: a stem axis (up), m medial. a0, m0: the same without tilting the stem in the shaft.
 *  varus: + the tip goes lateral; flex: + the tip goes back. */
export function humFrame(cx, plan) {
  const h = cx.an.humerus, H = plan.hum, r = H.retro - (plan.nativeRetro ?? NATIVE_RETRO), a0 = h.axis, m0 = unit(mvec(rotAxis(a0, r * RAD), h.headDir)); if (!H.varus && !H.flex) return { a: a0, m: m0, a0, m0 };
  const T = mmul(rotAxis(unit(cross(a0, m0)), (H.varus || 0) * RAD), rotAxis(m0, (H.flex || 0) * RAD)); return { a: unit(mvec(T, a0)), m: unit(mvec(T, m0)), a0, m0 };
}
const neckDir = (a, m, deg) => add(mul(a, Math.cos((180 - deg) * RAD)), mul(m, Math.sin((180 - deg) * RAD)));

/** Where the cup or head sits on the resection plane, measured along it from the stem axis. "Medial offset" is the horizontal
 *  distance from the stem axis to the head centre on stems cut along the anatomic neck (convertible platforms), and to the
 *  middle of the cup on steep 150-155 degree reverse stems. */
export function taperOffset(medial, cutDeg, headR) {
  const t = (180 - cutDeg) * RAD, below = cutDeg <= 142 ? 0.27 * headR * Math.sin(t) : 0;
  return (medial + below) / Math.cos(t);
}

export function placeHumerus(cx, plan) {
  const an = cx.an, h = an.humerus, H = plan.hum, { a, m, a0, m0 } = humFrame(cx, plan), hemi = plan.kind === 'hemi';
  const sys = hemi ? sysP(H.sys) : sysH(H.sys);
  const stemless = sys.type === 'stemless' || sys.type === 'resurfacing';
  const stem = !stemless && sys.stems ? byId(sys.stems, H.stem) : null;
  const own = !hemi && sys.faceDeg ? byId(sys.faceDeg, H.face) : null, cutDeg = val(stem && stem.angle != null ? stem.angle : own && own.cut ? own.cut : sys.cutDeg) || h.nsa;
  const k = stemless && sys.type === 'resurfacing' ? h.neck.n : neckDir(a, m, cutDeg), e = unit(perpTo(m, k)), w = cross(k, e);
  // the stem turns about the shaft axis at the level of the cut, so that tilting it moves the tip and not the joint
  const at = madd(h.axisPoint, a0, dot(sub(h.neck.c, h.axisPoint), a0)), base = add(at, add(mul(m0, H.ml || 0), mul(unit(cross(a0, m0)), H.ap || 0))), onCut = madd(h.neck.c, k, H.cut || 0);
  const t = dot(sub(onCut, base), k) / dot(a, k), o = madd(base, a, t); // stem axis meets the resection plane
  const s = stem ? { id: stem.id, item: stem, label: stem.label, len: val(stem.len), distal: val(stem.distal), prox: Math.min(val(stem.distal) * 1.25, val(stem.distal) + 4), collar: stem.prox ? val(stem.prox) : null, cemented: stem.cemented } : null;
  const sx = (stem && stem.seatX) || sys.seatX; // measured: how far medial to the stem axis the middle of the tray, cup or head sits
  const med = stemless ? dot(sub(onCut, o), e) : sx ? val(sx) / Math.cos((180 - cutDeg) * RAD) : taperOffset(val((stem && stem.medialOffset) || sys.medialOffset || 6), cutDeg, h.head.r);
  if (s && (stem.lenRef || sys.lenRef)) { const t = (180 - cutDeg) * RAD, r = stem.lenRef || sys.lenRef; s.len += (r.to === 'neck' ? med / Math.sin(t) : r.to === 'bore' ? med * Math.sin(t) : 0) + (r.above || 0); } // published lengths start at the neck axis, the taper, or the top of a separate part
  const k0 = stemless && sys.type === 'resurfacing' ? k : neckDir(a0, m0, cutDeg), e0 = unit(perpTo(m0, k0)), untilted = { k0, e0, w0: cross(k0, e0), cut0: madd(h.neck.c, k0, H.cut || 0) }; // the cut without the tilt of the stem
  const out = { kind: plan.kind, sys, axis: a, shaft: a0, m, k, e, w, o, cutDeg, cutPoint: onCut, ...untilted, stem: s, retro: H.retro, stemless };
  const seat = stemless ? add(o, add(mul(e, med), mul(w, dot(sub(onCut, o), w)))) : madd(o, e, med); out.seat = seat;
  if (hemi) {
    const hd = byId(sys.heads, H.head), d = val(hd.d), hh = val(hd.h), R = (hh * hh + (d * d) / 4) / (2 * hh), eccs = (hd.ecc || []).map(val), ec = eccs.length ? eccs.reduce((x, y) => (Math.abs(y - (H.ecc ?? eccs[0])) < Math.abs(x - (H.ecc ?? eccs[0])) ? y : x)) : 0, dir = (H.eccDir || 0) * RAD;
    const q = add(seat, add(mul(e, ec * Math.cos(dir)), mul(w, ec * Math.sin(dir))));
    const proud = sys.proud ? val(sys.proud) : 0; return { ...out, R, headD: d, headH: hh, headItem: hd, proud, ecc: ec, q, centre: madd(q, k, hh - R + proud + (H.gap || 0)), metaR: Math.min(d / 2 - 4, 17), metaDepth: 16, peg: sys.type === 'resurfacing' ? { d: 9, l: 22 } : null, onlay: false };
  }
  const tray = byId(sys.trays, H.tray), ins = byId(sys.inserts, H.insert), fc = byId(sys.faceDeg, H.face), faceV = ins.angle != null ? cutDeg + val(ins.angle) : val(fc.v), f = neckDir(a, m, faceV), // the insert's own angle counts, where it has one
     spacer = H.spacer || 0;
  const ec = val(tray.ecc) || 0, dir = (tray.dir ?? H.trayDir ?? 0) * RAD, q = add(seat, add(mul(e, ec * Math.cos(dir)), mul(w, ec * Math.sin(dir)))), onlay = sys.type === 'onlay' || (sys.type === 'either' && !tray.inlay);
  const R = val(ins.d) / 2, jump = val(ins.jump), trayH = (val(tray.h) || 0) + spacer, rim = madd(add(madd(q, k, trayH), mul(f, val(ins.h))), e, -(val(ins.off) || 0)); // off: bowl off-centre towards the thin, upper lateral side
  return { ...out, onlay, face: faceV, f, tray, insert: ins, trayH, q, rim, R, jump, centre: madd(rim, f, R - jump), metaR: tray.inlay ? val(tray.d) / 2 + 0.5 : ((s && s.collar) || val(sys.meta && sys.meta.d) || 37) / 2, metaDepth: tray.inlay || val(sys.meta && sys.meta.depth) || 16 };
}
/** Bone volumes removed on the humeral side (cut and preparation). */
export function humeralEdits(cx, h) {
  const far = 70, hc = cx.an.humerus.head.c, box = { min: hc.map((v) => v - far), max: hc.map((v) => v + far) };
  if (h.sys.type === 'resurfacing') { const r = h.R - 2.5; return [{ sdf: (p) => { const d = dot(sub(p, h.q), h.k); return Math.max(-d, r - len(sub(p, h.centre))); }, box }, drill(h.q, mul(h.k, -1), h.peg.l, h.peg.d / 2)]; }
  const ed = [{ sdf: (p) => -dot(sub(p, h.cutPoint), h.k), box }]; // everything above the resection plane
  if (h.stem && h.kind === 'reverse' && !h.onlay) { // reamed metaphysis for an inlay cup
    const flat = h.tray && h.tray.inlay, mid = flat ? h.q : h.seat, dp = Math.min(h.metaDepth, 18); // a round pocket for a tray, a funnel for a bowl
    ed.push({ sdf: (p) => { const d = sub(p, mid), z = -dot(d, h.k), r = len(madd(d, h.k, z)); return Math.max(r - h.metaR * (1 - (flat ? 0.12 : 0.35) * clamp(z / dp, 0, 1)), z - dp); }, box });
  }
  return ed;
}

const UNDER = 0.5; // mm below the cut from which the implant has to lie in bone
/** Where the humeral component would come out of the bone below the cut: how far (mm), on which side, at which point, and the share of its surface that is
 *  outside. The broad upper part (cup or metaphysis, just below the cut) and the shaft are reported apart as `top` and `shaft`. */
export function stemBreach(cx, h) {
  if (!h.stem) return null; const n = h.axis, y = unit(cross(n, h.m)), B = boneLeft(cx, h), c = dot(h.cutPoint, h.k), [kx, ky, kz] = h.k, deep = Math.max(16, (h.metaDepth || 0) + 6), W = { top: { mm: 0, side: null, p: null }, shaft: { mm: 0, side: null, p: null } }; let out = 0, all = 0;
  skinEach(h, (px, py, pz) => { const dep = c - px * kx - py * ky - pz * kz; if (dep < UNDER) return; const mm = B.at(px, py, pz); if (mm == null) return; all++; if (mm < 0.6) return; out++; const w = dep < deep ? W.top : W.shaft; if (mm > w.mm) { w.mm = mm; w.p = [px, py, pz]; } });
  for (const w of [W.top, W.shaft]) if (w.p) { const d = sub(w.p, madd(h.o, n, dot(sub(w.p, h.o), n))), a = dot(d, h.m), b = dot(d, y); w.side = Math.abs(a) > Math.abs(b) ? (a > 0 ? 'medial' : 'lateral') : b > 0 ? 'posterior' : 'anterior'; }
  const w = W.top.mm > W.shaft.mm ? W.top : W.shaft; return { mm: w.mm, side: w.side, share: all ? out / all : 0, top: W.top, shaft: W.shaft };
}

/** The canal as radii round its own middle, one ring of the inner cortex per level, smoothed over neighbouring directions and levels; once per scan. */
const DIRS = 24, sector = (x, y) => ((Math.round((Math.atan2(y, x) / (2 * Math.PI)) * DIRS) % DIRS) + DIRS) % DIRS;
function canalRings(cx) {
  const from = cx.an.humerus.canal; if (cx.canalRings && cx.canalRings.from === from) return cx.canalRings; const L = from.filter((c) => c.ring && c.ring.length > 10).map((c) => {
    const mid = [0, 1].map((k) => { const v = c.ring.map((p) => p[k]).sort((a, b) => a - b), q = Math.floor(v.length * 0.06); return (v[q] + v[v.length - 1 - q]) / 2; }), r = new Array(DIRS).fill(NaN); for (const p of c.ring) { const x = p[0] - mid[0], y = p[1] - mid[1], k = sector(x, y), v = Math.hypot(x, y); r[k] = Number.isFinite(r[k]) ? (r[k] + v) / 2 : v; }
    const near = (k, w) => { for (let d = 0; d <= DIRS / 2; d++) for (const q of [k + d, k - d]) { const v = r[(q + DIRS) % DIRS]; if (Number.isFinite(v)) return v; } return w; }, full = r.map((_, k) => near(k, c.inner / 2)); return { ...c, mid, r: full.map((_, k) => median([full[(k + DIRS - 1) % DIRS], full[k], full[(k + 1) % DIRS]])) };
  });
  cx.canalRings = L.map((c, i) => { const by = [L[i - 1], c, L[i + 1]].filter((q) => q && Math.abs(q.h - c.h) < 4); const r = c.r.map((_, k) => median(by.map((q) => q.r[k]))); return { ...c, r, mean: (2 * r.reduce((a, b) => a + b, 0)) / DIRS, mid: [0, 1].map((k) => by.reduce((m, q) => m + q.mid[k], 0) / by.length) }; }); cx.canalRings.from = from; return cx.canalRings;
}
/** Fit of the stem in the canal, from its drawn shape level by level: many stems are named after their widest part and taper below it.
 *  off: distance of its middle from the middle of the canal (mm, mean of all levels); canal, fill: its width over that of the canal and of the bone where it fills most; press: how far it reaches into the inner cortex (mm; negative: room left). */
export function stemFit(cx, h, quick = 1) {
  if (!h.stem || h.stem.len < 30) return null; // a stemless anchor does not reach the canal
  const an = cx.an.humerus, rings = canalRings(cx), base = dot(sub(h.o, an.axisPoint), an.axis), hEnd = base - h.stem.len, from = base - Math.max(28, 0.4 * h.stem.len); if (!rings.length) return null;
  const [ux, uy, uz] = an.canal.u, [wx, wy, wz] = an.canal.w, [ax, ay, az] = an.axis, [qx, qy, qz] = an.axisPoint, X = [], Y = [], Z = []; skinEach(h, (px, py, pz) => { const x = px - qx, y = py - qy, z = pz - qz, t = x * ax + y * ay + z * az; if (t > from || t < hEnd + 2) return; X.push(x * ux + y * uy + z * uz); Y.push(x * wx + y * wy + z * wz); Z.push(t); }, { stemOnly: true, every: quick });
  const lv = [], top = rings[0].h, by = []; for (let i = 0; i < Z.length; i++) (by[Math.round((top - Z[i]) / 3)] ||= []).push(i);
  for (const c of rings) { // the points within 4.5 mm above and below each level
    if (c.h > from + 3 || c.h < hEnd - 1) continue; const k = Math.round((top - c.h) / 3), over = []; let sx = 0; const lo = [1e9, 1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9, -1e9];
    for (let d = -1; d <= 1; d++) for (const i of by[k + d] || []) { const x = X[i], y = Y[i], v = [x, y, (x + y) * Math.SQRT1_2, (x - y) * Math.SQRT1_2]; for (let a = 0; a < 4; a++) { if (v[a] < lo[a]) lo[a] = v[a]; if (v[a] > hi[a]) hi[a] = v[a]; } const p = x - c.mid[0], q = y - c.mid[1]; over.push(Math.sqrt(p * p + q * q) - c.r[sector(p, q)]); }
    if (over.length < 8) continue; for (let a = 0; a < 4; a++) sx += (hi[a] - lo[a]) / 4; over.sort((a, b) => a - b); lv.push({ off: Math.hypot((lo[0] + hi[0]) / 2 - c.mid[0], (lo[1] + hi[1]) / 2 - c.mid[1]), inner: c.mean, canal: sx / c.mean, fill: sx / c.outer, press: over[Math.floor(0.93 * (over.length - 1))], cortex: c.cortex });
  }
  const beyondScan = rings[rings.length - 1].h > hEnd + 4; if (lv.length < 2) return { fill: NaN, canal: NaN, press: NaN, off: NaN, tight: NaN, canalMm: NaN, cortex: NaN, beyondScan };
  const two = lv.slice(1).map((q, i) => ({ canal: (q.canal + lv[i].canal) / 2, fill: (q.fill + lv[i].fill) / 2, press: (q.press + lv[i].press) / 2, inner: q.inner })), most = two.reduce((m, q) => (q.press > m.press ? q : m)); // a single level is noise
  return { fill: Math.max(...two.map((q) => q.fill)), canal: Math.max(...two.map((q) => q.canal)), press: most.press, off: lv.reduce((m, q) => m + q.off, 0) / lv.length, tight: 1 + (2 * most.press) / most.inner, canalMm: median(lv.map((q) => q.inner)), cortex: median(lv.map((q) => q.cortex)), beyondScan };
}

/** Cancellous density of the metaphysis under the resection plane, the head and the tuberosities. */
export function humeralDensity(cx) {
  const an = cx.an.humerus, g = cx.seg.grid, hu = cx.seg.hu, core = (c, r, keep = () => true) => { const v = []; for (let x = -r; x <= r; x += 1.2) for (let y = -r; y <= r; y += 1.2) for (let z = -r; z <= r; z += 1.2) if (x * x + y * y + z * z <= r * r) { const p = [c[0] + x, c[1] + y, c[2] + z]; if (keep(p) && isHum(cx, p)) v.push(sample(g, hu, p)); } return v.length > 30 ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
  const inw = unit(sub(an.head.c, an.gtLat));
  return { head: core(an.head.c, an.head.r * 0.55), meta: core(madd(an.neck.c, an.neck.n, -9), 8), gt: core(madd(an.gtLat, inw, 8.5), 5), lt: core(madd(an.lt, unit(sub(an.neck.c, an.lt)), 6), 4) };
}

// ═══ the reduced joint ═══
const CARTILAGE = 1.5; // glenoid cartilage under the head, mm (assumed: a hemiarthroplasty needs some left)
/** Where the hemi head rests on the glenoid: first contact of a sphere of radius R along the face normal. */
export function hemiCentre(cx, R) {
  const g = cx.an.glenoid, S = cx.an.surfaces.scapula, P = S.positions; R += CARTILAGE; let t = -1e9; const c = g.faceCentre;
  for (let i = 0; i < P.length; i += 3) { const d = [P[i] - c[0], P[i + 1] - c[1], P[i + 2] - c[2]], h = dot(d, g.n), rho = len(madd(d, g.n, -h)); if (rho < 15 && h > -8 && h < 8) t = Math.max(t, h + Math.sqrt(Math.max(0, R * R - rho * rho))); }
  return madd(c, g.n, t > -1e8 ? t : R);
}

/** Centre of the humeral head in the healthy joint: on the pre-disease glenoid face, at the average height and depth found in healthy scans. */
export function nativeCentre(cx) {
  const g = cx.an.glenoid, r = cx.an.humerus.headPre ? cx.an.humerus.headPre.r : cx.an.humerus.head.r, up = unit(perpTo(g.up, g.pre.n)), on = madd(g.pre.c, up, dot(sub(g.faceCentre, g.pre.c), up));
  return madd(madd(on, g.pre.n, r + NATIVE_JOINT.gap), up, NATIVE_JOINT.up);
}
export const NATIVE_JOINT = { gap: -1.4, up: 1.3 };

export function evaluate(cx, plan) {
  const an = cx.an, hemi = plan.kind === 'hemi', h = placeHumerus(cx, plan), ge = hemi ? null : evalGlenoid(cx, plan);
  const C = hemi ? hemiCentre(cx, h.R) : ge.g.centre, Hc = an.humerus.head.c;
  // displacement of the arm compared with the scan, both with the humerus held as scanned
  // (and with the head where it sat before the disease: a head that has migrated upwards must not count as arm length)
  const move = sub(C, h.centre), T = move;
  const { L, U, A } = an.frame, F = an.fossa, Uf = unit(perpTo(U, F));
  const p2 = (p) => { const d = sub(p, an.glenoid.faceCentre); return [dot(d, L), dot(d, U)]; }, ang = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; return Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)), -1, 1)) * DEG; };
  // LSA and DSA on the plane of the scapula with the arm at SHARA 104 (arm vertical, average scapula)
  const Rn = poseAt(cx, plan, { ghAbd: 14 }), mv = (p) => add(mvec(Rn, sub(p, h.centre)), C), sgt = p2(an.glenoid.supTub), acr = p2(an.lm.ACL || an.lm.AL);
  // measured with the arm hanging beside an average scapula, so the position of the arm in the scanner has no influence
  const moveN = add(mvec(Rn, sub(Hc, h.centre)), sub(C, nativeCentre(cx)));
  const out = {
    h, ge, C, T, translate: T, lateralisation: dot(moveN, F), distalisation: -dot(moveN, Uf), anterior: dot(moveN, A), scanMove: { lateral: dot(move, F), distal: -dot(move, Uf) },
    lsa: ang(sgt, acr, p2(mv(an.humerus.gtLat))), dsa: ang(acr, sgt, p2(mv(an.humerus.gtTop))),
    stem: stemFit(cx, h), breach: stemBreach(cx, h), rmove: { gtLat: mv(an.humerus.gtLat), gtTop: mv(an.humerus.gtTop) },
    glenLateral: ge ? ge.lateralFace : null, sizeMatch: hemi || Math.abs(2 * ge.g.R - 2 * h.R) < 0.1,
  };
  if (hemi) {
    const nat = an.humerus.headPre && an.humerus.headPre.rms < 1.5 ? an.humerus.headPre : an.humerus.head, dv = sub(h.centre, nat.c);
    out.hemi = { corDev: len(dv), corMed: dot(dv, h.m), corUp: dot(dv, h.shaft), nativeR: nat.r, nativeC: nat.c, headDiff: 2 * h.R - 2 * nat.r, aboveGT: dot(sub(h.centre, an.humerus.gtTop), h.shaft) + h.R, headR: h.R };
    out.hemi.cover = cutOverhang(cx, h); out.hemi.proud = dot(dv, h.k) + h.R - nat.r;
  }
  out.tension = tuberosityGap(cx, out);
  return out;
}

/** Edge of the native bone on the cut, seen from the middle of the anatomic neck: 36 radii (mm). Osteophytes do not count: no farther than the native articular sphere reaches there. */
function cutEdge(cx, h) {
  const key = `${h.k.map((v) => v.toFixed(3))}|${h.cutPoint.map((v) => v.toFixed(1))}`; cx.cutEdge ||= new Map(); if (cx.cutEdge.has(key)) return cx.cutEdge.get(key); const an = cx.an.humerus, nat = an.headPre && an.headPre.rms < 1.5 ? an.headPre : an.head, c = madd(h.cutPoint, h.k, -1), n = sub(nat.c, c), z = dot(n, h.k), rc = Math.sqrt(Math.max(0, (nat.r + 1) ** 2 - z * z)), nx = dot(n, h.e), ny = dot(n, h.w), out = [];
  for (let j = 0; j < 36; j++) { const a = (2 * Math.PI * j) / 36, x = Math.cos(a), y = Math.sin(a), d = add(mul(h.e, x), mul(h.w, y)); let r = 0; for (let q = 6; q < 36; q += 0.5) if (isHum(cx, madd(c, d, q))) r = q; const b = nx * x + ny * y, g = b * b - (nx * nx + ny * ny - rc * rc); out.push(rc && g > 0 ? Math.min(r, b + Math.sqrt(g)) : r); }
  const sm = out.map((_, j) => median([out[(j + 35) % 36], out[j], out[(j + 1) % 36]])); if (cx.cutEdge.size > 300) cx.cutEdge.clear(); cx.cutEdge.set(key, sm); return sm;
}
/** How far the head edge overhangs or falls short of the cut bone: mean and extreme (mm, + overhang), with the place of the largest overhang. */
export function cutOverhang(cx, h) {
  const edge = cutEdge(cx, h), off = sub(h.q, h.cutPoint), x0 = dot(off, h.e), y0 = dot(off, h.w), R = h.headD / 2; let max = -99, at = 0, sum = 0, out = 0;
  edge.forEach((r, j) => { const a = (2 * Math.PI * j) / 36, b = x0 * Math.cos(a) + y0 * Math.sin(a), v = b + Math.sqrt(Math.max(0, b * b - (x0 * x0 + y0 * y0 - R * R))) - r; sum += v; if (v > 0) out += v; if (v > max) { max = v; at = j * 10; } });
  const A = at * RAD, d = add(mul(h.e, Math.cos(A)), mul(h.w, Math.sin(A))), side = at < 45 || at >= 315 ? 'medial' : at < 135 ? 'posterior' : at < 225 ? 'lateral' : 'anterior'; return { max, maxAt: at, mean: sum / 36, out: out / 36, side, p: madd(h.cutPoint, d, edge[at / 10] + Math.max(0, max)), dir: d };
}
/** Closest approach of the greater tuberosity to the acromion with the arm at the side. */
function tuberosityGap(cx, ev) { const c = cx.an.acromion.centre, p = ev.rmove.gtTop; return { acromion: dist(c, p) }; }

/** Rotation that takes the scanned humerus to a standard position: shaft in the scapular plane at a glenohumeral abduction,
 *  turned so that the native head faces the glenoid, as on a true AP radiograph. The arm position in the scanner drops out. */
export function poseAt(cx, plan, { ghAbd }) {
  const an = cx.an, h = an.humerus, F = an.fossa, Uf = unit(perpTo(an.frame.U, F)), g = ghAbd * RAD;
  const a1 = add(mul(Uf, Math.cos(g)), mul(F, -Math.sin(g))), m1 = unit(perpTo(mul(F, -1), a1)); // proximal: abducting tips it medially
  return mmul(colsOf(m1, cross(a1, m1), a1), transpose(colsOf(h.headDir, cross(h.axis, h.headDir), h.axis)));
}

// ═══ automatic plan ═══
export function autoPlan(cx, presetId, prefs = {}) {
  const pre = PRESETS.find((p) => p.id === presetId) || PRESETS[0], an = cx.an, base = { v: 1, preset: pre.id, kind: pre.tag, nativeRetro: prefs.nativeRetro ?? (cx.version ? clamp(cx.version.deg, -5, 65) : NATIVE_RETRO) };
  if (pre.tag === 'hemi') return autoHemi(cx, { ...base, hum: { sys: pre.humerus } });
  const Gs = sysG(pre.glenoid), Hs = sysH(pre.humerus), g = an.glenoid;
  // the smaller ball unless a larger one is asked for (prefs.ball; see sizeBall in case.js); SMR and PRIMA: larger balls are the polyethylene ones, 40 and 44, on a metal liner
  const size = prefs.ball || (g.height < 31 ? 34 : 36), poly = size > 38 && Gs.spheres.some((s) => s.poly), wantD = poly ? (size > 41 ? 44 : 40) : size;
  const liners = new Set(Hs.inserts.filter((i) => Boolean(i.metal) === poly).map((i) => val(i.d)).filter((d) => poly || trayTakes(byId(Hs.trays, Hs.defaults.tray), d)));
  const own = (plate) => Gs.spheres.filter((s) => liners.has(val(s.d)) && Boolean(s.poly) === poly && fits(plate, s)), pick = (plate) => { const fit = own(plate), pool = fit.length ? fit : Gs.spheres; return [...pool].sort((a, b) => Math.abs(val(a.d) - wantD) - Math.abs(val(b.d) - wantD) || val(a.cor) - val(b.cor) || val(a.ecc) - val(b.ecc)); }, S0 = pick(byId(Gs.baseplates, Gs.defaults.baseplate))[0];
  const plan = { ...base, glen: { sys: Gs.key, plate: Gs.defaults.baseplate, sphere: S0.id, version: 0, tilt: 0, roll: 0, ap: 0, si: 0, depth: 0, augDir: 0, post: null, central: null, screws: {}, eccRoll: 0 }, hum: {} };
  // every plate in its best place; the one that needs least reaming and correction, on the most bone
  const V = clamp(g.inferiorVersion, -10, 2), I = clamp(g.inferiorIncl, -10, 0);
  let best = null;
  const plates = Gs.baseplates.filter((b) => (!prefs.plate || b.id === prefs.plate) && (val(b.d) || val(b.w)) / 2 <= g.width / 2 + 2.5 && (val(b.d) || val(b.h)) <= g.height + 2 && !(b.lat && val(b.lat) > 3.5) && !b.special), some = plates.length ? plates : [prefs.plate ? byId(Gs.baseplates, prefs.plate) : Gs.baseplates[0]];
  const miss = (b) => (own(b).length ? Math.abs(val(pick(b)[0].d) - wantD) : 99), least = Math.min(...some.map(miss)), list = some.filter((b) => miss(b) <= least + 3); // a plate that only takes balls of another size is no choice
  const maxD = Math.max(...list.map((b) => val(b.d) || val(b.h)));
  for (const pl of list) {
    const r = (val(pl.d) || val(pl.h)) / 2, aug = pl.wedge ? val(pl.wedge.deg) : 0; if (aug && !prefs.plate && Math.hypot(I - g.inferiorIncl, V - g.inferiorVersion) < aug * 0.55) continue; // little to correct: no augment
    const f = placeBoth(cx, plan, pl.id, sameBalls(pick(pl))), cost = f.cost + (aug ? 4 : 0) + 1.5 * (maxD - 2 * r) + (r > g.width / 2 + 1 ? 6 : 0) + (pl.lat ? 0.5 * val(pl.lat) : 0);
    if (!best || cost < best.cost) best = { cost, glen: f.glen };
  }
  plan.glen = best.glen;
  finishGlenoid(cx, plan);
  autoHumerus(cx, plan, Hs);
  return plan;
}

/** The rest of the glenoid side once the plate is in place: overhang, post, central and peripheral screws. */
function finishGlenoid(cx, plan) {
  const Gs = sysG(plan.glen.sys), over = () => evalGlenoid(cx, plan).overhang;
  for (let k = 0; k < 8 && over() < CLEAR; k++) plan.glen.si -= 0.5;
  // central fixation: longest post that stays inside bone
  const plate = byId(Gs.baseplates, plan.glen.plate), opts = (plate.post.lOptions || [plate.post.l]).map(val).filter((l) => !plate.post.screwMax || l <= plate.post.screwMax);
  plan.glen.post = opts[0]; for (const l of opts) { plan.glen.post = l; const p = evalGlenoid(cx, plan).post; if (!p || p.inside < 0.97) { plan.glen.post = opts[Math.max(0, opts.indexOf(l) - 1)]; break; } }
  const cl = centralLengths(Gs, plate, plan.glen.post); if (cl.length) { let pick = cl[0]; for (const l of cl) { plan.glen.central = l; const c = evalGlenoid(cx, plan).central; if (c.inside * l < l - 3) break; pick = l; } plan.glen.central = pick; }
  plan.glen.screws = aimScrews(cx, plan);
}
/** Change to another baseplate, put where it fits best. Sphere and humeral side stay. */
export function refitPlate(cx, plan, plateId = plan.glen.plate) {
  const Gs = sysG(plan.glen.sys), Hs = sysH(plan.hum.sys), pl = byId(Gs.baseplates, plateId), old = byId(Gs.spheres, plan.glen.sphere), liners = new Set(Hs.inserts.map((i) => val(i.d)));
  if (!fits(pl, old)) { // this plate takes other glenospheres: the one nearest to the old
    const s = Gs.spheres.filter((x) => fits(pl, x) && liners.has(val(x.d))).sort((a, b) => Math.abs(val(a.d) - val(old.d)) - Math.abs(val(b.d) - val(old.d)) || (Boolean(a.poly) !== Boolean(old.poly)) - (Boolean(b.poly) !== Boolean(old.poly)) || Math.abs(val(a.cor) - val(old.cor)) - Math.abs(val(b.cor) - val(old.cor)))[0]; if (s) { plan.glen.sphere = s.id; linerSet(plan, Hs, val(s.d)); }
  }
  plan.glen = placeBoth(cx, plan, plateId, [byId(Gs.spheres, plan.glen.sphere)]).glen;
  finishGlenoid(cx, plan); return plan;
}

/** Least distance (mm) by which the ball must reach below the lower rim of the glenoid, against notching. */
export const CLEAR = 3;
/** Lateralisation on the glenoid side (mm) that automatic plans aim for: at least this, and no more than needed. */
export const LATERAL = 4;
/** Balls of the same size and material as the first of the list. */
const sameBalls = (list) => list.filter((s) => val(s.d) === val(list[0].d) && Boolean(s.poly) === Boolean(list[0].poly));
/** Plate and ball together. The plate goes where the bone is best, from flush with the lower rim to 4 mm above it; the clearance below comes from that position, from an eccentric ball, or from both.
 *  Of balls of one size, the least lateral one that gives LATERAL mm. */
export function placeBoth(cx, plan, plateId, balls) {
  const an = cx.an, rim = madd(an.glenoid.faceCentre, an.glenoid.up, an.glenoid.infEdge); let best = null;
  let low = null; for (const rise of [0, 1.5, 3, 4]) {
    if (rise && low.cost < 1.2 + 0.3 * rise) break; // hardly anything to gain from a higher place
    const f = placePlate(cx, plan, plateId, rise, low && low.glen); low ||= f; if (best && f.cost > best.cost + 3) continue; const hu = seating(cx, placeGlenoid(cx, { ...plan, glen: f.glen })).hu, bone = f.cost - 0.01 * clamp(Number.isFinite(hu) ? hu : 0, -100, 600); // 100 HU denser bone counts as much as 0.25 ml less reaming
    for (const s of balls) { // a small shortfall of clearance costs little here: finishGlenoid makes it up with a slightly lower plate
      const glen = { ...f.glen, sphere: s.id }, q = placeGlenoid(cx, { ...plan, glen }), over = dot(sub(rim, madd(q.centre, q.u, -q.R)), an.frame.U);
      const l = q.cor + q.lat, side = 1.2 * Math.max(0, LATERAL - 0.05 - l) + 0.4 * Math.max(0, l - LATERAL);
      const cost = bone + 0.3 * rise + (val(s.ecc) > 0 ? 0.5 : 0) + side + 1.5 * Math.max(0, CLEAR - over) + 5 * Math.max(0, CLEAR - 1.5 - over) + 0.2 * Math.max(0, over - 6); if (!best || cost < best.cost) best = { cost, glen, over, rise };
    }
  }
  return best;
}
const PLACE = { pts: discPts(1, 5).map(([x, y, a]) => [x, y, (a * 2 * Math.PI) / 5]), top: 16, low: -14 };
/** Best place of one baseplate on this glenoid: version, tilt, direction of the augment, front/back and depth. The lower edge lies flush with the lower rim.
 *  Costs, in points: bone reamed (4 per ml, 2.2 per mm beyond 3 mm), back without bone (0.6 per % below 88, 0.1 above), distance from neutral, post outside bone. */
export function placePlate(cx, plan, plateId, rise = 0, seed = null) {
  const Gs = sysG(plan.glen.sys), pl = byId(Gs.baseplates, plateId), g = cx.an.glenoid, w = pl.wedge, r = (val(pl.d) || val(pl.h)) / 2, half = (x) => Math.round(x * 2) / 2;
  const si = half(g.infEdge + r - 0.5 - g.circle.c[1]) + rise, dirs = !w ? [0] : w.dir != null ? [w.dir] : Array.from({ length: 24 }, (_, i) => (i > 12 ? i - 24 : i) * 15), backs = dirs.map((d) => backSurface(pl, d));
  const opts = (pl.post.lOptions || [pl.post.l]).map(val), base = { ...plan.glen, plate: pl.id, si, roll: 0, depth: 0, augDir: 0, post: opts[0] }, tried = new Map(), found = [];
  const beds = (cx.beds = cx.beds || new Map()), size = `${val(pl.d) || `${val(pl.w)}x${val(pl.h)}`}|${pl.shape || ''}|${si}`; if (beds.size > 4000) beds.clear(); // plates of one size share the measurement
  const bed = (V, I, ap) => {
    const id = `${size}|${V},${I},${ap}`; let pts = beds.get(id); if (pts) return pts; const q = placeGlenoid(cx, { ...plan, glen: { ...base, version: V, tilt: I, ap } });
    pts = PLACE.pts.map(([x, y, a]) => { const e = q.edge(x, y) - 0.4, X = x * e, Y = y * e, on = (z) => isScap(cx, glenPoint(q, X, Y, z)); let z = PLACE.top; while (z > PLACE.low && !(on(z) && on(z - 1.2))) z -= 1; if (z <= PLACE.low) return [X, Y, a * e * e, -99]; return [X, Y, a * e * e, on(z + 0.5) ? z + 0.5 : z]; });
    beds.set(id, pts); return pts;
  };
  const bins = new Uint16Array(64); let near = null;
  const turn = (V, I, ap) => { // height of the bone over every point of the plate for this direction of the plate
    V = clamp(V, -10, 3); I = clamp(I, -10, 0); const id = `${V},${I},${ap}`; if (tried.has(id)) return; tried.set(id, 1);
    const pts = bed(V, I, ap);
    const tilt = 0.15 * Math.abs(V) + 0.12 * Math.abs(I + 2); let all = 0; for (const p of pts) all += p[2];
    for (let k = 0; k < dirs.length; k++) {
      if (dirs.length > 1 && (near == null ? k % 3 : Math.abs(((dirs[k] - near + 540) % 360) - 180) > 30)) continue; // all round in steps of 45 degrees first, then close to the best
      const B = pts.map((p) => p[3] - backs[k](p[0], p[1])); let last = Infinity, one = null;
      for (let D = -6; D <= 10; D += 0.5) {
        let on = 0, vol = 0, n = 0; bins.fill(0); for (let i = 0; i < pts.length; i++) { const t = B[i] + D; if (t > -0.6) on += pts[i][2]; if (t > 0) { vol += t * pts[i][2]; n++; bins[Math.min(63, (t * 2) | 0)]++; } } if (!n) continue;
        let q = 63; for (let m = 0; q > 0 && (m += bins[q]) <= 0.05 * n; ) q--; const pct = (100 * on) / all, c = tilt + 0.4 * Math.abs(ap) + 0.6 * Math.max(0, 88 - pct) + 0.1 * (100 - pct) + (4 * vol) / 1000 + 2.2 * Math.max(0, q / 2 + 0.25 - 3) + 0.3 * Math.max(0, -D);
        if (!one || c < one.c) one = { c, V, I, ap, D, dir: dirs[k] }; if (c > last + 12) break; last = Math.min(last, c);
      }
      if (one) found.push(one);
    }
  };
  const top = (n) => found.sort((a, b) => a.c - b.c).slice(0, n);
  if (seed) { near = seed.augDir; turn(seed.version, seed.tilt, seed.ap); } else for (const V of [-9, -5, -1, 3]) for (const I of [-9, -5, -1]) turn(V, I, 0); // a raised plate starts from the best position of the low one
  for (const h of [2, 1]) for (const b of top(1)) if ((near = b.dir) != null) for (const v of [-h, 0, h]) for (const i of [-h, 0, h]) for (const p of [-h, 0, h]) turn(b.V + v, b.I + i, clamp(b.ap + p, -3, 3));
  let best = null; for (const b of top(8)) { const glen = { ...base, version: b.V, tilt: b.I, ap: b.ap, depth: b.D, augDir: b.dir }, q = placeGlenoid(cx, { ...plan, glen }), held = q.post.l ? Math.min(...q.postAt.map(([x, y]) => bonePath(cx, glenPoint(q, x, y, q.back(x, y) - 1), mul(q.n, -1), q.post.l - 1).inside)) / Math.max(1, q.post.l - 1) : 1, c = b.c + 12 * Math.max(0, 0.98 - held); if (!best || c < best.cost) best = { cost: c, glen }; }
  return best;
}

/** Stem size from the canal, face, and the thinnest construct that restores tension. */
export function autoHumerus(cx, plan, Hs) {
  const ball = byId(sysG(plan.glen.sys).spheres, plan.glen.sphere), D = val(ball.d), def = Hs.defaults;
  const ins = Hs.inserts.filter((i) => val(i.d) === D && !i.constrained && !i.special && pairs(ball, i));
  plan.hum = { sys: Hs.key, stem: def.stem, tray: def.tray, insert: (ins[0] || byId(Hs.inserts, def.insert)).id, face: def.face, retro: 20, varus: 0, flex: 0, cut: 0, ml: 0, ap: 0, trayDir: 0, spacer: 0 };
  plan.hum.tray = trayFor(Hs, def.tray, D, ball.poly);
  if (Hs.stems) fitStem(cx, plan, Hs);
  linerSet(plan, Hs, D);
  centreTray(cx, plan, Hs);
  // thinnest first; thicker only while the arm would be shortened
  const opts = []; for (const t of Hs.trays.filter((x) => trayTakes(x, D, ball.poly) && !x.special && !x.only && val(x.d) === val(byId(Hs.trays, plan.hum.tray).d) && !x.inlay === !byId(Hs.trays, plan.hum.tray).inlay && (x.dir ?? 0) === (byId(Hs.trays, plan.hum.tray).dir ?? 0) && Math.abs((val(x.ecc) || 0) - (val(byId(Hs.trays, plan.hum.tray).ecc) || 0)) < 0.01)) for (const i of insertsFor(plan, Hs, D)) opts.push({ t: t.id, i: i.id, h: (val(t.h) || 0) + val(i.h) });
  opts.sort((a, b) => a.h - b.h);
  for (const o of opts) { plan.hum.tray = o.t; plan.hum.insert = o.i; if (evaluate(cx, plan).distalisation >= 8) break; if (o === opts[opts.length - 1]) { plan.hum.tray = opts[0].t; plan.hum.insert = opts[0].i; } }
  // still too long with the thinnest construct: cut lower, but only as far as needed
  const fitLiner = () => { const l = insertsFor(plan, Hs, D), now = byId(Hs.inserts, plan.hum.insert); if (l.length && !l.includes(now)) plan.hum.insert = l.reduce((m, i) => (Math.abs(val(i.h) - val(now.h)) < Math.abs(val(m.h) - val(now.h)) ? i : m)).id; }; // another stem size may take other liners
  const settle = (cut) => { plan.hum.cut = cut; if (!Hs.stems) return 0; fitStem(cx, plan, Hs); fitLiner(); centreTray(cx, plan, Hs); const b = stemBreach(cx, placeHumerus(cx, plan)); return b ? b.mm : 0; }; // the stem sits deeper now
  const h0 = placeHumerus(cx, plan), per = 1 / Math.max(0.5, dot(h0.k, h0.axis)), low = lowestCut(cx, plan); // the stem sinks along the shaft: 1.4 mm for each mm of a 135 degree cut
  for (let k = 0; k < 4; k++) { const over = evaluate(cx, plan).distalisation - LONG_ARM; if (over <= 0 || -plan.hum.cut >= low) break; settle(Math.max(-low, plan.hum.cut - Math.ceil((2 * over) / per) / 2)); }
  let cut = plan.hum.cut;
  if (cut < -LOW_CUT) { const ok = Math.max(1.5, settle(-LOW_CUT) + 1); while (settle(cut) > ok && cut < -LOW_CUT) cut = Math.min(-LOW_CUT, cut + 1); } // not so deep that the wide part of the stem leaves the bone
  // still through the bone in its best place: the bone is wider a little lower down
  if (Hs.stems) {
    const out = () => { const b = stemBreach(cx, placeHumerus(cx, plan)); return b ? b.mm : 0; }; let best = { c: out(), hum: { ...plan.hum } };
    if (best.c >= 1) { const from = plan.hum.cut; for (const d of [1, 2, 3]) { if (d - from > low || best.c < 1) break; const c = settle(from - d) + 0.3 * d; if (c < best.c - 0.1 && evaluate(cx, plan).distalisation >= 8) best = { c, hum: { ...plan.hum } }; } plan.hum = best.hum; }
  }
  return plan;
}
/** Distance of the tray's middle from the middle of the cut bone (mm). */
export function trayOff(cx, h) { const m = cutMiddle(cx, h), d = sub(h.q, h.cutPoint); return Math.hypot(dot(d, h.e) - m[0], dot(d, h.w) - m[1]); }
/** Another cut height (mm above the anatomic neck; negative: lower) with the stem, liner and tray fitted to it again. */
export function recut(cx, plan, cut) {
  const Hs = sysH(plan.hum.sys), was = plan.hum, D = val(byId(sysG(plan.glen.sys).spheres, plan.glen.sphere).d); plan.hum = { ...was, cut }; if (!Hs.stems) return plan;
  fitStem(cx, plan, Hs, byId(Hs.stems, was.stem)); const l = insertsFor(plan, Hs, D), now = byId(Hs.inserts, was.insert); if (l.length && !l.includes(now)) plan.hum.insert = l.reduce((m, i) => (Math.abs(val(i.h) - val(now.h)) < Math.abs(val(m.h) - val(now.h)) ? i : m)).id; centreTray(cx, plan, Hs); return plan;
}
/** The plate `rise` mm above the lower rim, in its best place there. */
export function raisePlate(cx, plan, rise) { const f = placePlate(cx, plan, plan.glen.plate, rise, plan.glen); plan.glen = { ...plan.glen, ...f.glen, post: plan.glen.post, central: plan.glen.central, screws: plan.glen.screws }; return plan; }
export function plateRise(cx, plan) { const g = cx.an.glenoid, pl = byId(sysG(plan.glen.sys).baseplates, plan.glen.plate), r = (val(pl.d) || val(pl.h)) / 2; return plan.glen.si - Math.round((g.infEdge + r - 0.5 - g.circle.c[1]) * 2) / 2; }
export { finishGlenoid, linerSet, fitStem };
/** Automatic cuts below the anatomic neck (mm): up to 5, and to 8 as far as the middle of the lesser tuberosity, so that the lower half of the subscapularis keeps its bone.
 *  5 is always allowed because the landmark is not exact: the two sides of a person gave limits up to 5 mm apart. */
const LONG_ARM = 24, LOW_CUT = 3;
export function lowestCut(cx, plan) { const h = placeHumerus(cx, withHum(plan, { cut: 0 })); return clamp(Math.floor(2 * dot(sub(h.cutPoint, cx.an.humerus.lt), h.k)) / 2, 5, 8); }
/** Middle of the cut surface of the bone, from the point `h.cutPoint`: along e and w (mm). */
function cutMiddle(cx, h) { const c = madd(h.cutPoint, h.k, -1.5); return cutCentre((i, j) => isHum(cx, add(c, add(mul(h.e, i), mul(h.w, j)))), 34, 2) || [0, 0]; }
/** Eccentric trays that can be turned freely: the offset and direction that bring the tray over the middle of the cut bone. */
export function centreTray(cx, plan, Hs) {
  const now = byId(Hs.trays, plan.hum.tray), list = Hs.trays.filter((t) => t.dir == null && (t === now || (!t.special && !t.only)) && !t.inlay === !now.inlay && Math.abs(val(t.h) - val(now.h)) < 0.1 && val(t.d) === val(now.d)); if (now.dir != null || !list.some((t) => val(t.ecc) > 0)) return;
  const h0 = placeHumerus(cx, withHum(plan, { tray: list.find((t) => !val(t.ecc)) ? list.find((t) => !val(t.ecc)).id : now.id, trayDir: 0 })), m = cutMiddle(cx, h0), d = sub(h0.seat, h0.cutPoint), s = [dot(d, h0.e), dot(d, h0.w)]; let best = null;
  for (const t of list) { const ec = val(t.ecc) || 0; for (let a = 0; a < 360; a += ec ? 15 : 360) { const c = Math.hypot(s[0] + ec * Math.cos(a * RAD) - m[0], s[1] + ec * Math.sin(a * RAD) - m[1]) + 0.2 * ec; if (!best || c < best.c) best = { c, id: t.id, a }; } }
  plan.hum.tray = best.id; plan.hum.trayDir = best.a;
}
/** Liners of a sphere size that fit the chosen stem (size groups such as "1/2", "S"/"L" and the face angle). */
export function insertsFor(plan, Hs, D, constrained = false) {
  const st = Hs.stems ? byId(Hs.stems, plan.hum.stem) : null, ball = plan.glen && byId(sysG(plan.glen.sys).spheres, plan.glen.sphere), tray = byId(Hs.trays, plan.hum.tray), all = Hs.inserts.filter((i) => val(i.d) === D && Boolean(i.constrained) === constrained && !i.special && pairs(ball, i) && (!tray || !tray.only || tray.only(i)));
  const same = all.filter((i) => !i.meta || !st || !st.meta || i.meta === st.meta), off = (i) => (i.angle == null ? 0 : Math.abs((st && st.angle ? val(st.angle) : val(Hs.cutDeg)) + val(i.angle) - 145)), least = Math.min(...(same.length ? same : all).map(off)), good = (same.length ? same : all).filter((i) => off(i) <= least + 0.1); // angled inserts: 145 degrees in all
  return good.sort((a, b) => val(a.h) - val(b.h));
}
/** Keeps the neck angle only if it exists for this sphere and stem. */
export function faceSet(plan, Hs) { const f = byId(Hs.faceDeg, plan.hum.face), D = val(byId(sysG(plan.glen.sys).spheres, plan.glen.sphere).d), st = Hs.stems && byId(Hs.stems, plan.hum.stem); if (!faceFits(f, D, st)) plan.hum.face = (Hs.faceDeg.find((x) => faceFits(x, D, st)) || f).id; }
function linerSet(plan, Hs, D) { faceSet(plan, Hs); plan.hum.tray = trayFor(Hs, plan.hum.tray, D, byId(sysG(plan.glen.sys).spheres, plan.glen.sphere).poly); const l = insertsFor(plan, Hs, D); if (l.length && !l.some((i) => i.id === plan.hum.insert)) plan.hum.insert = l[0].id; }

/** Sizes to choose from. Asked for a better size of `like`: its own family. Automatic: the families of uncemented stems for the canal, shortest first, never stemless; systems for fractures keep their usual length. */
function stemChoice(sys, like = null) {
  const def = byId(sys.stems, (sys.defaults || {}).stem), a0 = (like && like.angle) || def.angle, angle = (s) => s.angle == null || a0 == null || val(s.angle) === val(a0);
  if (like) { const own = sys.stems.filter((s) => s.variant === like.variant && s.cemented === like.cemented && angle(s) && (s.variant !== 'long' && s.variant !== 'fracture' || val(s.len) === val(like.len))); return { def, families: [own.length ? own : [like]] }; }
  const st = sys.stems.filter((s) => !s.cemented && !['fracture', 'long', 'revision', 'stemless', 'mono', 'small', 'small-short'].includes(s.variant) && angle(s)), by = {}; for (const s of st) (by[s.variant] ||= []).push(s);
  const mid = (l) => l.map((s) => val(s.len)).sort((a, b) => a - b)[l.length >> 1], fam = Object.values(by).sort((a, b) => mid(a) - mid(b));
  return { def, families: sys.forFracture ? [st.filter((s) => s.variant === def.variant)] : fam.length ? fam : [sys.stems] };
}
const withHum = (plan, x) => ({ ...plan, hum: { ...plan.hum, ...x } });
// What makes a stem a good one, in points; one size is worth 0.07 to 0.1.
/** Snug in the canal at the level it fills most, without exceeding a stem-to-bone filling ratio of about 0.7. */
const SNUG = 0.92, sizeCost = (f) => (f.canal < SNUG ? 1.3 * (SNUG - f.canal) : 2.5 * (f.canal - SNUG)) + 5 * Math.max(0, f.fill - 0.7);
/** Pressing into the inner cortex (up to half a millimetre is what a reamer or broach takes), and lying beside the middle of the canal. */
const bite = (f) => 0.6 * Math.max(0, ((f && f.press) || 0) - 0.4), aside = (f) => ASIDE * Math.max(0, ((f && f.off) || 0) - 1), pressCost = (f) => bite(f) + aside(f);
const RIM = 0.5, OFF = 0.03, ASIDE = 0.06, TILT = 0.02;
/** How the component lies in the bone below the cut. out: it should stay half a millimetre inside; off: how far its upper part is from the middle of the bone there (e, w). */
export function lie(cx, h, quick = 1) {
  const B = boneLeft(cx, h), [kx, ky, kz] = h.k, [ex, ey, ez] = h.e, [wx, wy, wz] = h.w, [qx, qy, qz] = h.cutPoint; let max = 0, out = 0, n = 0, x0 = 99, x1 = -99, y0 = 99, y1 = -99;
  skinEach(h, (px, py, pz) => {
    const X = px - qx, Y = py - qy, Z = pz - qz, dep = -(X * kx + Y * ky + Z * kz); if (dep < UNDER) return; const d = B.at(px, py, pz); if (d == null) return; n++; if (d > -RIM) { out++; if (d > max) max = d; }
    if (dep < 7) { const x = X * ex + Y * ey + Z * ez, y = X * wx + Y * wy + Z * wz; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }, { every: quick });
  const m = [2, 4, 6].map(B.mid).filter(Boolean), mid = m.length ? [m.reduce((s, q) => s + q[0], 0) / m.length, m.reduce((s, q) => s + q[1], 0) / m.length] : null, off = mid && x1 > x0 ? [(x0 + x1) / 2 - mid[0], (y0 + y1) / 2 - mid[1]] : [0, 0];
  return { max, share: n ? out / n : 0, off };
}
/** Leaving the bone (a millimetre costs more than one size smaller), lying off its middle, and tilt. */
const lieCost = (cx, h, hum, quick = 1) => { const L = lie(cx, h, quick); return 0.15 * L.max + 1.5 * L.share + OFF * Math.max(0, Math.hypot(L.off[0], L.off[1]) - 1) + TILT * Math.hypot(hum.varus || 0, hum.flex || 0); };

/** Best size for a stem that stays where it is. */
export function bestStem(cx, plan, sys) {
  const { def, families: [list] } = stemChoice(sys, sys.stems.find((s) => s.id === plan.hum.stem)); let best = null;
  for (const s of list) { const h = placeHumerus(cx, withHum(plan, { stem: s.id })), f = stemFit(cx, h); if (!f || !Number.isFinite(f.fill)) continue; const c = sizeCost(f) + pressCost(f) + lieCost(cx, h, plan.hum); if (!best || c < best.c) best = { c, id: s.id }; }
  return best ? best.id : plan.hum.stem || def.id;
}

/** Size, place and a small tilt together. The canal is not centred on the shaft axis and the metaphysis lies behind and medial to it, so the stem may move
 *  up to REACH and tilt up to LEAN; every size is settled in the bone, apart from those that cannot be better than the best one so far. */
const REACH = 6, LEAN = 3, QUICK = 3; // of the points of the surface, every third one while searching
function fitStem(cx, plan, sys) {
  const { def, families } = stemChoice(sys), cups = ((byId(sys.trays || [{}], plan.hum.tray) || {}).cup && sys.trays.filter((t) => t.cup && !t.special)) || []; Object.assign(plan.hum, { ml: 0, ap: 0, varus: 0, flex: 0 });
  if (cups.length) plan.hum.tray = cups.find((t) => !val(t.ecc)).id; let chosen = null, from = { ml: 0, ap: 1.5, varus: 0, flex: 0 };
  /** Best place of one size (with one cup): steps along each direction while they help. */
  const settle = (id, base, start, tray = plan.hum.tray) => {
    const seen = new Map(), cost = (x) => { const key = `${x.ml}|${x.ap}|${x.varus}|${x.flex}`; if (seen.has(key)) return seen.get(key); const h = placeHumerus(cx, withHum(plan, { stem: id, tray, ...x })), f = h.stem && stemFit(cx, h, QUICK), c = h.stem ? (f && Number.isFinite(f.fill) ? sizeCost(f) : base) + pressCost(f) + lieCost(cx, h, x, QUICK) : NaN; seen.set(key, c); return c; }; // the size is judged where the stem lies, not where it started
    let at = start, c = cost(at); if (!Number.isFinite(c)) return { c }; for (const ap of [0, 2, 4]) for (const ml of [-4, -2, 0, 2, 4]) { const x = { ml, ap, varus: 0, flex: 0 }, v = cost(x); if (v < c - 1e-6) { c = v; at = x; } }
    for (const step of [2, 1, 0.5]) for (let better = true; better;) { better = false; for (const m of MOVES) for (const s of [step, -step]) { const x = { ...at }; let ok = true; for (const k in m) { x[k] += s * m[k]; if (Math.abs(x[k]) > (k === 'ml' || k === 'ap' ? REACH : LEAN)) ok = false; } if (!ok) continue; const v = cost(x); if (v < c - 1e-6) { c = v; at = x; better = true; } } }
    return { c, id, at, tray };
  };
  let ranked = []; for (const list of families) {
    let sizes = list.map((s) => { const f = stemFit(cx, placeHumerus(cx, withHum(plan, { stem: s.id }))); return { id: s.id, c: f && Number.isFinite(f.fill) ? sizeCost(f) : NaN }; }).filter((x) => x.c >= 0).sort((p, q) => p.c - q.c); if (!sizes.length) sizes = [{ id: list.includes(def) ? def.id : list[list.length >> 1].id, c: 0 }]; // too little shaft in the scan: only the place is chosen
    let best = null;
    for (const z of sizes) { if (best && z.c >= best.c + NEAR) break; const b = settle(z.id, z.c, from); if (!Number.isFinite(b.c)) return; if (!best || b.c < best.c) { best = b; from = b.at; } }
    if (best && (!chosen || best.c < chosen.c - LONGER)) { chosen = best; ranked = sizes; } if (chosen && chosen.c < LONGER) break; // the shortest family that fits
  }
  for (const t of cups) if (val(t.ecc)) for (const z of ranked) { if (z.c >= chosen.c - ODD) break; const b = settle(z.id, z.c, chosen.at, t.id); if (b.c < chosen.c - ODD) chosen = b; } // an offset cup where it lies clearly better
  Object.assign(plan.hum, { stem: chosen.id, ...(cups.length ? { tray: chosen.tray } : {}), ...chosen.at }); plan.hum.stem = bestStem(cx, plan, sys); // once more with every point of the surface
}
/** Steps of the search: one direction at a time, and the upper end alone (moved and tilted together, the tip staying in the middle of the canal). */
const MOVES = [{ ap: 1 }, { ml: 1 }, { flex: 1 }, { varus: 1 }, { ml: 1, varus: 0.5 }, { ml: 1, varus: -0.5 }, { ap: 1, flex: 0.5 }, { ap: 1, flex: -0.5 }];
/** Sizes this much worse (points) at the starting place are still tried: the canal is measured where the stem ends up. */
const NEAR = 0.08;
/** What an offset cup has to gain (points of the stem costs) over the standard one. */
const ODD = 0.05;
/** How much better (points of the stem costs) a longer family must fit to be taken instead of a shorter one. */
const LONGER = 0.6;

function autoHemi(cx, plan) {
  const Ps = sysP(plan.hum.sys), an = cx.an.humerus, nat = an.headPre && an.headPre.rms < 1.5 ? an.headPre : an.head;
  plan.hum = { sys: Ps.key, stem: Ps.stems ? (Ps.defaults.stem || Ps.stems[0].id) : null, head: Ps.heads[0].id, ecc: 0, eccDir: 0, retro: plan.nativeRetro, varus: 0, flex: 0, cut: 0, ml: 0, ap: 0, gap: 0 };
  const resurf = Ps.type === 'resurfacing';
  // closest neck angle to the native one, if the stem comes in several
  if (Ps.stems) { const ang = [...new Set(Ps.stems.map((s) => (s.angle ? val(s.angle) : null)).filter((x) => x != null))]; if (ang.length) { const a = ang.reduce((m, x) => (Math.abs(x - an.nsa) < Math.abs(m - an.nsa) ? x : m)); const s = Ps.stems.filter((q) => val(q.angle) === a && q.variant === byId(Ps.stems, plan.hum.stem).variant); if (s.length) { plan.hum.stem = s[0].id; fitStem(cx, plan, { ...Ps, stems: s, defaults: { stem: s[0].id } }); } } else fitStem(cx, plan, Ps); }
  const search = (hum, near = null) => { // head, offset and cut that bring the new centre closest to the native one
    let best = null; for (const hd of Ps.heads) { if (near && Math.abs(val(hd.d) - val(byId(Ps.heads, near.head).d)) > 2) continue; for (const ec of hd.ecc && hd.ecc.length ? hd.ecc.map(val) : [0]) for (let dir = 0; dir < 360; dir += ec ? 15 : 360) for (const cut of resurf ? [-1, 0, 1] : [-3, -2, -1, 0, 1, 2]) {
      const p = { ...plan, hum: { ...hum, head: hd.id, ecc: ec, eccDir: dir, cut } }, h = placeHumerus(cx, p), dv = sub(h.centre, nat.c), dev = len(dv), over = 2 * (h.R - nat.r), proud = dot(dv, h.k) + h.R - nat.r; if (best && 0.6 * dev + 0.35 * Math.abs(cut) > best.cost) continue;
      const lip = cutOverhang(cx, h), cost = 0.6 * dev + 1.5 * Math.max(0, dev - 2) + 0.9 * Math.max(0, over) + 0.3 * Math.max(0, -over - 2) + 0.9 * Math.max(0, proud) + 0.7 * Math.max(0, -proud - 0.5) + 0.9 * Math.max(0, lip.max - 0.5) + 2 * lip.out + 0.35 * Math.abs(cut); // the joint surface where it was, the centre within 2 mm, no overhang: a head a little too small does less harm than one too large
      if (!best || cost < best.cost) best = { cost, dev, hum: p.hum };
    } } return best;
  };
  let best = search(plan.hum);
  if (Ps.stems && best.cost > 1.2) { // the stem may lie a few degrees or millimetres off its best place in the canal for a better head, as long as it fits
    const fitOf = (hum) => { const h = placeHumerus(cx, { ...plan, hum }); const f = stemFit(cx, h, QUICK); return 6 * bite(f) + aside(f) + 6 * lieCost(cx, h, { varus: 0 }, QUICK); };
    for (const [tilt, move, sign] of [['flex', 'ap', 1], ['varus', 'ml', 1]]) { const own = best.hum, f0 = fitOf(own), from = best; for (const a of [-2, 0, 2]) for (const d of [-3, -1.5, 0, 1.5, 3]) { if (!a && !d) continue; const x = clamp((own[tilt] || 0) + sign * a, -4, 4), y = clamp((own[move] || 0) + d, -REACH, REACH), b = search({ ...own, [tilt]: x, [move]: y }, from.hum); b.cost += 0.15 * Math.abs(a) + 0.1 * Math.abs(d); if (b.cost < best.cost - 0.2) { b.cost += Math.max(0, fitOf(b.hum) - f0); if (b.cost < best.cost - 0.2) best = b; } } }
  }
  plan.hum = best.hum;
  return plan;
}
export { PRESETS, sysG, sysH, sysP, val, cupMouth };
