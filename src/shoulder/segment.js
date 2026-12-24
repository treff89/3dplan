// Shoulder segmentation: a small 3D network finds scapula, humerus and clavicle at 3 mm; at full resolution each bone is
// then grown inside the actual bone density (marker-controlled watershed), so that a narrow or obliterated joint space is
// split along its darkest line and ribs or free fragments stay out of the scapula.
import { runNet, NET_MM } from './net.js';
import { resample, volumeBox, toWorld } from './grid.js';
import { gaussianBlurInt16, edtSquared } from '../core/morph.js';

export const SCAP = 1, HUM = 2, CLAV = 3, OTHER = 4;
export const LABEL_NAME = { 1: 'Scapula', 2: 'Humerus', 3: 'Clavicle', 4: 'Other bone' };
export const SEG = {
  wideMm: 340, // wider than this: both shoulders are probably in the scan, ask for the side
  fineMm: 0.8, minMm: 0.6, maxVoxels: 15e6, marginMm: 10, humerusMm: 190,
  boneHU: 170, softBoneHU: 90, metalHU: 2600,
};
const tick = () => new Promise((r) => setTimeout(r, 0));

/** 6-connected components of mask (Uint8, any axis order). Returns { lab: Int32Array, size: [] } (1-based). */
export function components(mask, dims) {
  const [a, b, c] = dims, n = a * b * c, lab = new Int32Array(n), size = [0], st = new Int32Array(n);
  for (let s = 0; s < n; s++) {
    if (!mask[s] || lab[s]) continue;
    const id = size.length; let sp = 0, cnt = 0; st[sp++] = s; lab[s] = id;
    while (sp) {
      const v = st[--sp], x = v % a, y = ((v / a) | 0) % b, z = (v / (a * b)) | 0; cnt++;
      const go = (q) => { if (mask[q] && !lab[q]) { lab[q] = id; st[sp++] = q; } };
      if (x) go(v - 1); if (x < a - 1) go(v + 1); if (y) go(v - a); if (y < b - 1) go(v + a); if (z) go(v - a * b); if (z < c - 1) go(v + a * b);
    }
    size.push(cnt);
  }
  return { lab, size };
}

/** The scapula and humerus that make a shoulder, out of the pieces the network found ({ vox, c: centre in mm }, voxels of 3 mm). */
export function bestPair(scapulae, humeri, clavicles, side = null) {
  const apart = (a, b) => Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]), collar = (s) => clavicles.some((o) => o.vox > 300 && o.c[2] > s.c[2] - 40 && apart(o, s) < 140);
  let best = null; for (const s of scapulae) for (const h of humeri) {
    const dd = apart(s, h); if (dd > 220) continue;
    const sd = h.c[0] < s.c[0] ? 'R' : 'L'; // the humerus lies lateral to the scapula
    // in a scan of the whole body the hip looks like a shoulder too, and is bigger: size counts up to that of a whole scapula and an upper humerus, and a collar bone nearby speaks for the shoulder
    const score = Math.min(s.vox, 3500) + Math.min(h.vox, 3000) + (collar(s) ? 2500 : 0) - 10 * dd - (side && sd !== side ? 1e6 : 0);
    if (!best || score > best.score) best = { s, h, score, side: sd };
  } return best;
}

/** Coarse stage: network on the whole region, one connected scapula and humerus, side of the body. */
export async function locate(volume, { side = null } = {}, onProgress = () => {}) {
  const box = volumeBox(volume);
  if (side && box.max[0] - box.min[0] > SEG.wideMm) { // only the half that holds the chosen shoulder
    const mid = (box.min[0] + box.max[0]) / 2;
    if (side === 'R') box.max[0] = mid + 10; else box.min[0] = mid - 10;
  }
  const g = resample(volume, box, NET_MM, { zFast: true }), [nx, ny, nz] = g.dims;
  const { d, prob } = await runNet(g.hu, g.dims, onProgress);
  const M = d[0] * d[1] * d[2], at = (x, y, z) => z + d[2] * (y + d[1] * x);
  // connected humerus and scapula: best pair (big and close together)
  const N = nx * ny * nz, pick = (c) => {
    const m = new Uint8Array(N);
    for (let x = 0, q = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++, q++) m[q] = prob[c * M + at(x, y, z)] > 0.5 ? 1 : 0;
    const cc = components(m, [nz, ny, nx]), out = [];
    cc.size.forEach((s, id) => { if (id && s * 27 > (c === CLAV ? 1500 : 9000)) out.push({ id, vox: s, sum: [0, 0, 0] }); });
    const by = new Map(out.map((o) => [o.id, o]));
    for (let x = 0, q = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++, q++) { const o = by.get(cc.lab[q]); if (o) { o.sum[0] += x; o.sum[1] += y; o.sum[2] += z; } }
    for (const o of out) o.c = o.sum.map((s, a) => box.min[a] + (s / o.vox) * NET_MM);
    return { lab: cc.lab, list: out };
  };
  const sc = pick(SCAP), hu = pick(HUM), cl = pick(CLAV);
  const best = bestPair(sc.list, hu.list, cl.list, side);
  if (!best) {
    const e = new Error(sc.list.length ? 'A scapula was found but no humerus: is the glenohumeral joint inside the scan?' : 'No shoulder was recognised in this scan. The CT should cover the whole scapula and the proximal humerus.');
    e.code = 'no-shoulder'; throw e;
  }
  const c = cl.list.filter((o) => Math.hypot(o.c[0] - best.s.c[0], o.c[1] - best.s.c[1], o.c[2] - best.s.c[2]) < 160).sort((a, b) => b.vox - a.vox)[0];
  // probability maps of the chosen bones only (x fastest), quantised to bytes
  const P = [0, 1, 2, 3].map(() => new Uint8Array(N)), sets = [null, [sc, best.s.id], [hu, best.h.id], c ? [cl, c.id] : null];
  for (let k = 1; k <= 3; k++) {
    if (!sets[k]) continue;
    const L = sets[k][0].lab, id = sets[k][1];
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) {
      const q = z + nz * (y + ny * x);
      let own = L[q] === id;
      if (!own && !L[q]) for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { // the soft edge around it
        const a = x + dx, b = y + dy, e = z + dz;
        if (a >= 0 && b >= 0 && e >= 0 && a < nx && b < ny && e < nz && L[e + nz * (b + ny * a)] === id) { own = true; break; }
      }
      if (own) P[k][x + nx * (y + ny * z)] = Math.round(255 * prob[k * M + at(x, y, z)]);
    }
  }
  return { side: best.side, grid: { dims: [nx, ny, nz], voxel: NET_MM, origin: box.min }, P, bothSides: new Set(sc.list.filter((s) => s.vox > 2500).map((s) => (s.c[0] < (box.min[0] + box.max[0]) / 2 ? 'R' : 'L'))).size > 1 };
}

/** Full segmentation. Returns { grid, hu, labels: Uint8Array, side, coarse, stats } in right-shoulder space. */
export async function segmentShoulder(volume, opts = {}, onProgress = () => {}) {
  const o = { ...SEG, ...opts };
  onProgress(0.02, 'Finding the shoulder'); await tick();
  const co = await locate(volume, { side: opts.side || null }, (f) => onProgress(0.02 + 0.5 * f, 'Finding the scapula and humerus'));
  // box around scapula + proximal humerus + lateral clavicle, in LPS
  const g3 = co.grid, [cx, cy, cz] = g3.dims, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const ext = (k, f) => { for (let z = 0, q = 0; z < cz; z++) for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++, q++) if (co.P[k][q] > 128) { const p = toWorld(g3, x, y, z); if (!f || f(p)) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); } } };
  ext(SCAP);
  const s0 = [...lo], s1 = [...hi], near = (p, m) => p.every((v, a) => v > s0[a] - m && v < s1[a] + m);
  ext(HUM, (p) => near(p, 95)); // a long humerus is cropped: 95 mm beyond the scapula is enough for any stem in the shaft
  ext(CLAV, (p) => near(p, 15));
  const vb = volumeBox(volume), box = { min: lo.map((v, a) => Math.max(vb.min[a], v - o.marginMm)), max: hi.map((v, a) => Math.min(vb.max[a], v + o.marginMm)) };
  const vol = box.max.reduce((m, v, a) => m * (v - box.min[a]), 1), sp = Math.max(Math.hypot(...volume.stepX), Math.hypot(...volume.stepY));
  let mm = o.voxel || Math.max(o.minMm, Math.min(o.fineMm, sp));
  mm = Math.max(mm, Math.cbrt(vol / o.maxVoxels)); mm = Math.round(mm * 100) / 100;
  onProgress(0.54, 'Resampling'); await tick();
  const mirror = co.side === 'L', g = resample(volume, box, mm, { mirror });
  onProgress(0.6, 'Separating the bones'); await tick();
  const labels = refine(g, co, mirror, o);
  const n = [0, 0, 0, 0, 0];
  for (let i = 0; i < labels.length; i++) n[labels[i]]++;
  const seg = { grid: { dims: g.dims, voxel: g.voxel, origin: g.origin }, hu: g.hu, labels: labels, side: co.side, mirror, coarse: { grid: co.grid, P: co.P }, bothSides: co.bothSides, volMl: n.map((v) => (v * mm ** 3) / 1000), box };
  onProgress(0.72, 'Bones separated'); await tick();
  return seg;
}

/** Marker-controlled watershed at full resolution. */
export function refine(g, co, mirror, o = SEG) {
  const [nx, ny, nz] = g.dims, N = nx * ny * nz, plane = nx * ny, h = g.hu, mm = g.voxel;
  const S = gaussianBlurInt16(h, g.dims, Math.min(1, 0.45 / mm));
  // trilinear byte probabilities on the fine grid
  const g3 = co.grid, [cx, cy, cz] = g3.dims, cp = cx * cy;
  const P = [null, new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)];
  const ix = new Int32Array(nx), fx = new Float32Array(nx);
  for (let i = 0; i < nx; i++) { let x = g.origin[0] + i * mm; if (mirror) x = -x; let u = (x - g3.origin[0]) / g3.voxel; u = Math.max(0, Math.min(cx - 1.001, u)); ix[i] = u | 0; fx[i] = u - ix[i]; }
  for (let k = 0; k < nz; k++) {
    let w = (g.origin[2] + k * mm - g3.origin[2]) / g3.voxel; w = Math.max(0, Math.min(cz - 1.001, w)); const kz = w | 0, fz = w - kz;
    for (let j = 0; j < ny; j++) {
      let v = (g.origin[1] + j * mm - g3.origin[1]) / g3.voxel; v = Math.max(0, Math.min(cy - 1.001, v)); const jy = v | 0, fy = v - jy;
      const b = cx * jy + cp * kz, w00 = (1 - fy) * (1 - fz), w10 = fy * (1 - fz), w01 = (1 - fy) * fz, w11 = fy * fz, q0 = nx * j + plane * k;
      for (let c = 1; c <= 3; c++) {
        const C = co.P[c], out = P[c];
        for (let i = 0; i < nx; i++) {
          const a = b + ix[i], t = fx[i];
          const l = (C[a] * (1 - t) + C[a + 1] * t) * w00 + (C[a + cx] * (1 - t) + C[a + cx + 1] * t) * w10 + (C[a + cp] * (1 - t) + C[a + cp + 1] * t) * w01 + (C[a + cp + cx] * (1 - t) + C[a + cp + cx + 1] * t) * w11;
          out[q0 + i] = l;
        }
      }
    }
  }
  // candidates: bone density, or softer voxels where the network is fairly sure of bone; markers: confident interior
  const lab = new Uint8Array(N), cand = new Uint8Array(N), BW = 10, LO = -200, NB = 200;
  const head = new Int32Array(NB).fill(-1), tail = new Int32Array(NB).fill(-1), next = new Int32Array(N).fill(-1);
  const lev = (v) => { const b = NB - 1 - Math.floor((S[v] - LO) / BW); return b < 0 ? 0 : b >= NB ? NB - 1 : b; };
  const push = (v, b) => { if (tail[b] < 0) head[b] = v; else next[tail[b]] = v; tail[b] = v; };
  for (let v = 0; v < N; v++) {
    const p1 = P[1][v], p2 = P[2][v], p3 = P[3][v], s = S[v], m = Math.max(p1, p2, p3);
    if (s >= o.boneHU || (s >= o.softBoneHU && m > 90) || m > 200) cand[v] = 1;
    if (m > 235 || (m > 190 && s > o.boneHU + 60)) lab[v] = p1 === m ? SCAP : p2 === m ? HUM : CLAV;
    else if (m < 8 && s > o.boneHU + 60) lab[v] = OTHER;
  }
  for (let v = 0; v < N; v++) if (lab[v]) push(v, lev(v));
  let cur = 0;
  const nb = [-1, 1, -nx, nx, -plane, plane];
  while (cur < NB) {
    const v = head[cur];
    if (v < 0) { cur++; continue; }
    head[cur] = next[v]; if (head[cur] < 0) tail[cur] = -1;
    const l = lab[v], x = v % nx, y = ((v / nx) | 0) % ny, z = (v / plane) | 0;
    for (let k = 0; k < 6; k++) {
      if ((k === 0 && !x) || (k === 1 && x === nx - 1) || (k === 2 && !y) || (k === 3 && y === ny - 1) || (k === 4 && !z) || (k === 5 && z === nz - 1)) continue;
      const w = v + nb[k];
      if (lab[w] || !cand[w]) continue;
      if (l < OTHER ? P[l][w] < 20 : Math.max(P[1][w], P[2][w], P[3][w]) > 128) continue; // stay where the network allows this bone
      lab[w] = l; next[w] = -1; push(w, Math.max(cur, lev(w)));
    }
  }
  // the clavicle and other bones keep their shell; scapula and humerus are closed and filled
  const joint = splitJoint(lab, g); if (o.debug) o.debug(joint);
  for (const l of [HUM, SCAP, CLAV]) solidifyLabel(lab, g.dims, l, mm, l === HUM ? 2.2 : 1.2);
  for (const l of [HUM, SCAP, CLAV]) keepLargest(lab, g.dims, l);
  return lab;
}

const LUT1 = (() => { const l = new Uint8Array(256); l[1] = 1; return l; })();
const LUT0 = (() => { const l = new Uint8Array(256); l[0] = 1; return l; })();

/**
 * Where the head nearly touches the glenoid the humerus can swallow the glenoid's own cortex. A ball fitted to the head finds
 * the dark joint line between the two cortices, and what lies beyond it is given back to the scapula.
 * Returns the ball and the volume moved (ml), or null when no reliable ball was found.
 */
export function splitJoint(lab, g, { coneDeg = 62 } = {}) {
  const [nx, ny, nz] = g.dims, plane = nx * ny, mm = g.voxel, tmp = lab.slice(); solidifyLabel(tmp, g.dims, HUM, mm, 2.2);
  const box = labelCrop(tmp, g.dims, HUM, 1); if (!box) return null;
  const { o, d } = box, n = d[0] * d[1] * d[2], m = new Uint8Array(n), id = (i, j, k) => i + o[0] + nx * (j + o[1]) + plane * (k + o[2]);
  for (let k = 0, q = 0; k < d[2]; k++) for (let j = 0; j < d[1]; j++) for (let i = 0; i < d[0]; i++, q++) m[q] = tmp[id(i, j, k)] === HUM ? 1 : 0;
  // start: the largest ball inside the humerus sits in the head
  const D = new Float32Array(n); edtSquared(m, LUT0, d, D, 40 / mm); let best = 0; for (let q = 1; q < n; q++) if (m[q] && D[q] > D[best]) best = q;
  let r = Math.sqrt(D[best]), c = [best % d[0] + o[0], ((best / d[0]) | 0) % d[1] + o[1], ((best / (d[0] * d[1])) | 0) + o[2]]; if (r * mm < 13 || r * mm > 36) return null;
  // direction of the glenoid: scapula close to the ball
  const reach = r + 9 / mm, ax = [0, 0, 0], each = (R, f) => { for (let k = Math.max(0, Math.ceil(c[2] - R)); k <= Math.min(nz - 1, c[2] + R); k++) for (let j = Math.max(0, Math.ceil(c[1] - R)); j <= Math.min(ny - 1, c[1] + R); j++) for (let i = Math.max(0, Math.ceil(c[0] - R)); i <= Math.min(nx - 1, c[0] + R); i++) { const x = i - c[0], y = j - c[1], z = k - c[2], e = Math.hypot(x, y, z); if (e <= R) f(i + nx * j + plane * k, x, y, z, e); } };
  let near = 0; each(reach, (v, x, y, z, e) => { if (lab[v] === SCAP && e > r * 0.8) { near++; ax[0] += x / e; ax[1] += y / e; ax[2] += z / e; } }); const al = Math.hypot(...ax); if (near * mm ** 3 < 150 || al < near * 0.3) return null; for (let a = 0; a < 3; a++) ax[a] /= al;
  // Along rays from the ball: where the label ends, and the dark joint line between two cortices if there is one before that.
  const S = g.hu, tri = (p) => { const i = Math.floor(p[0]), j = Math.floor(p[1]), k = Math.floor(p[2]); if (i < 0 || j < 0 || k < 0 || i > nx - 2 || j > ny - 2 || k > nz - 2) return -1000; const x = p[0] - i, y = p[1] - j, z = p[2] - k, v = i + nx * j + plane * k; const q = (w) => (S[w] * (1 - x) + S[w + 1] * x) * (1 - y) + (S[w + nx] * (1 - x) + S[w + nx + 1] * x) * y; return q(v) * (1 - z) + q(v + plane) * z; };
  const isH = (p) => { const i = Math.round(p[0]), j = Math.round(p[1]), k = Math.round(p[2]); return i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && tmp[i + nx * j + plane * k] === HUM; }, G = Math.PI * (3 - Math.sqrt(5)), st = 0.4 / mm, rays = [];
  for (let i = 0; i < 1500; i++) {
    const z = 1 - (2 * i + 1) / 1500, q = Math.sqrt(1 - z * z), u = [q * Math.cos(G * i), q * Math.sin(G * i), z]; if (u[0] * ax[0] + u[1] * ax[1] + u[2] * ax[2] < 0.15) continue;
    const P = (t) => [c[0] + u[0] * t, c[1] + u[1] * t, c[2] + u[2] * t]; let t = r * 0.6; while (t < r + 14 / mm && isH(P(t))) t += st; if (t <= r * 0.6 || t >= r + 14 / mm) continue;
    const c2 = [[P(t), 1]], h = [], t0 = t - 7 / mm; for (let e = t0; e <= t + 1.2 / mm; e += st) h.push(tri(P(e))); let hi = -1e9, dip = 0, at = -1;
    for (let e = 1; e < h.length - 1; e++) { hi = Math.max(hi, h[e - 1]); if (h[e] > h[e - 1] || h[e] > h[e + 1]) continue; let far = -1e9; for (let f = e + 1; f < h.length; f++) far = Math.max(far, h[f]); const dep = Math.min(hi, far) - h[e]; if (far > 130 && hi > 130 && dep > dip) { dip = dep; at = e; } }
    if (dip > 40) c2.push([P(t0 + at * st), 0.95]);
    let own = false, gap = 1e9; for (let e = t + 0.4 / mm; e < t + 5.5 / mm && !own; e += st) { const p = P(e), v = Math.round(p[0]) + nx * Math.round(p[1]) + plane * Math.round(p[2]); if (lab[v] === SCAP && S[v] > 150) { own = gap < 0.7 * S[v]; if (!own) break; } else gap = Math.min(gap, tri(p)); } // a joint space, then a separate glenoid cortex: the split is right here
    c2.u = u; c2.own = own; rays.push(c2);
  }
  if (rays.length < 200) return null;
  // the ball that explains most rays (random samples with a fixed sequence, so results repeat)
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, tol = 1.1 / mm;
  const score = (f, keep) => { let s = 0; for (const q of rays) { let w = 0, k = null; for (const [p, g0] of q) { const e = (Math.hypot(p[0] - f.c[0], p[1] - f.c[1], p[2] - f.c[2]) - f.r) / tol, v = g0 * (1 - e * e); if (v > w) { w = v; k = p; } } s += w; if (k && keep) keep.push(k); } return s; };
  const okBall = (f) => f && f.r * mm > 15 && f.r * mm < 36 && Math.hypot(f.c[0] - c[0], f.c[1] - c[1], f.c[2] - c[2]) * mm < 9; let top = null;
  for (let it = 0; it < 700; it++) { const f = fitBall([0, 1, 2, 3].map(() => { const q = rays[(rnd() * rays.length) | 0]; return q[q.length > 1 && rnd() < 0.5 ? 1 : 0][0]; })); if (!okBall(f)) continue; const s = score(f); if (!top || s > top.s) top = { ...f, s }; }
  if (!top) return null; for (let it = 0; it < 4; it++) { const K = []; score(top, K); const f = K.length > 60 && fitBall(K); if (!okBall(f)) break; const s = score(f); if (s <= top.s) break; top = { ...f, s }; }
  const r1 = top.r, share = top.s / rays.length; c = top.c; if (share < 0.35) return null;
  // cut along the joint line where the label runs on into the glenoid; smoothed over neighbouring rays
  const from = (p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]), cone = Math.cos((coneDeg * Math.PI) / 180), near9 = Math.cos((10 * Math.PI) / 180), cut = [];
  for (const q of rays) {
    const p = q[0][0], e = from(p); q.dir = [0, 1, 2].map((k) => (p[k] - c[k]) / e); const v = q[1] && from(q[1][0]);
    q.cut = q.own ? 0 : v && v > r1 - 6 / mm && v < r1 + 2.5 / mm ? v : e > r1 + 2 / mm ? r1 + 0.5 / mm : 0;
  }
  for (const q of rays) { if (q.dir[0] * ax[0] + q.dir[1] * ax[1] + q.dir[2] * ax[2] < cone) continue; const w = []; let all = 0; for (const t of rays) if (t.dir[0] * q.dir[0] + t.dir[1] * q.dir[1] + t.dir[2] * q.dir[2] > near9) { all++; if (t.cut) w.push(t.cut); } cut.push({ d: q.dir, at: w.length >= 0.5 * all ? w.sort((x, y) => x - y)[w.length >> 1] : 0 }); }
  const moved = [], any = cut.some((q) => q.at); if (any) each(r1 + 16 / mm, (v, x, y, z, e) => { if (lab[v] !== HUM || e < r1 - 6.5 / mm || (x * ax[0] + y * ax[1] + z * ax[2]) / e < cone) return; let b = -2, q = null; for (const t of cut) { const s = (x * t.d[0] + y * t.d[1] + z * t.d[2]) / e; if (s > b) { b = s; q = t; } } if (q && q.at && e > q.at) moved.push(v); });
  const out = { c: c.map((v, a) => g.origin[a] + v * mm), r: r1 * mm, share, ml: (moved.length * mm ** 3) / 1000 }; if (out.ml < 0.15) return out;
  for (const v of moved) lab[v] = SCAP; return out;
}
/** Least-squares sphere. */
function fitBall(P) {
  const A = [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0]); for (const [x, y, z] of P) { const w = [x, y, z, 1], b = x * x + y * y + z * z; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) A[i][j] += w[i] * w[j]; A[i][4] += w[i] * b; } }
  for (let i = 0; i < 4; i++) { let p = i; for (let k = i + 1; k < 4; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; if (Math.abs(A[i][i]) < 1e-9) return null; for (let k = 0; k < 4; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 5; j++) A[k][j] -= f * A[i][j]; } }
  const c = [0, 1, 2].map((i) => A[i][4] / A[i][i] / 2), q = A[3][4] / A[3][3] + c[0] ** 2 + c[1] ** 2 + c[2] ** 2; if (!(q > 0)) return null; const r = Math.sqrt(q); let s = 0; for (const p of P) s += (Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r) ** 2; return { c, r, rms: Math.sqrt(s / P.length) };
}

/** Bounding box of a label with margin (voxels): { o, d } or null. */
export function labelCrop(lab, dims, l, m = 0) {
  const [nx, ny, nz] = dims, lo = [nx, ny, nz], hi = [-1, -1, -1];
  for (let z = 0, v = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, v++) if (lab[v] === l) { if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x; if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y; if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z; }
  if (hi[0] < 0) return null;
  const o = lo.map((v) => Math.max(0, v - m)), e = hi.map((v, a) => Math.min(dims[a] - 1, v + m));
  return { o, d: e.map((v, a) => v - o[a] + 1) };
}

/** Close a bone by rMm (never into another bone), then fill what the closed shell encloses in 3D and slice by slice. */
export function solidifyLabel(lab, dims, l, mm, rMm) {
  const r = rMm / mm, box = labelCrop(lab, dims, l, Math.ceil(r) + 2);
  if (!box) return;
  const { o, d } = box, [nx, ny] = dims, plane = nx * ny, n = d[0] * d[1] * d[2], cp = d[0] * d[1];
  const m = new Uint8Array(n), id = (i, j, k) => i + o[0] + nx * (j + o[1]) + plane * (k + o[2]);
  for (let k = 0, q = 0; k < d[2]; k++) for (let j = 0; j < d[1]; j++) for (let i = 0; i < d[0]; i++, q++) m[q] = lab[id(i, j, k)] === l ? 1 : 0;
  const D = new Float32Array(n);
  edtSquared(m, LUT1, d, D, r + 1);
  const dil = new Uint8Array(n);
  for (let q = 0; q < n; q++) dil[q] = D[q] <= r * r ? 1 : 0;
  edtSquared(dil, LUT0, d, D, r + 1);
  const closed = new Uint8Array(n);
  for (let q = 0; q < n; q++) closed[q] = m[q] || D[q] > r * r ? 1 : 0;
  // enclosed: not reachable from the crop border within any one slice direction (a cut shaft stays open in 3D)
  const add = new Uint8Array(n), S = [1, d[0], cp];
  for (let ax = 0; ax < 3; ax++) {
    const u = (ax + 1) % 3, w = (ax + 2) % 3, nu = d[u], nw = d[w], su = S[u], sw = S[w], seen = new Uint8Array(nu * nw), st = new Int32Array(nu * nw);
    for (let s = 0; s < d[ax]; s++) {
      const base = s * S[ax]; seen.fill(0); let sp = 0;
      const go = (a, b) => { const q = a + nu * b; if (!seen[q] && !closed[base + a * su + b * sw]) { seen[q] = 1; st[sp++] = q; } };
      for (let a = 0; a < nu; a++) { go(a, 0); go(a, nw - 1); }
      for (let b = 0; b < nw; b++) { go(0, b); go(nu - 1, b); }
      while (sp) { const q = st[--sp], a = q % nu, b = (q / nu) | 0; if (a) go(a - 1, b); if (a < nu - 1) go(a + 1, b); if (b) go(a, b - 1); if (b < nw - 1) go(a, b + 1); }
      for (let b = 0; b < nw; b++) for (let a = 0; a < nu; a++) if (!seen[a + nu * b]) { const v = base + a * su + b * sw; if (!closed[v]) add[v]++; }
    }
  }
  for (let k = 0, q = 0; k < d[2]; k++) for (let j = 0; j < d[1]; j++) for (let i = 0; i < d[0]; i++, q++) if (closed[q] || add[q] >= (l === HUM ? 1 : 2)) { const v = id(i, j, k); if (!lab[v] || lab[v] === OTHER) lab[v] = l; }
}

/** Drop specks of a label not connected to its main body (they become OTHER). */
export function keepLargest(lab, dims, l) {
  const box = labelCrop(lab, dims, l, 0);
  if (!box) return;
  const { o, d } = box, [nx, ny] = dims, plane = nx * ny, m = new Uint8Array(d[0] * d[1] * d[2]);
  const id = (i, j, k) => i + o[0] + nx * (j + o[1]) + plane * (k + o[2]);
  for (let k = 0, q = 0; k < d[2]; k++) for (let j = 0; j < d[1]; j++) for (let i = 0; i < d[0]; i++, q++) m[q] = lab[id(i, j, k)] === l ? 1 : 0;
  const cc = components(m, d); let best = 1;
  for (let c = 1; c < cc.size.length; c++) if (cc.size[c] > cc.size[best]) best = c;
  for (let k = 0, q = 0; k < d[2]; k++) for (let j = 0; j < d[1]; j++) for (let i = 0; i < d[0]; i++, q++) if (m[q] && cc.lab[q] !== best) lab[id(i, j, k)] = OTHER;
}
