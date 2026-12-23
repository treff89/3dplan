// A synthetic shoulder without patient data: the mean scapula and humerus of the shape models in a normal joint relation,
// voxelised into the seg object buildCase() takes. Right-shoulder space (lateral -x, anterior -y, superior +z).
import { model } from '../src/shoulder/ssm.js';
import { fitSphere } from '../src/shoulder/anatomy.js';
import { SCAP, HUM } from '../src/shoulder/segment.js';
import { edtSquared } from '../src/core/morph.js';
import { add, sub, mul, dot, cross, unit, madd, perpTo, mvec, transpose, colsOf, fitPlane, mulberry32, gauss, RAD, DEG } from '../src/shoulder/vec.js';

const at3 = (P, i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
const centroid = (ps) => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length);
const MARGIN = 12;

/** Glenoid of the mean scapula, measured with the definitions of anatomy.js but on the model vertices themselves. */
function scapulaTruth() {
  const m = model('scapula'), P = (i) => at3(m.mean, i), G = m.sets.G.map(P), pl = fitPlane(G), all = Array.from({ length: m.n }, (_, i) => P(i));
  const c = centroid(G), n = dot(pl.n, sub(c, centroid(all))) < 0 ? mul(pl.n, -1) : pl.n;
  const TS = P(m.lm.TS), AI = P(m.lm.AI), L = unit(sub(c, TS));
  let A = unit(cross(sub(AI, TS), L)); if (A[1] > 0) A = mul(A, -1);
  let U = unit(cross(A, L)); if (dot(U, sub(TS, AI)) < 0) U = mul(U, -1);
  const q = m.sets.FL.map((i) => [dot(sub(P(i), TS), L), dot(sub(P(i), TS), U)]), mx = q.reduce((s, v) => s + v[0], 0) / q.length, my = q.reduce((s, v) => s + v[1], 0) / q.length;
  const slope = q.reduce((s, v) => s + (v[0] - mx) * (v[1] - my), 0) / q.reduce((s, v) => s + (v[0] - mx) ** 2, 0);
  // centre of the circle that fits the lower glenoid: half a width above the lower edge
  const up = unit(perpTo(U, n)), ant = unit(perpTo(A, n)), v = G.map((p) => dot(sub(p, c), up)), h = G.map((p) => dot(sub(p, c), ant));
  const centre = madd(madd(c, up, Math.min(...v) + (Math.max(...h) - Math.min(...h)) / 2), ant, (Math.max(...h) + Math.min(...h)) / 2);
  return { faceCentre: c, centre, n, L, A, U, version: Math.atan2(dot(n, A), dot(n, L)) * DEG, inclination: Math.atan2(dot(n, U), dot(n, L)) * DEG - Math.atan(slope) * DEG };
}

/** Close the distal cut of the humerus and run the shaft on by `len` mm along its axis (model z). */
function extendShaft(verts, faces, len) {
  const directed = new Set();
  for (let t = 0; t < faces.length; t += 3) for (let k = 0; k < 3; k++) directed.add(`${faces[t + k]},${faces[t + ((k + 1) % 3)]}`);
  const rim = [...directed].map((e) => e.split(',').map(Number)).filter(([a, b]) => !directed.has(`${b},${a}`));
  const V = [...verts], F = [...faces], low = new Map();
  const down = (i) => { if (!low.has(i)) { low.set(i, V.length); V.push([V[i][0], V[i][1], V[i][2] - len]); } return low.get(i); };
  for (const [a, b] of rim) { const c = down(a), d = down(b); F.push(b, a, c, b, c, d); }
  const tip = V.push(centroid(rim.map(([a]) => V[down(a)]))) - 1;
  for (const [a, b] of rim) F.push(tip, down(b), down(a));
  return { V, F };
}

/** Scanline parity along x. */
function voxelise(V, F, { dims: [nx, ny, nz], voxel, origin }) {
  const rows = Array.from({ length: ny * nz }, () => []), m = new Uint8Array(nx * ny * nz);
  // rays are nudged off the voxel centres so that none runs exactly through an edge or vertex
  const ry = (j) => origin[1] + j * voxel + 1.3e-4, rz = (k) => origin[2] + k * voxel + 2.7e-4;
  for (let t = 0; t < F.length; t += 3) {
    const [a, b, c] = [V[F[t]], V[F[t + 1]], V[F[t + 2]]], det = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]);
    if (!det) continue;
    const range = (ax, n) => [Math.max(0, Math.floor((Math.min(a[ax], b[ax], c[ax]) - origin[ax]) / voxel) - 1), Math.min(n - 1, Math.ceil((Math.max(a[ax], b[ax], c[ax]) - origin[ax]) / voxel) + 1)];
    const [j0, j1] = range(1, ny), [k0, k1] = range(2, nz);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) {
      const y = ry(j) - a[1], z = rz(k) - a[2], u = (y * (c[2] - a[2]) - (c[1] - a[1]) * z) / det, v = ((b[1] - a[1]) * z - y * (b[2] - a[2])) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) rows[j + ny * k].push(a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]));
    }
  }
  rows.forEach((xs, r) => {
    xs.sort((p, q) => p - q);
    if (xs.length % 2) throw new Error('phantom: a mesh is not closed');
    for (let s = 0; s < xs.length; s += 2) for (let i = Math.max(0, Math.ceil((xs[s] - origin[0]) / voxel)); i < nx && origin[0] + i * voxel <= xs[s + 1]; i++) m[i + nx * r] = 1;
  });
  return m;
}

/**
 * armAbd: abduction of the shaft in the scapular plane. gap: head to glenoid face. wear: null, or { version, inclination }
 * (degrees) eroding the posterior / superior half of the glenoid. Returns the seg object plus `truth`.
 */
export function phantom({ mm = 1, noise = 0, side = 'R', gap = 3, armAbd = 10, wear = null, seed = 1 } = {}) {
  const Sm = model('scapula'), Hm = model('humerus'), g = scapulaTruth();
  const head = fitSphere(Hm.sets.H.map((i) => at3(Hm.mean, i)), 0.95);
  const lat = unit(perpTo(g.L, [0, 0, 1])), ab = armAbd * RAD;
  const a = add(mul([0, 0, 1], Math.cos(ab)), mul(lat, -Math.sin(ab))), med = unit(perpTo(mul(g.n, -1), a)), R = colsOf(med, cross(a, med), a);
  const hc = madd(g.faceCentre, g.n, head.r + gap), t = sub(hc, mvec(R, head.c)), place = (p) => add(mvec(R, p), t);

  const SV = Array.from({ length: Sm.n }, (_, i) => at3(Sm.mean, i)), HV0 = Array.from({ length: Hm.n }, (_, i) => at3(Hm.mean, i));
  const zMin = Math.min(...SV.map((p) => p[2])) - MARGIN;
  const ext = extendShaft(HV0, Hm.faces, 220), HV = ext.V.map(place);
  // the box holds both bones; the shaft is taken where it leaves through the floor, not to its end
  const inside = [...SV, ...HV.slice(0, Hm.n)];
  for (let i = 0; i < Hm.n; i++) if (ext.V[i][2] < -45) { const p = HV[i]; inside.push(madd(p, a, (zMin - p[2]) / a[2])); }
  const lo = [0, 1, 2].map((k) => Math.floor(Math.min(...inside.map((p) => p[k])) - MARGIN)), hi = [0, 1, 2].map((k) => Math.ceil(Math.max(...inside.map((p) => p[k])) + MARGIN));
  lo[2] = Math.floor(zMin);
  const grid = { dims: lo.map((v, k) => Math.ceil((hi[k] - v) / mm) + 1), voxel: mm, origin: lo }, [nx, ny, nz] = grid.dims, N = nx * ny * nz;

  const scap = voxelise(SV, Sm.faces, grid), hum = voxelise(HV, ext.F, grid), labels = new Uint8Array(N);
  const eroded = wear && { ant: unit(perpTo(g.A, g.n)), up: unit(perpTo(g.U, g.n)), v: Math.tan((wear.version || 0) * RAD), i: Math.tan((wear.inclination || 0) * RAD) };
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
    labels[q] = scap[q] ? SCAP : hum[q] ? HUM : 0;
    if (!eroded || labels[q] !== SCAP) continue;
    const d = sub([lo[0] + i * mm, lo[1] + j * mm, lo[2] + k * mm], g.faceCentre), h = dot(d, g.n);
    const cut = Math.min(0, dot(d, eroded.ant)) * eroded.v + Math.min(0, -dot(d, eroded.up)) * eroded.i;
    if (cut < 0 && h > cut && Math.hypot(...perpTo(d, g.n)) < 24 && h > -14) labels[q] = 0;
  }

  const from = (lut, max) => { const D = new Float32Array(N), l = new Uint8Array(256); for (const v of lut) l[v] = 1; edtSquared(labels, l, grid.dims, D, max); return D; };
  const toBone = from([SCAP, HUM], 32 / mm), depth = from([0], 6 / mm), hu = new Int16Array(N), rng = mulberry32(seed), back = transpose(R);
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
    let v;
    if (!labels[q]) v = Math.sqrt(toBone[q]) * mm <= 30 ? 50 : -90;
    else {
      const d = (Math.sqrt(depth[q]) - 0.5) * mm;
      v = d < 2 ? 900 : 200;
      // marrow cavity below the surgical neck
      if (labels[q] === HUM && d > 2.5 && mvec(back, sub([lo[0] + i * mm, lo[1] + j * mm, lo[2] + k * mm], t))[2] < -25) v = 0;
    }
    hu[q] = Math.round(noise ? v + noise * gauss(rng) : v);
  }

  const n = [0, 0, 0, 0, 0]; for (let q = 0; q < N; q++) n[labels[q]]++;
  // the direction the model itself annotates for the articular surface
  const headN = unit(mvec(R, Hm.vec.headN));
  return {
    grid, hu, labels, side, mirror: side === 'L', bothSides: false, volMl: n.map((v) => (v * mm ** 3) / 1000),
    truth: { glenoid: g, head: { c: hc, r: head.r }, axis: a, headN, nsa: 180 - Math.acos(dot(headN, a)) * DEG },
  };
}
