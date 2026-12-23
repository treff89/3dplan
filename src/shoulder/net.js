// Small 3D U-Net (3 mm voxels, 2 HU-window channels -> background / scapula / humerus / clavicle), plain JavaScript.
// Trained for this project on the shoulder girdles of the TotalSegmentator v2 dataset (Wasserthal et al. 2023,
// doi:10.5281/zenodo.10047292, CC BY 4.0). Batch norm is folded into the convolutions; weights are int8 per channel.
// Tensors are channel-first with z fastest: index = z + nz * (y + ny * (x + nx * c)), axes in patient LPS.
import { NET } from './net-weights.js';

const b64 = (s) => (typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(s, 'base64')) : Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

let W = null;
/** { name: { co, ci, k, w: Float32Array, b: Float32Array } } */
export function netWeights(net = NET) {
  if (W && net === NET) return W;
  const q = new Int8Array(b64(net.q).buffer), f = new Float32Array(b64(net.f).buffer);
  const out = {};
  let qi = 0, fi = 0;
  for (const [name, co, ci, k] of net.layers) {
    const n = ci * k * k * k, w = new Float32Array(co * n), b = new Float32Array(co);
    for (let c = 0; c < co; c++) { const s = f[fi++]; for (let i = 0; i < n; i++) w[c * n + i] = q[qi++] * s; }
    for (let c = 0; c < co; c++) b[c] = f[fi++];
    out[name] = { co, ci, k, w, b };
  }
  if (net === NET) W = out;
  return out;
}

/** 3x3x3 convolution, padding 1, stride 1 or 2, optional ReLU. t = { c, d: [x, y, z], v }. */
export function conv3(t, L, stride = 1, relu = true) {
  const [X, Y, Z] = t.d, inv = t.v, N = X * Y * Z;
  const ox = Math.ceil(X / stride), oy = Math.ceil(Y / stride), oz = Math.ceil(Z / stride), M = ox * oy * oz;
  const out = new Float32Array(L.co * M);
  const row = new Float32Array(oz);
  for (let c = 0; c < L.co; c++) {
    const wb = c * L.ci * 27, bias = L.b[c];
    for (let i = 0; i < ox; i++) for (let j = 0; j < oy; j++) {
      row.fill(bias);
      for (let ci = 0; ci < L.ci; ci++) for (let a = -1; a <= 1; a++) {
        const x = i * stride + a;
        if (x < 0 || x >= X) continue;
        for (let b = -1; b <= 1; b++) {
          const y = j * stride + b;
          if (y < 0 || y >= Y) continue;
          const p = ci * N + Z * (y + Y * x), wq = wb + 27 * ci + 9 * (a + 1) + 3 * (b + 1);
          const w0 = L.w[wq], w1 = L.w[wq + 1], w2 = L.w[wq + 2];
          if (stride === 1) {
            row[0] += w1 * inv[p] + (Z > 1 ? w2 * inv[p + 1] : 0);
            for (let k = 1; k < oz - 1; k++) row[k] += w0 * inv[p + k - 1] + w1 * inv[p + k] + w2 * inv[p + k + 1];
            if (oz > 1) row[oz - 1] += w0 * inv[p + oz - 2] + w1 * inv[p + oz - 1];
          } else {
            for (let k = 0; k < oz; k++) { const z = 2 * k; row[k] += (z > 0 ? w0 * inv[p + z - 1] : 0) + w1 * inv[p + z] + (z + 1 < Z ? w2 * inv[p + z + 1] : 0); }
          }
        }
      }
      const q = c * M + oz * (j + oy * i);
      if (relu) { for (let k = 0; k < oz; k++) out[q + k] = row[k] > 0 ? row[k] : 0; } else out.set(row, q);
    }
  }
  return { c: L.co, d: [ox, oy, oz], v: out };
}

/** Pointwise convolution. */
function conv1(t, L) {
  const M = t.d[0] * t.d[1] * t.d[2], out = new Float32Array(L.co * M);
  for (let c = 0; c < L.co; c++) {
    const o = out.subarray(c * M, (c + 1) * M); o.fill(L.b[c]);
    for (let ci = 0; ci < L.ci; ci++) { const w = L.w[c * L.ci + ci], q = ci * M; if (w) for (let i = 0; i < M; i++) o[i] += w * t.v[q + i]; }
  }
  return { c: L.co, d: t.d, v: out };
}

/** a + nearest-neighbour upsampling (x2) of b; result in a. */
function addUp(a, b) {
  const [X, Y, Z] = a.d, [bx, by, bz] = b.d, M = X * Y * Z, m = bx * by * bz;
  for (let c = 0; c < a.c; c++) for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) {
    const q = c * M + Z * (y + Y * x), p = c * m + bz * ((y >> 1) + by * (x >> 1));
    for (let z = 0; z < Z; z++) a.v[q + z] += b.v[p + (z >> 1)];
  }
  return a;
}
const addTo = (a, b) => { for (let i = 0; i < a.v.length; i++) a.v[i] += b.v[i]; return a; };

export const NET_MM = 3;
/** hu: Int16/Float32 array on a 3 mm LPS grid (z fastest), dims [x, y, z]. Returns { d, prob: Float32Array (4 channels, padded dims) }. */
export async function runNet(hu, dims, onProgress = () => {}, net = NET) {
  const w = netWeights(net), P = dims.map((n) => Math.ceil(n / 8) * 8), [X, Y, Z] = P, M = X * Y * Z;
  const v = new Float32Array(2 * M);
  for (let i = 0; i < M; i++) { v[i] = -1; v[M + i] = -0.5; } // air
  const clamp = (a, lo, hi) => (a < lo ? lo : a > hi ? hi : a);
  for (let x = 0; x < dims[0]; x++) for (let y = 0; y < dims[1]; y++) for (let z = 0, s = dims[2] * (y + dims[1] * x), q = Z * (y + Y * x); z < dims[2]; z++) {
    const h = hu[s + z];
    v[q + z] = clamp((h + 150) / 250, -1, 1.6); v[M + q + z] = clamp((h - 100) / 500, -0.5, 2.5);
  }
  const step = async (f) => { onProgress(f); await new Promise((r) => setTimeout(r, 0)); };
  const a = conv3({ c: 2, d: P, v }, w.a); await step(0.12);
  const b = conv3(conv3(a, w.b0, 2), w.b1); await step(0.3);
  let c = conv3(b, w.c0, 2); c = addTo(conv3(conv3(c, w.c1), w.c2), c); await step(0.42);
  let d = conv3(c, w.d0, 2); d = addTo(conv3(conv3(d, w.d1), w.d2), d); await step(0.48);
  const c2 = conv3(addUp(c, conv1(d, w.u2)), w.e2); await step(0.54);
  const b2 = conv3(addUp(b, conv1(c2, w.u1)), w.e1); await step(0.7);
  const a2 = conv3(addUp(a, conv1(b2, w.u0)), w.e0); await step(0.95);
  const o = conv1(a2, w.o), p = o.v;
  for (let i = 0; i < M; i++) {
    const e0 = p[i], e1 = p[M + i], e2 = p[2 * M + i], e3 = p[3 * M + i], m = Math.max(e0, e1, e2, e3);
    const x0 = Math.exp(e0 - m), x1 = Math.exp(e1 - m), x2 = Math.exp(e2 - m), x3 = Math.exp(e3 - m), s = x0 + x1 + x2 + x3;
    p[i] = x0 / s; p[M + i] = x1 / s; p[2 * M + i] = x2 / s; p[3 * M + i] = x3 / s;
  }
  return { d: P, prob: p };
}
