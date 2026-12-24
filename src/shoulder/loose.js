// Pieces of bone that lie in front of the glenoid without being part of it (fracture fragments, loose bodies), and metal: found once per scan.
import { SCAP, HUM, OTHER, components } from './segment.js';
import { edtSquared } from '../core/morph.js';

const NOT = new Uint8Array(256); NOT[0] = 1;
/** Takes loose pieces near the glenoid out of the scapula (they become OTHER). A piece counts as loose when only bridges thinner than about 3.5 mm tie it to
 *  the scapula, which is what remains of a fracture line or of touching bodies at CT resolution. Bumps at the base of
 *  the acromion and coracoid look alike but are smaller and do not lie in front of the joint surface. Returns their volume in ml. */
export function dropLoose(seg, { faceCentre: centre, n: face }, reach = 34, neck = 1.7) {
  const { grid: g, labels: L } = seg, mm = g.voxel, lo = centre.map((v, i) => Math.max(0, Math.floor((v - reach - g.origin[i]) / mm))), hi = centre.map((v, i) => Math.min(g.dims[i] - 1, Math.ceil((v + reach - g.origin[i]) / mm))), d = lo.map((v, i) => hi[i] - v + 1); if (d.some((v) => v < 8)) return 0;
  const [nx, ny, nz] = d, N = nx * ny * nz, at = (x, y, z) => x + lo[0] + g.dims[0] * (y + lo[1] + g.dims[1] * (z + lo[2])), M = new Uint8Array(N); for (let z = 0, q = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, q++) M[q] = L[at(x, y, z)] === SCAP ? 1 : 0;
  const E = new Float32Array(N); edtSquared(M, NOT, d, E, 6); const core = new Uint8Array(N), lim = (neck / mm + 0.5) ** 2; for (let q = 0; q < N; q++) core[q] = M[q] && E[q] > lim ? 1 : 0;
  const cc = components(core, d), n = cc.size.length, edge = new Uint8Array(n), front = new Float64Array(n); for (let z = 0, q = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, q++) if (cc.lab[q]) front[cc.lab[q]] += [x, y, z].reduce((m, v, i) => m + ((v + lo[i]) * mm + g.origin[i] - centre[i]) * face[i], 0);
  for (let z = 0, q = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, q++) if (cc.lab[q] && (x === 0 || y === 0 || z === 0 || x === nx - 1 || y === ny - 1 || z === nz - 1)) edge[cc.lab[q]] = 1; // what runs on beyond the box is the scapula itself, its spine, acromion or coracoid
  const loose = new Uint8Array(n); let any = false; for (let i = 1; i < n; i++) if (!edge[i] && cc.size[i] * mm ** 3 > 220 && front[i] / cc.size[i] > 3) { loose[i] = 1; any = true; } if (!any) return 0;
  // give every voxel of the scapula to the core it is connected to by the shortest way
  const own = new Int32Array(N), queue = new Int32Array(N); let a = 0, b = 0; for (let q = 0; q < N; q++) if (cc.lab[q] && (loose[cc.lab[q]] || edge[cc.lab[q]] || cc.size[cc.lab[q]] * mm ** 3 > 60)) { own[q] = cc.lab[q]; queue[b++] = q; }
  const P = nx * ny; while (a < b) { const q = queue[a++], x = q % nx, y = ((q / nx) | 0) % ny, z = (q / P) | 0; for (const [r, ok] of [[q - 1, x > 0], [q + 1, x < nx - 1], [q - nx, y > 0], [q + nx, y < ny - 1], [q - P, z > 0], [q + P, z < nz - 1]]) if (ok && M[r] && !own[r]) { own[r] = own[q]; queue[b++] = r; } }
  let v = 0; for (let z = 0, q = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, q++) if (own[q] && loose[own[q]]) { L[at(x, y, z)] = OTHER; v++; } return (v * mm ** 3) / 1000;
}

/** Metal in the bones or right beside them (ml): plates, nails, anchors, a joint replacement. Undiluted contrast medium in a vein is as dense. */
export function metal(seg, near = 4) {
  const { grid: g, labels: L, hu } = seg, [nx, ny, nz] = g.dims, r = Math.round(near / g.voxel), out = { humerus: 0, scapula: 0 };
  for (let z = r, P = nx * ny; z < nz - r; z++) for (let y = r; y < ny - r; y++) for (let x = r; x < nx - r; x++) { const q = x + nx * y + P * z; if (hu[q] < 2300) continue; let l = L[q]; for (const o of [r, -r, r * nx, -r * nx, r * P, -r * P]) if (l !== HUM && l !== SCAP) l = L[q + o]; if (l === HUM) out.humerus++; else if (l === SCAP) out.scapula++; }
  const k = g.voxel ** 3 / 1000; return { humerus: out.humerus * k, scapula: out.scapula * k };
}
/** Is a bone cut off by the upper border of the scan? Area of its section there, mm2; only within `reach` mm of `near`, if given. */
export function cutAtTop(seg, label, near = null, reach = 0) {
  const { grid: g, labels: L } = seg, [nx, ny, nz] = g.dims; let n = 0; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (L[x + nx * (y + ny * (nz - 2))] === label && (!near || Math.hypot(g.origin[0] + x * g.voxel - near[0], g.origin[1] + y * g.voxel - near[1], g.origin[2] + (nz - 2) * g.voxel - near[2]) < reach)) n++; return n * g.voxel ** 2;
}
