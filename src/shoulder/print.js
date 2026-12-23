// Files for 3D printing the planned final position: the scapula side as scanned, the humeral side reduced onto it, so
// the two files opened together show the joint. Solids are a true union made on a voxel field (positive = inside).
import { zipSync, strToU8 } from 'fflate';
import { marchingCubes } from '../core/mcubes.js';
import { taubinSmooth, meshComponents, compactMesh, edgeCheck } from '../core/meshops.js';
import { exportSTL } from '../core/export.js';
import { glenoidMeshes, humeralMeshes, moveMesh } from '../implants/geometry.js';
import { glenoidEdits, humeralEdits } from './plan.js';
import { restPose, posturePlan } from './case.js';
import { mvec, sub } from './vec.js';

const S = 100; // field units per mm, as in mesh.js
const MAX_VOXELS = 30e6;
const BAND = 1.5; // half-width of the exact distance around implant surfaces, in voxels
const FRAGMENT_MM3 = 200;

/** Smallest box around a bone field's inside voxels and the implant meshes, on an isotropic grid. */
function makeGrid(bones, meshes, voxel) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const grow = (x, y, z) => { if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x; if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y; if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z; };
  for (const { field: f } of bones) {
    const [nx, ny, nz] = f.dims;
    for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) if (f.F[q] > 0) grow(f.origin[0] + i * f.voxel, f.origin[1] + j * f.voxel, f.origin[2] + k * f.voxel);
  }
  for (const m of meshes) for (let i = 0; i < m.positions.length; i += 3) grow(m.positions[i], m.positions[i + 1], m.positions[i + 2]);
  if (!(hi[0] >= lo[0])) throw new Error('nothing to print');
  const ext = hi.map((v, a) => v - lo[a]);
  let h = voxel, dims;
  for (;;) { dims = ext.map((e) => Math.ceil(e / h) + 7); if (dims[0] * dims[1] * dims[2] <= MAX_VOXELS) break; h *= 1.03; }
  return { dims, h, origin: lo.map((v) => v - 3 * h) };
}

/** Trilinear resampling of a bone field onto the grid, with the surgical edits applied at full sharpness. */
function addBone(F, grid, { field: f, edits = [] }) {
  const { dims: [nx, ny, nz], h, origin: o } = grid, [bx, by] = f.dims, bp = bx * by, B = f.F;
  const axis = (a, n) => { const i0 = new Int32Array(n), t = new Float32Array(n); for (let i = 0; i < n; i++) { const u = (o[a] + i * h - f.origin[a]) / f.voxel, c = Math.floor(u); if (c < 0 || c >= f.dims[a] - 1) i0[i] = -1; else { i0[i] = c; t[i] = u - c; } } return [i0, t]; };
  const [ix, tx] = axis(0, nx), [iy, ty] = axis(1, ny), [iz, tz] = axis(2, nz), p = [0, 0, 0];
  for (let k = 0; k < nz; k++) {
    if (iz[k] < 0) continue;
    p[2] = o[2] + k * h;
    for (let j = 0; j < ny; j++) {
      if (iy[j] < 0) continue;
      p[1] = o[1] + j * h;
      const near = edits.filter((e) => !e.box || (p[1] >= e.box.min[1] - 1 && p[1] <= e.box.max[1] + 1 && p[2] >= e.box.min[2] - 1 && p[2] <= e.box.max[2] + 1));
      for (let i = 0; i < nx; i++) {
        if (ix[i] < 0) continue;
        const b = ix[i] + bx * iy[j] + bp * iz[k], u = tx[i], v = ty[j], w = tz[k];
        const c00 = B[b] + u * (B[b + 1] - B[b]), c10 = B[b + bx] + u * (B[b + bx + 1] - B[b + bx]), c01 = B[b + bp] + u * (B[b + bp + 1] - B[b + bp]), c11 = B[b + bp + bx] + u * (B[b + bp + bx + 1] - B[b + bp + bx]);
        const c0 = c00 + v * (c10 - c00);
        let val = c0 + w * (c01 + v * (c11 - c01) - c0);
        const q = i + nx * (j + ny * k);
        if (val <= F[q]) continue;
        if (val > -60 && near.length) {
          p[0] = o[0] + i * h;
          for (const e of near) if (!e.box || (p[0] >= e.box.min[0] - 1 && p[0] <= e.box.max[0] + 1)) { const s = e.sdf(p) * S; if (s < val) val = s; }
        }
        if (val > F[q]) F[q] = Math.round(val);
      }
    }
  }
}

function distSq(px, py, pz, T) {
  const [ax, ay, az, abx, aby, abz, acx, acy, acz] = T, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  let v, w;
  if (d1 <= 0 && d2 <= 0) { v = 0; w = 0; } else {
    const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
    const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d3 >= 0 && d4 <= d3) { v = 1; w = 0; } else if (d6 >= 0 && d5 <= d6) { v = 0; w = 1; }
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3); w = 0; }
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = 0; w = d2 / (d2 - d6); }
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + (d5 - d6)); v = 1 - w; }
    else { const den = 1 / (va + vb + vc); v = vb * den; w = vc * den; }
  }
  const dx = apx - abx * v - acx * w, dy = apy - aby * v - acy * w, dz = apz - abz * v - acz * w;
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Signed distance of one closed mesh, clamped to the band, max-combined into F (if given); touch marks the voxels the
 * implant reaches. inflate (mm) closes the hairline slit between an implant and the hole drilled to its own size.
 */
function addImplant(F, touch, grid, mesh, inflate = 0) {
  const { dims, h, origin: o } = grid, P = mesh.positions, I = mesh.indices, band = BAND * h + inflate;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
  const i0 = lo.map((v, a) => Math.max(0, Math.floor((v - band - o[a]) / h))), n = hi.map((v, a) => Math.min(dims[a] - 1, Math.ceil((v + band - o[a]) / h)) - i0[a] + 1);
  const g = i0.map((v, a) => o[a] + v * h), step = [1, n[0], n[0] * n[1]];
  const D = new Float32Array(n[0] * n[1] * n[2]).fill(band * band);
  const cross = Array.from({ length: n[1] * n[2] }, () => null);
  const T = new Float64Array(9);
  for (let t = 0; t < I.length; t += 3) {
    const A = [0, 1, 2].map((c) => P[3 * I[t] + c]), B = [0, 1, 2].map((c) => P[3 * I[t + 1] + c]), C = [0, 1, 2].map((c) => P[3 * I[t + 2] + c]);
    for (let c = 0; c < 3; c++) { T[c] = A[c]; T[3 + c] = B[c] - A[c]; T[6 + c] = C[c] - A[c]; }
    const N = [T[4] * T[8] - T[5] * T[7], T[5] * T[6] - T[3] * T[8], T[3] * T[7] - T[4] * T[6]], len = Math.hypot(...N);
    if (len < 1e-12) continue;
    // distance: walk the two flat axes and only the slab around the triangle's plane along the steep one
    const w = Math.abs(N[0]) > Math.abs(N[1]) ? (Math.abs(N[0]) > Math.abs(N[2]) ? 0 : 2) : Math.abs(N[1]) > Math.abs(N[2]) ? 1 : 2, u = (w + 1) % 3, v = (w + 2) % 3;
    const range = (c, a, b) => [Math.max(0, Math.ceil((a - g[c]) / h)), Math.min(n[c] - 1, Math.floor((b - g[c]) / h))];
    const [u0, u1] = range(u, Math.min(A[u], B[u], C[u]) - band, Math.max(A[u], B[u], C[u]) + band), [v0, v1] = range(v, Math.min(A[v], B[v], C[v]) - band, Math.max(A[v], B[v], C[v]) + band);
    const half = (band * len) / Math.abs(N[w]), wmin = Math.min(A[w], B[w], C[w]) - band, wmax = Math.max(A[w], B[w], C[w]) + band, p = [0, 0, 0];
    for (let b = v0; b <= v1; b++) {
      p[v] = g[v] + b * h;
      for (let a = u0; a <= u1; a++) {
        p[u] = g[u] + a * h;
        const at = A[w] - (N[u] * (p[u] - A[u]) + N[v] * (p[v] - A[v])) / N[w], [w0, w1] = range(w, Math.max(wmin, at - half), Math.min(wmax, at + half));
        for (let c = w0; c <= w1; c++) {
          p[w] = g[w] + c * h;
          const q = a * step[u] + b * step[v] + c * step[w], d = distSq(p[0], p[1], p[2], T);
          if (d < D[q]) D[q] = d;
        }
      }
    }
    // crossings of the x scanlines; the tiny offset keeps a line from running exactly along a shared edge
    if (Math.abs(N[0]) < 1e-12) continue;
    const jy = 1.37e-5, jz = 2.91e-5;
    const j0 = Math.max(0, Math.ceil((Math.min(A[1], B[1], C[1]) - g[1] - jy) / h)), j1 = Math.min(n[1] - 1, Math.floor((Math.max(A[1], B[1], C[1]) - g[1] - jy) / h));
    const k0 = Math.max(0, Math.ceil((Math.min(A[2], B[2], C[2]) - g[2] - jz) / h)), k1 = Math.min(n[2] - 1, Math.floor((Math.max(A[2], B[2], C[2]) - g[2] - jz) / h));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) {
      const y = g[1] + j * h + jy, z = g[2] + k * h + jz;
      const e = (P0, P1) => (P1[1] - P0[1]) * (z - P0[2]) - (P1[2] - P0[2]) * (y - P0[1]);
      const ea = e(B, C), eb = e(C, A), ec = e(A, B);
      if (!((ea > 0 && eb > 0 && ec > 0) || (ea < 0 && eb < 0 && ec < 0))) continue;
      const x = A[0] - (N[1] * (y - A[1]) + N[2] * (z - A[2])) / N[0], row = j + n[1] * k;
      (cross[row] || (cross[row] = [])).push([x, N[0] > 0 ? 1 : -1]);
    }
  }
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) {
    const row = cross[j + n[1] * k];
    if (row) row.sort((a, b) => a[0] - b[0]);
    let wind = 0, next = 0;
    for (let i = 0; i < n[0]; i++) {
      if (row) while (next < row.length && row[next][0] < g[0] + i * h) wind += row[next++][1];
      const d = Math.sqrt(D[i + n[0] * (j + n[1] * k)]), sd = (wind ? d : -d) + inflate;
      if (sd <= -h) continue;
      const q = i0[0] + i + dims[0] * (i0[1] + j + dims[1] * (i0[2] + k));
      if (touch) touch[q] = 1;
      if (F) { const val = Math.round(Math.min(sd, band) * S); if (val > F[q]) F[q] = val; }
    }
  }
}

/** Turn every outside voxel that cannot be reached from the border into inside: a print must hold no sealed voids. */
export function fillVoids(F, [nx, ny, nz]) {
  const N = F.length, nxy = nx * ny, seen = new Uint8Array(N), queue = new Int32Array(N);
  let tail = 0;
  const visit = (q) => { if (!seen[q] && F[q] < 0) { seen[q] = 1; queue[tail++] = q; } };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!i || !j || !k || i === nx - 1 || j === ny - 1 || k === nz - 1) visit(i + nx * (j + ny * k));
  for (let head = 0; head < tail; head++) {
    const q = queue[head], i = q % nx, j = ((q / nx) | 0) % ny, k = (q / nxy) | 0;
    if (i) visit(q - 1); if (i < nx - 1) visit(q + 1);
    if (j) visit(q - nx); if (j < ny - 1) visit(q + nx);
    if (k) visit(q - nxy); if (k < nz - 1) visit(q + nxy);
  }
  let filled = 0;
  for (let q = 0; q < N; q++) if (F[q] < 0 && !seen[q]) { F[q] = S; filled++; }
  return filled;
}

/** Surface of a field, without cavity shells and without loose crumbs that no implant reaches. */
function surface(F, touch, grid) {
  const { dims, h, origin: o } = grid;
  fillVoids(F, dims);
  // values next to zero would give slivers that collapse when a slicer welds the STL's vertices
  for (let q = 0; q < F.length; q++) if (F[q] > -2 && F[q] < 2) F[q] = F[q] > 0 ? 2 : -2;
  const mc = marchingCubes(F, dims, null), pos = new Float32Array(mc.positions), idx = new Uint32Array(mc.indices), nv = pos.length / 3;
  const { count, comp } = meshComponents(idx, nv), vol = new Float64Array(count), held = new Uint8Array(count);
  for (let v = 0; v < nv; v++) if (!held[comp[v]] && touch[Math.round(pos[3 * v]) + dims[0] * (Math.round(pos[3 * v + 1]) + dims[1] * Math.round(pos[3 * v + 2]))]) held[comp[v]] = 1;
  for (let t = 0; t < idx.length; t += 3) vol[comp[idx[t]]] += tetra(pos, idx, t);
  const keep = [...vol].map((v, c) => v > 0 && (v >= FRAGMENT_MM3 * (1 / h) ** 3 || !!held[c]));
  let m = 0;
  for (let t = 0; t < idx.length; t += 3) if (keep[comp[idx[t]]]) { idx[m++] = idx[t]; idx[m++] = idx[t + 1]; idx[m++] = idx[t + 2]; }
  const out = compactMesh(pos, idx.subarray(0, m));
  for (let i = 0; i < out.positions.length; i++) out.positions[i] = o[i % 3] + out.positions[i] * h;
  taubinSmooth(out.positions, out.indices, 2);
  return { positions: out.positions, indices: out.indices };
}

function tetra(P, I, t) {
  const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2];
  return (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6;
}
export const volumeOf = (m) => { let v = 0; for (let t = 0; t < m.indices.length; t += 3) v += tetra(m.positions, m.indices, t); return v; };

function concat(meshes) {
  const positions = new Float32Array(meshes.reduce((a, m) => a + m.positions.length, 0)), indices = new Uint32Array(meshes.reduce((a, m) => a + m.indices.length, 0));
  let p = 0, i = 0;
  for (const m of meshes) { positions.set(m.positions, p); for (let k = 0; k < m.indices.length; k++) indices[i + k] = m.indices[k] + p / 3; p += m.positions.length; i += m.indices.length; }
  return { positions, indices };
}

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>`;
const RELS = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>`;

const fmt = (v) => String(Math.round(v * 10000) / 10000 || 0);
/** 3MF with one named object per mesh; several are grouped into one assembly so they keep their relative position. */
export function write3MF(objects, title = '3dplan') {
  const chunks = [], put = (s) => chunks.push(strToU8(s)), CH = 20000;
  put(`<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n<metadata name="Title">${title}</metadata>\n<metadata name="Application">3dplan</metadata>\n<resources>\n`);
  objects.forEach(({ name, positions: P, indices: I }, k) => {
    put(`<object id="${k + 1}" type="model" name="${name}">\n<mesh>\n<vertices>\n`);
    for (let v0 = 0; v0 < P.length; v0 += 3 * CH) { let s = ''; for (let v = v0; v < Math.min(P.length, v0 + 3 * CH); v += 3) s += `<vertex x="${fmt(P[v])}" y="${fmt(P[v + 1])}" z="${fmt(P[v + 2])}"/>\n`; put(s); }
    put('</vertices>\n<triangles>\n');
    for (let t0 = 0; t0 < I.length; t0 += 3 * CH) { let s = ''; for (let t = t0; t < Math.min(I.length, t0 + 3 * CH); t += 3) s += `<triangle v1="${I[t]}" v2="${I[t + 1]}" v3="${I[t + 2]}"/>\n`; put(s); }
    put('</triangles>\n</mesh>\n</object>\n');
  });
  let item = 1;
  if (objects.length > 1) { item = objects.length + 1; put(`<object id="${item}" type="model" name="${title}">\n<components>\n${objects.map((_, k) => `<component objectid="${k + 1}"/>\n`).join('')}</components>\n</object>\n`); }
  put(`</resources>\n<build>\n<item objectid="${item}"/>\n</build>\n</model>\n`);
  const model = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0));
  let o = 0;
  for (const c of chunks) { model.set(c, o); o += c.length; }
  return zipSync({ '[Content_Types].xml': strToU8(CONTENT_TYPES), '_rels/.rels': strToU8(RELS), '3D/3dmodel.model': model }, { level: 6 });
}

/**
 * components: [{ name, field, edits }] for bone and [{ name, meshes, inflate }] for implants (closed meshes).
 * solid: one union of everything; otherwise each component stays its own object (implants keep their exact surfaces).
 * place(mesh) moves the finished meshes into the common coordinate system.
 */
export function buildPrint(components, { solid = true, voxel = 0.5, place = (m) => m } = {}, onProgress = () => {}) {
  const bones = components.filter((c) => c.field), implants = components.filter((c) => c.meshes);
  const grid = makeGrid(bones, implants.flatMap((c) => c.meshes), voxel);
  const touch = new Uint8Array(grid.dims[0] * grid.dims[1] * grid.dims[2]);
  const blank = () => new Int16Array(touch.length).fill(-Math.round(BAND * grid.h * S));
  const objects = [];
  if (solid) {
    const F = blank();
    onProgress(0.2, 'Shaping the bone');
    for (const b of bones) addBone(F, grid, b);
    onProgress(0.4, 'Joining the implants');
    for (const c of implants) for (const m of c.meshes) addImplant(F, touch, grid, m, c.inflate);
    onProgress(0.6, 'Building the surface');
    objects.push({ name: components.map((c) => c.name).join(' + '), ...surface(F, touch, grid) });
  } else {
    onProgress(0.2, 'Shaping the bone');
    for (const c of implants) for (const m of c.meshes) addImplant(null, touch, grid, m);
    for (const b of bones) { const F = blank(); addBone(F, grid, b); objects.push({ name: b.name, ...surface(F, touch, grid) }); }
    for (const c of implants) objects.push({ name: c.name, ...concat(c.meshes) });
  }
  return { objects: objects.map((m) => ({ ...place(m), name: m.name })), voxel: grid.h };
}

/** Mirror across x = 0 and turn the triangles so their normals still point outwards. */
export function mirrorX(m) {
  const positions = m.positions.slice(), indices = m.indices.slice();
  for (let i = 0; i < positions.length; i += 3) positions[i] = -positions[i];
  for (let t = 0; t < indices.length; t += 3) { indices[t + 1] = m.indices[t + 2]; indices[t + 2] = m.indices[t + 1]; }
  return { ...m, positions, indices };
}

const OBJECT_NAMES = { screw: 'screws', body: 'stem body' };
const INFLATE = { baseplate: 0.1, post: 0.3, screws: 0.3 };
function implantComponents(meshes) {
  const by = new Map();
  for (const m of meshes) { const name = OBJECT_NAMES[m.part] || m.part; if (!by.has(name)) by.set(name, { name, meshes: [], inflate: INFLATE[name] || 0 }); by.get(name).meshes.push(m); }
  return [...by.values()];
}

export function printModel(cx, plan, ev, { part, format, solid = true, voxel = 0.5, clavicle = false } = {}, onProgress = () => {}) {
  if (part !== 'scapula' && part !== 'humerus') throw new Error(`unknown part: ${part}`);
  if (format !== 'stl' && format !== '3mf') throw new Error(`unknown format: ${format}`);
  const surfaces = cx.an.surfaces, union = solid || format === 'stl', components = [];
  let place = (m) => m;
  if (part === 'scapula') {
    components.push({ name: 'bone', field: surfaces.scapula.field, edits: ev.ge ? glenoidEdits(ev.ge.g) : [] });
    if (clavicle && surfaces.clavicle) components.push({ name: 'clavicle', field: surfaces.clavicle.field });
    if (ev.ge) components.push(...implantComponents(glenoidMeshes(ev.ge.g)));
  } else {
    components.push({ name: 'bone', field: surfaces.humerus.field, edits: humeralEdits(cx, ev.h) }, ...implantComponents(humeralMeshes(ev.h)));
    const M = restPose(cx, plan, { ...posturePlan(cx), ...(plan.rom || {}) }), t = sub(ev.C, mvec(M, ev.h.centre));
    place = (m) => moveMesh(m, M, t);
  }
  const side = cx.seg.side === 'L' || cx.seg.mirror ? 'L' : 'R';
  if (side === 'L') { const move = place; place = (m) => mirrorX(move(m)); }
  const { objects } = buildPrint(components, { solid: union, voxel, place }, onProgress);
  onProgress(0.85, 'Writing the file');
  const watertight = objects.every((m) => { const c = edgeCheck(m.indices, m.positions.length / 3); return m.indices.length > 0 && !c.boundaryEdges && !c.nonManifoldEdges; });
  const bytes = format === 'stl' ? exportSTL(objects[0], { header: `3dplan ${part} ${side}, mm` }) : write3MF(objects, `3dplan ${part} ${side}`);
  return {
    bytes, name: `3dplan-${part}-${side}.${format}`, watertight, parts: components.map((c) => c.name),
    triangles: objects.reduce((a, m) => a + m.indices.length / 3, 0), volumeMl: objects.reduce((a, m) => a + volumeOf(m), 0) / 1000,
  };
}
