// Bone surfaces from the label map, with surgical edits applied as CSG on a smooth field (saw cuts, reaming, drill
// holes stay flat and sharp). An edit is a function p => signed distance in mm to the removed volume (negative inside).
import { marchingCubes } from '../core/mcubes.js';
import { taubinSmooth } from '../core/meshops.js';
import { gaussianBlurInt16 } from '../core/morph.js';
import { labelCrop } from './segment.js';

const S = 100; // field units per mm
/** Smooth occupancy field of one label (or a set of labels): positive inside, about S per mm near the surface. */
export function boneField(seg, label, { sigmaMm = 0.6, margin = 4 } = {}) {
  const { labels, grid } = seg, c = labelCrop(labels, grid.dims, label, margin);
  if (!c) return null;
  const { o, d } = c, [nx, ny] = grid.dims, F = new Int16Array(d[0] * d[1] * d[2]);
  for (let k = 0, q = 0; k < d[2]; k++) for (let j = 0; j < d[1]; j++) for (let i = 0; i < d[0]; i++, q++) {
    const edge = !i || !j || !k || i === d[0] - 1 || j === d[1] - 1 || k === d[2] - 1;
    F[q] = !edge && labels[i + o[0] + nx * (j + o[1] + ny * (k + o[2]))] === label ? 100 : -100;
  }
  return { label, dims: d, voxel: grid.voxel, origin: o.map((v, a) => grid.origin[a] + v * grid.voxel), F: gaussianBlurInt16(F, d, Math.min(1.5, sigmaMm / grid.voxel)) };
}

const c16 = (x) => (x > 30000 ? 30000 : x < -30000 ? -30000 : Math.round(x));
/** Mesh of a field after removing the edits. edits: [{ sdf(p), box?: {min,max} }]. stride 2 halves the resolution. */
export function meshField(f, edits = [], { stride = 1, smooth = 6 } = {}) {
  if (!f) return null;
  const [cx, cy, cz] = f.dims, cp = cx * cy, mm = f.voxel, o = f.origin;
  let F = f.F;
  if (edits.length) {
    F = F.slice();
    for (const e of edits) {
      const lo = [0, 0, 0], hi = [cx - 1, cy - 1, cz - 1];
      if (e.box) for (let a = 0; a < 3; a++) { lo[a] = Math.max(0, Math.floor((e.box.min[a] - o[a]) / mm) - 1); hi[a] = Math.min(hi[a], Math.ceil((e.box.max[a] - o[a]) / mm) + 1); }
      const p = [0, 0, 0];
      for (let k = lo[2]; k <= hi[2]; k++) { p[2] = o[2] + k * mm; for (let j = lo[1]; j <= hi[1]; j++) { p[1] = o[1] + j * mm; for (let i = lo[0]; i <= hi[0]; i++) {
        const v = i + cx * j + cp * k; if (F[v] < -60) continue; p[0] = o[0] + i * mm;
        const s = c16(e.sdf(p) * S); if (s < F[v]) F[v] = s;
      } } }
    }
  }
  let G = F, dims = f.dims;
  if (stride > 1) {
    dims = [cx, cy, cz].map((n) => Math.ceil(n / stride) + 1); G = new Int16Array(dims[0] * dims[1] * dims[2]).fill(-100);
    for (let k = 0; k * stride < cz; k++) for (let j = 0; j * stride < cy; j++) for (let i = 0; i * stride < cx; i++) G[i + dims[0] * (j + dims[1] * k)] = F[i * stride + cx * j * stride + cp * k * stride];
  }
  if (G === f.F) G = G.slice();
  for (let v = 0; v < G.length; v++) if (G[v] === 0) G[v] = -1;
  const mc = marchingCubes(G, dims, null);
  if (!mc.indices.length) return null;
  const pos = new Float32Array(mc.positions), idx = new Uint32Array(mc.indices), h = mm * stride;
  for (let q = 0; q < pos.length; q += 3) { pos[q] = o[0] + pos[q] * h; pos[q + 1] = o[1] + pos[q + 1] * h; pos[q + 2] = o[2] + pos[q + 2] * h; }
  if (smooth) taubinSmooth(pos, idx, smooth);
  return { label: f.label, positions: pos, indices: idx };
}

/** Outward area-weighted vertex normals. */
export function normals(pos, idx) {
  const n = new Float32Array(pos.length); let vol = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = 3 * idx[t], b = 3 * idx[t + 1], c = 3 * idx[t + 2];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; }
    vol += x * (pos[a] - pos[0]) + y * (pos[a + 1] - pos[1]) + z * (pos[a + 2] - pos[2]);
  }
  const s = vol < 0 ? -1 : 1;
  for (let q = 0; q < n.length; q += 3) { const l = s / (Math.hypot(n[q], n[q + 1], n[q + 2]) || 1); n[q] *= l; n[q + 1] *= l; n[q + 2] *= l; }
  return n;
}
