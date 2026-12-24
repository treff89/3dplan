// X-ray view: a radiograph computed from the CT with the planned implants projected on it, and the LSA / DSA angles.
import { sub, dot, add, mvec } from '../shoulder/vec.js';

export const FLAT_COLOR = { baseplate: '#8fb7e8', post: '#8fb7e8', screw: '#a8c4e6', glenosphere: '#5d9df0', stem: '#e09a4a', body: '#e6b06c', tray: '#efb16a', liner: '#ffe2a8', head: '#c7cdd6' };

export class XrayView {
  constructor(canvas) {
    this.canvas = canvas; this.zoom = 1; this.pan = [0, 0]; this.img = null; this.implants = true; this.angles = true; this.fit = true; this.circle = null; this.dim = 0.62;
    new ResizeObserver(() => this.draw()).observe(canvas.parentElement);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); const r = canvas.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2 - this.pan[0], y = e.clientY - r.top - r.height / 2 - this.pan[1], z = Math.min(8, Math.max(1, this.zoom * Math.exp(-e.deltaY * 0.0015))), k = z / this.zoom; this.pan = z === 1 ? [0, 0] : [this.pan[0] + x * (1 - k), this.pan[1] + y * (1 - k)]; this.zoom = z; this.draw(); }, { passive: false });
    canvas.addEventListener('pointerdown', (e) => { this.d = [e.clientX, e.clientY, ...this.pan]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!this.d) return; this.pan = [this.d[2] + e.clientX - this.d[0], this.d[3] + e.clientY - this.d[1]]; this.draw(); });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { this.d = null; });
    canvas.addEventListener('dblclick', () => { this.zoom = 1; this.pan = [0, 0]; this.draw(); });
  }
  /** r: result of the worker's drr message; out: evaluated plan; left: mirror for a left shoulder. */
  set(r, out, left) {
    const c = document.createElement('canvas'); c.width = r.w; c.height = r.h; const x = c.getContext('2d'), im = x.createImageData(r.w, r.h);
    for (let i = 0; i < r.gray.length; i++) { im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = r.gray[i]; im.data[4 * i + 3] = 255; }
    x.putImageData(im, 0, 0); this.r = r; this.out = out; this.left = left; this.img = c; this.draw();
  }
  resize() { const p = this.canvas.parentElement, d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(p.clientWidth * d), h = Math.round(p.clientHeight * d); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } return d; }
  draw() { if (!this.img || !this.canvas.parentElement.clientWidth) return; const d = this.resize(); this.paint(this.canvas, d, this.zoom, this.pan); }
  /** Draw on any canvas (also used for the report). */
  paint(canvas, dpr, zoom = 1, pan = [0, 0], font = 13) {
    const c = canvas.getContext('2d'), r = this.r, W = canvas.width, H = canvas.height, wmm = 2 * r.half[0], hmm = 2 * r.half[1], s = Math.min(W / wmm, H / hmm) * zoom, cx = W / 2 + pan[0] * dpr, cy = H / 2 + pan[1] * dpr, sx = this.left ? -1 : 1;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.setTransform(s * sx, 0, 0, s, cx, cy); c.imageSmoothingQuality = 'high'; c.drawImage(this.img, -r.half[0], -r.half[1], wmm, hmm); c.setTransform(1, 0, 0, 1, 0, 0);
    const V = r.axes, to = (p) => { const d = sub(p, r.centre); return [cx + s * sx * dot(d, V.u), cy - s * dot(d, V.v)]; }, mv = (p) => (r.move ? add(mvec(r.move.M, sub(p, r.move.from)), r.move.to) : p);
    if (!r.before && this.out) {
      if (this.implants) for (const m of this.out.meshes) if (!m.bone) this._shape(c, m, m.side === 'humerus' ? (p) => to(mv(p)) : to, FLAT_COLOR[m.part] || '#bbb', dpr);
      if (this.angles && r.name === 'ap' && this.out.sites.angles) this._angles(c, to, dpr, font);
    }
    if (this.fit && this.circle) { const [x, y] = to(r.before ? this.circle.c : mv(this.circle.c)); c.strokeStyle = '#45d6e8'; c.fillStyle = '#45d6e8'; c.lineWidth = 1.6 * dpr; c.beginPath(); c.arc(x, y, this.circle.r * s, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 2.2 * dpr, 0, 7); c.fill(); }
    const lab = (t, x, y, a) => { c.font = `600 ${font * dpr}px system-ui, sans-serif`; c.textAlign = a; c.fillStyle = 'rgba(232,236,241,.85)'; c.fillText(t, x, y); };
    lab(this.left ? 'L' : 'R', W - 14 * dpr, 24 * dpr, 'right');
  }
  _shape(c, m, to, color, dpr) { // silhouette: every triangle that faces the viewer, filled as one shape
    const P = m.positions, F = m.indices, q = new Float32Array((P.length / 3) * 2); for (let i = 0, j = 0; i < P.length; i += 3, j += 2) { const t = to([P[i], P[i + 1], P[i + 2]]); q[j] = t[0]; q[j + 1] = t[1]; }
    c.beginPath(); for (let t = 0; t < F.length; t += 3) { const a = 2 * F[t], b = 2 * F[t + 1], d = 2 * F[t + 2], ar = (q[b] - q[a]) * (q[d + 1] - q[a + 1]) - (q[d] - q[a]) * (q[b + 1] - q[a + 1]); if (ar <= 0) continue; c.moveTo(q[a], q[a + 1]); c.lineTo(q[b], q[b + 1]); c.lineTo(q[d], q[d + 1]); c.closePath(); }
    c.globalAlpha = this.dim; c.fillStyle = color; c.fill('nonzero'); c.globalAlpha = 1; void dpr;
  }
  _angles(c, to, dpr, font) {
    if (!this.out.m.lsa && !this.out.m.dsa) return; // reverse only
    const a = this.out.sites.angles, S = to(a.sgt), A = to(a.acr), L = to(a.gtLat), T = to(a.gtTop), M = this.out.m;
    const line = (pts, col, dash) => { c.strokeStyle = col; c.lineWidth = 1.8 * dpr; c.setLineDash(dash.map((v) => v * dpr)); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.setLineDash([]); };
    line([S, A, L], '#6aa9f2', []); line([A, S, T], '#f0a23b', [6, 4]);
    for (const p of [S, A, L, T]) { c.fillStyle = '#0f1318'; c.beginPath(); c.arc(p[0], p[1], 5 * dpr, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0], p[1], 3 * dpr, 0, 7); c.fill(); }
    const out = this.left ? 1 : -1, tag = (t, p, dx, dy, col) => { c.font = `700 ${font * dpr}px system-ui, sans-serif`; const w = c.measureText(t).width + 26 * dpr, h = (font + 9) * dpr, x = p[0] + dx * dpr - (dx < 0 ? w : 0), y = p[1] + dy * dpr - h / 2; c.fillStyle = 'rgba(10,13,17,.82)'; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x + 6 * dpr, y + h / 2 - 1 * dpr, 11 * dpr, 2 * dpr); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, x + 21 * dpr, y + h / 2); c.textBaseline = 'alphabetic'; };
    const f = (x) => (x && Number.isFinite(x.value) ? `${Math.round(x.value)}°` : '—');
    if (M.lsa) tag(`LSA ${f(M.lsa)}`, A, 14 * out, -20, '#6aa9f2'); if (M.dsa) tag(`DSA ${f(M.dsa)}`, S, -14 * out, -20, '#f0a23b');
  }
}
