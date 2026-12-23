// CT slices through the planned implant: three planes that follow the component, with the outlines of implants and bone cuts.
import { sliceMesh } from '../implants/geometry.js';
import { sub, dot, madd, cross, unit, mul, add } from '../shoulder/vec.js';
import { el } from './dom.js';
import { FLAT_COLOR } from './xray.js';

const HALF = 46; // mm from the centre to the edge of a pane
export const WINDOWS = { bone: { t: 'Bone', lo: -250, hi: 1250 }, soft: { t: 'Soft tissue', lo: -140, hi: 220 }, wide: { t: 'Wide', lo: -800, hi: 1800 } };

/** Planes through a component. right / up are image directions for a right shoulder (a left one is mirrored). */
export function planes(sites, which) {
  if (which === 'glenoid' && sites.glen) {
    const g = sites.glen; return [
      { id: 'cor', label: 'Coronal through the baseplate', o: g.b, right: mul(g.n, -1), up: g.u, n: g.a, range: 20, dir: ['back', 'front'] },
      { id: 'ax', label: 'Axial through the baseplate', o: g.b, right: mul(g.n, -1), up: g.a, n: g.u, range: 22, dir: ['down', 'up'] },
      { id: 'face', label: 'Glenoid face, seen from the side', o: g.b, right: g.a, up: g.u, n: g.n, range: 28, dir: ['medial', 'lateral'], start: -4 },
    ];
  }
  const h = sites.hum, post = unit(cross(h.axis, h.m)), mid = madd(h.o, h.axis, -30);
  return [
    { id: 'cor', label: 'Coronal along the stem', o: mid, right: h.m, up: h.axis, n: mul(post, -1), range: 18, dir: ['back', 'front'], half: 62 },
    { id: 'sag', label: 'Side view along the stem', o: mid, right: mul(post, -1), up: h.axis, n: h.m, range: 18, dir: ['lateral', 'medial'], half: 62 },
    { id: 'ax', label: 'Across the stem', o: h.o, right: h.m, up: mul(post, -1), n: h.axis, range: 100, dir: ['down', 'up'], start: -45, lo: -130, hi: 25, half: 32 },
  ];
}

export class SliceView {
  constructor(root) { this.root = root; this.win = 'bone'; this.off = {}; this.which = 'glenoid'; this.outlines = true; this.panes = []; new ResizeObserver(() => this.draw()).observe(root); }
  setCase(a) { this.a = a; this.off = {}; this.left = a.summary.side === 'L'; }
  setPlan(out, which) { this.out = out; this.cache = null; if (which !== this.which) { this.which = which; this.build(); } this.draw(); }
  show(which) { this.which = which; this.build(); this.draw(); }
  build() {
    this.root.textContent = ''; this.panes = []; if (!this.out) return;
    for (const p of planes(this.out.sites, this.which)) {
      const key = `${this.which}-${p.id}`, start = this.off[key] ?? p.start ?? 0; this.off[key] = start;
      const cv = el('canvas', { 'aria-label': p.label, role: 'img' }), val = el('span', { class: 'sl-v' }), hu = el('span', { class: 'sl-hu' });
      const lo = p.lo ?? -p.range, hi = p.hi ?? p.range, range = el('input', { type: 'range', min: lo, max: hi, step: 0.5, value: start, 'aria-label': `${p.label}: move the plane`, oninput: () => { this.off[key] = +range.value; this.draw(p.id); } });
      const box = el('figure', { class: 'sl' }, el('figcaption', {}, el('b', {}, p.label), hu), el('div', { class: 'sl-c' }, cv), el('div', { class: 'sl-r' }, el('span', {}, p.dir[0]), range, el('span', {}, p.dir[1]), val));
      cv.addEventListener('wheel', (e) => { e.preventDefault(); range.value = Math.min(hi, Math.max(lo, +range.value - Math.sign(e.deltaY) * 0.5)); this.off[key] = +range.value; this.draw(p.id); }, { passive: false });
      cv.addEventListener('pointermove', (e) => { const v = this.probe(key, e); hu.textContent = v == null ? '' : `${v} HU`; }); cv.addEventListener('pointerleave', () => { hu.textContent = ''; });
      this.root.append(box); this.panes.push({ key, id: p.id, cv, val, range });
    }
  }
  plane(key) { const id = key.slice(key.indexOf('-') + 1); return planes(this.out.sites, this.which).find((q) => q.id === id); }
  probe(key, e) { const p = this.plane(key), r = e.currentTarget.getBoundingClientRect(), half = p.half || HALF, x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2, q = add(madd(madd(p.o, p.n, this.off[key]), p.right, (this.left ? -x : x) * half), mul(p.up, y * half)), v = tri(this.a.grid, this.a.hu, q); return v < -2000 ? null : Math.round(v); }
  draw(only = null) {
    if (!this.out || !this.root.clientWidth) return; if (!this.panes.length) this.build();
    for (const p of this.panes) { if (only && p.id !== only) continue; const s = p.cv.parentElement.clientWidth, d = Math.min(2, window.devicePixelRatio || 1); if (!s) continue; const px = Math.round(Math.min(s, 900) * d); if (p.cv.width !== px) { p.cv.width = px; p.cv.height = px; } this.paint(p.cv, p.key, d); p.val.textContent = `${this.off[p.key] > 0 ? '+' : ''}${this.off[p.key]} mm`; }
  }
  /** One pane on a canvas. */
  paint(cv, key, dpr) {
    const p = this.plane(key), half = p.half || HALF, W = cv.width, n = Math.min(460, W), c = cv.getContext('2d'), im = c.createImageData(n, n), { grid, hu } = this.a, w = WINDOWS[this.win], sx = this.left ? -1 : 1, o = madd(p.o, p.n, this.off[key] ?? p.start ?? 0), st = (2 * half) / n;
    for (let y = 0, q = 0; y < n; y++) for (let x = 0; x < n; x++, q += 4) { const a = (-half + (x + 0.5) * st) * sx, b = half - (y + 0.5) * st, v = tri(grid, hu, [o[0] + p.right[0] * a + p.up[0] * b, o[1] + p.right[1] * a + p.up[1] * b, o[2] + p.right[2] * a + p.up[2] * b]), g = v < -2000 ? 14 : Math.max(0, Math.min(255, (255 * (v - w.lo)) / (w.hi - w.lo))); im.data[q] = im.data[q + 1] = im.data[q + 2] = g; im.data[q + 3] = 255; }
    const t = (this.tmp ||= document.createElement('canvas')); t.width = t.height = n; t.getContext('2d').putImageData(im, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, W, W);
    if (this.outlines) for (const m of this.out.meshes) {
      const seg = sliceMesh(m, o, p.n); if (!seg.length) continue; const k = W / (2 * half), X = (q) => { const d = sub(q, o); return [W / 2 + sx * k * dot(d, p.right), W / 2 - k * dot(d, p.up)]; };
      c.strokeStyle = m.bone ? 'rgba(240,226,190,.55)' : FLAT_COLOR[m.part] || '#fff'; c.lineWidth = (m.bone ? 1 : 1.9) * dpr; c.lineCap = 'round'; c.beginPath(); for (const [a, b] of seg) { c.moveTo(...X(a)); c.lineTo(...X(b)); } c.stroke();
    }
  }
}
/** Trilinear HU; -3000 outside the scan. */
function tri(g, A, p) {
  const [nx, ny, nz] = g.dims, a = (p[0] - g.origin[0]) / g.voxel, b = (p[1] - g.origin[1]) / g.voxel, c = (p[2] - g.origin[2]) / g.voxel; if (!(a >= 0 && b >= 0 && c >= 0 && a < nx - 1 && b < ny - 1 && c < nz - 1)) return -3000;
  const i = a | 0, j = b | 0, k = c | 0, s = a - i, t = b - j, u = c - k, q = i + nx * (j + ny * k), P = nx * ny;
  return ((A[q] * (1 - s) + A[q + 1] * s) * (1 - t) + (A[q + nx] * (1 - s) + A[q + nx + 1] * s) * t) * (1 - u) + ((A[q + P] * (1 - s) + A[q + P + 1] * s) * (1 - t) + (A[q + P + nx] * (1 - s) + A[q + P + nx + 1] * s) * t) * u;
}
