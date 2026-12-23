// Isotropic work grids. Everything after loading happens in "right-shoulder space": patient LPS millimetres for a right
// shoulder, and LPS mirrored in x for a left one, so that lateral is always -x, anterior -y and superior +z and no later
// step needs to know the side. The viewer mirrors the scene back for display.
//   grid = { dims: [nx, ny, nz], voxel, origin: [x, y, z] }, x fastest, voxel centres at origin + index * voxel
import { worldToIndex, indexToWorld, len3 } from '../core/affine.js';

export const LAT = [-1, 0, 0], ANT = [0, -1, 0], SUP = [0, 0, 1];

export const toIndex = (g, p) => [(p[0] - g.origin[0]) / g.voxel, (p[1] - g.origin[1]) / g.voxel, (p[2] - g.origin[2]) / g.voxel];
export const toWorld = (g, i, j, k) => [g.origin[0] + i * g.voxel, g.origin[1] + j * g.voxel, g.origin[2] + k * g.voxel];

/** World box (LPS) of a volume. */
export function volumeBox(vol) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], [nx, ny, nz] = vol.dims;
  for (let c = 0; c < 8; c++) {
    const p = indexToWorld(vol, c & 1 ? nx - 1 : 0, c & 2 ? ny - 1 : 0, c & 4 ? nz - 1 : 0);
    for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
  }
  return { min: lo, max: hi };
}

/** Mean-pool a volume by whole factors along its own axes (anti-aliasing before a coarser resample). */
function pool(vol, f) {
  if (f[0] === 1 && f[1] === 1 && f[2] === 1) return vol;
  const [nx, ny, nz] = vol.dims, mx = Math.max(1, Math.floor(nx / f[0])), my = Math.max(1, Math.floor(ny / f[1])), mz = Math.max(1, Math.floor(nz / f[2]));
  const out = new Int16Array(mx * my * mz), acc = new Float32Array(mx * my), n = f[0] * f[1] * f[2], d = vol.data;
  for (let k = 0; k < mz; k++) {
    acc.fill(0);
    for (let c = 0; c < f[2]; c++) for (let y = 0; y < my * f[1]; y++) {
      let s = nx * (y + ny * (k * f[2] + c)); const o = mx * Math.floor(y / f[1]);
      for (let i = 0; i < mx; i++) { let t = 0; for (let a = 0; a < f[0]; a++) t += d[s++]; acc[o + i] += t; }
    }
    const b = k * mx * my;
    for (let q = 0; q < acc.length; q++) out[b + q] = Math.round(acc[q] / n);
  }
  const sc = (v, a) => v.map((x) => x * f[a]), h = f.map((x) => (x - 1) / 2);
  return { data: out, dims: [mx, my, mz], origin: indexToWorld(vol, h[0], h[1], h[2]), stepX: sc(vol.stepX, 0), stepY: sc(vol.stepY, 1), stepZ: sc(vol.stepZ, 2) };
}

/**
 * Resample a volume onto an isotropic, axis-aligned grid covering `box` (LPS mm). mirror: flip x (left shoulders).
 * Returns { dims, voxel, origin, hu: Int16Array, mirror }; outside the scan = -1024. zFast: z is the fastest axis (network input).
 */
export function resample(vol, box, mm, { mirror = false, zFast = false } = {}) {
  const sp = [vol.stepX, vol.stepY, vol.stepZ].map(len3), V = pool(vol, sp.map((s) => Math.max(1, Math.floor(mm / s + 0.3))));
  const dims = [0, 1, 2].map((a) => Math.max(1, Math.round((box.max[a] - box.min[a]) / mm) + 1));
  const [nx, ny, nz] = dims, [vx, vy, vz] = V.dims, D = V.data, plane = vx * vy;
  const hu = new Int16Array(nx * ny * nz);
  const o = worldToIndex(V, box.min), e = (d) => { const p = worldToIndex(V, [box.min[0] + d[0], box.min[1] + d[1], box.min[2] + d[2]]); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; };
  const X = e([mm, 0, 0]), Y = e([0, mm, 0]), Z = e([0, 0, mm]);
  const E = 0.51; // half a voxel beyond the outer centres still belongs to the scan
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) {
    let a = o[0] + j * Y[0] + k * Z[0], b = o[1] + j * Y[1] + k * Z[1], c = o[2] + j * Y[2] + k * Z[2];
    for (let i = 0; i < nx; i++, a += X[0], b += X[1], c += X[2]) {
      const ii = mirror ? nx - 1 - i : i, q = zFast ? k + nz * (j + ny * ii) : ii + nx * (j + ny * k);
      if (a < -E || b < -E || c < -E || a > vx - 1 + E || b > vy - 1 + E || c > vz - 1 + E) { hu[q] = -1024; continue; }
      const x = a < 0 ? 0 : a > vx - 1 ? vx - 1 : a, y = b < 0 ? 0 : b > vy - 1 ? vy - 1 : b, z = c < 0 ? 0 : c > vz - 1 ? vz - 1 : c;
      const x0 = x | 0, y0 = y | 0, z0 = z | 0, fx = x - x0, fy = y - y0, fz = z - z0;
      const p = x0 + vx * y0 + plane * z0, dx = x0 < vx - 1 ? 1 : 0, dy = y0 < vy - 1 ? vx : 0, dz = z0 < vz - 1 ? plane : 0;
      const u = (D[p] * (1 - fx) + D[p + dx] * fx) * (1 - fy) + (D[p + dy] * (1 - fx) + D[p + dy + dx] * fx) * fy;
      const w = (D[p + dz] * (1 - fx) + D[p + dz + dx] * fx) * (1 - fy) + (D[p + dz + dy] * (1 - fx) + D[p + dz + dy + dx] * fx) * fy;
      hu[q] = Math.round(u * (1 - fz) + w * fz);
    }
  }
  const x0 = mirror ? -(box.min[0] + (nx - 1) * mm) : box.min[0];
  return { dims, voxel: mm, origin: [x0, box.min[1], box.min[2]], hu, mirror };
}

/** Trilinear sample of a typed array on a grid (x fastest); `out` outside. */
export function sample(g, A, p, out = -1024) {
  const [nx, ny, nz] = g.dims, a = (p[0] - g.origin[0]) / g.voxel, b = (p[1] - g.origin[1]) / g.voxel, c = (p[2] - g.origin[2]) / g.voxel;
  if (!(a >= 0 && b >= 0 && c >= 0 && a < nx - 1 && b < ny - 1 && c < nz - 1)) return out;
  const i = a | 0, j = b | 0, k = c | 0, x = a - i, y = b - j, z = c - k, v = i + nx * (j + ny * k), s = nx * ny;
  const l0 = (A[v] * (1 - x) + A[v + 1] * x) * (1 - y) + (A[v + nx] * (1 - x) + A[v + nx + 1] * x) * y;
  const l1 = (A[v + s] * (1 - x) + A[v + s + 1] * x) * (1 - y) + (A[v + s + nx] * (1 - x) + A[v + s + nx + 1] * x) * y;
  return l0 * (1 - z) + l1 * z;
}
/** Nearest-voxel value; `out` outside. */
export function nearest(g, A, p, out = 0) {
  const i = Math.round((p[0] - g.origin[0]) / g.voxel), j = Math.round((p[1] - g.origin[1]) / g.voxel), k = Math.round((p[2] - g.origin[2]) / g.voxel), [nx, ny, nz] = g.dims;
  return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? out : A[i + nx * (j + ny * k)];
}
