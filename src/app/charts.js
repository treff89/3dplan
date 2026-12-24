// Charts: the free-motion map and the muscle comparison. Values are also given as text next to each chart.
import { el, svg, showTip, hideTip } from './dom.js';

export const MAP = { free: '#2f6db5', close: '#d5a13a', hit: '#5b2a2c' };
const PAIR = { native: '#4c93e6', plan: '#d5842a' }; // checked for colour-blind separation on the card surface

/** Elevation (up) against rotation (across): free, close to contact, contact. Click sets the arm. */
export function romMapChart(map, pose, onPick, { offset = 0 } = {}) {
  const { ne, nr, v, el: E, er, step } = map, W = 420, H = 300, L = 44, B = 36, T = 8, R = 8, cw = (W - L - R) / nr, ch = (H - T - B) / ne;
  const cv = el('canvas', { class: 'map-c', tabindex: 0, role: 'img', 'aria-label': `Free motion, elevation ${E[0]} to ${E[1]} degrees against rotation. The table above gives the limits.` }), d = 2; cv.width = W * d; cv.height = H * d;
  const c = cv.getContext('2d'); c.scale(d, d); const X = (r) => L + ((r - er[0]) / step) * cw, Y = (e) => H - B - ((e - E[0]) / step) * ch - ch;
  for (let i = 0; i < ne; i++) for (let j = 0; j < nr; j++) { const q = v[i * nr + j] / 2; c.fillStyle = q < 0 ? MAP.hit : q < 2 ? MAP.close : MAP.free; c.fillRect(L + j * cw, H - B - (i + 1) * ch, cw + 0.4, ch + 0.4); if (q < 0) { c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(L + j * cw, H - B - i * ch); c.lineTo(L + (j + 1) * cw, H - B - (i + 1) * ch); c.stroke(); } }
  c.fillStyle = '#9aa6b4'; c.font = '11px system-ui, sans-serif'; c.textAlign = 'center';
  for (let r = er[0]; r <= er[1]; r += 30) c.fillText(r ? `${Math.abs(r)}°` : '0°', X(r) + cw / 2, H - B + 14);
  c.fillText('← internal rotation · external rotation →', (L + W - R) / 2, H - 5); c.textAlign = 'right';
  for (let e = 0; e <= E[1]; e += 30) c.fillText(`${e - offset}°`, L - 5, Y(e) + ch / 2 + 4);
  c.save(); c.translate(11, (H - B) / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText(map.plane === 90 ? 'flexion' : 'abduction', 0, 0); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(0) + cw / 2, T); c.lineTo(X(0) + cw / 2, H - B); c.moveTo(L, Y(0) + ch / 2); c.lineTo(W - R, Y(0) + ch / 2); c.stroke();
  if (pose && pose.el >= E[0] && pose.el <= E[1] && Math.abs(pose.er) <= er[1]) { const x = X(pose.er) + cw / 2, y = Y(pose.el) + ch / 2; c.fillStyle = '#0f1318'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
  const at = (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H, j = Math.floor((x - L) / cw), i = Math.floor((H - B - y) / ch); return i >= 0 && j >= 0 && i < ne && j < nr ? { el: E[0] + i * step, er: er[0] + j * step, q: v[i * nr + j] / 2 } : null; };
  const rot = (r) => (r ? `${Math.abs(r)}° ${r > 0 ? 'external' : 'internal'}` : '0° rotation');
  cv.addEventListener('pointermove', (e) => { const p = at(e); if (p) showTip(e, null, [[p.q < 0 ? 'Contact' : p.q >= 50 ? 'Free' : `${p.q} mm free`, `${p.el - offset}° ${map.plane === 90 ? (p.el < 0 ? 'extension' : 'flexion') : p.el < 0 ? 'adduction' : 'abduction'}, ${rot(p.er)}`]]); else hideTip(); });
  cv.addEventListener('pointerleave', hideTip); cv.addEventListener('click', (e) => { const p = at(e); if (p) onPick(p); });
  cv.addEventListener('keydown', (e) => { const k = { ArrowUp: [step, 0], ArrowDown: [-step, 0], ArrowLeft: [0, -step], ArrowRight: [0, step] }[e.key]; if (!k || !pose) return; e.preventDefault(); onPick({ el: Math.max(E[0], Math.min(E[1], pose.el + k[0])), er: Math.max(er[0], Math.min(er[1], pose.er + k[1])) }); });
  const key = (col, t, hatch) => el('span', { class: 'key' }, el('i', { class: hatch ? 'hatch' : '', style: { background: col } }), t);
  return el('figure', { class: 'map' }, cv, el('figcaption', { class: 'keys' }, key(MAP.free, 'Free'), key(MAP.close, 'Under 2 mm'), key(MAP.hit, 'Contact', true), el('span', { class: 'faint' }, 'Click to move the arm there')));
}

/** Native to planned as a pair of dots per muscle. rows: [{ label, a, b }] */
export function dumbbell(rows, { unit = ' mm', digits = 0, zero = 'lowers the arm', pos = 'lifts the arm' } = {}) {
  const W = 420, rh = 26, L = 118, R = 14, T = 20, H = T + rows.length * rh + 22, all = rows.flatMap((r) => [r.a, r.b]).filter(Number.isFinite), lo = Math.min(0, ...all), hi = Math.max(10, ...all), st = hi - lo > 80 ? 25 : hi - lo > 40 ? 20 : 10, a0 = Math.floor(lo / st) * st, a1 = Math.ceil(hi / st) * st, X = (v) => L + ((v - a0) / (a1 - a0)) * (W - L - R), g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dumb', role: 'img', 'aria-label': 'Leverage of each muscle before and after; the table below has the numbers' });
  for (let v = a0; v <= a1; v += st) g.append(svg('line', { x1: X(v), x2: X(v), y1: T - 4, y2: H - 20, class: v === 0 ? 'ax0' : 'ax' }), svg('text', { x: X(v), y: H - 6, 'text-anchor': 'middle', class: 'axt' }, `${v}`));
  if (a0 < 0) g.append(svg('text', { x: X(0) - 6, y: 11, 'text-anchor': 'end', class: 'axt' }, `← ${zero}`)); g.append(svg('text', { x: X(0) + 6, y: 11, class: 'axt' }, `${pos} →`));
  rows.forEach((r, i) => {
    const y = T + i * rh + rh / 2, f = (v) => `${v.toFixed(digits)}${unit}`; if (!Number.isFinite(r.a) || !Number.isFinite(r.b)) return;
    const tip = (e) => showTip(e, r.label, [[f(r.a), 'before surgery', PAIR.native], [f(r.b), 'planned', PAIR.plan]]);
    g.append(svg('text', { x: L - 10, y: y + 4, 'text-anchor': 'end', class: 'lab' }, r.label), svg('line', { x1: X(r.a), x2: X(r.b), y1: y, y2: y, class: 'dumb-l' }), svg('circle', { cx: X(r.a), cy: y, r: 5, fill: PAIR.native, class: 'ring' }), svg('circle', { cx: X(r.b), cy: y, r: 5, fill: PAIR.plan, class: 'ring' }));
    const hit = svg('rect', { x: 0, y: y - rh / 2, width: W, height: rh, fill: 'transparent', tabindex: 0, 'aria-label': `${r.label}: ${f(r.a)} before, ${f(r.b)} planned` }); hit.addEventListener('pointermove', tip); hit.addEventListener('focus', tip); hit.addEventListener('pointerleave', hideTip); hit.addEventListener('blur', hideTip); g.append(hit);
  });
  return el('figure', { class: 'map' }, g, el('figcaption', { class: 'keys' }, el('span', { class: 'key' }, el('i', { class: 'dot', style: { background: PAIR.native } }), 'Before surgery'), el('span', { class: 'key' }, el('i', { class: 'dot', style: { background: PAIR.plan } }), 'Planned')));
}

/** Colours of fibre length: slack, near the best length, stretched, over-stretched. */
export const STRETCH = [[1.0, '#4c93e6', 'slack'], [1.12, '#6fb58c', 'near best length'], [1.24, '#d9b44a', 'stretched'], [1.36, '#e0803a', 'well stretched'], [9, '#d0453a', 'over-stretched']];
export const stretchColour = (v) => STRETCH.find(([x]) => v < x)[1];
/** Two lines over a position, before and planned. rows: [{ x, a, b, name }], parts: [[from, to, label]], band: [lo, hi]. */
export function profileChart(rows, { parts = [], band = null, y = [0, 1], step = 0.1, digits = 2, unit = '', label = '', mark = null } = {}) {
  const W = 420, H = 196, L = 36, R = 8, T = 10, B = 34, x0 = rows[0].x, x1 = rows[rows.length - 1].x, X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R), Y = (v) => T + (1 - (Math.max(y[0], Math.min(y[1], v)) - y[0]) / (y[1] - y[0])) * (H - T - B), g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dumb', role: 'img', 'aria-label': label });
  if (band) g.append(svg('rect', { x: L, width: W - L - R, y: Y(band[1]), height: Y(band[0]) - Y(band[1]), class: 'band-z' }));
  for (let v = y[0]; v <= y[1] + 1e-9; v += step) g.append(svg('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'ax' }), svg('text', { x: L - 5, y: Y(v) + 4, 'text-anchor': 'end', class: 'axt' }, `${v.toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0)}`));
  parts.forEach(([a, b, t], i) => { if (i) g.append(svg('line', { x1: X(a), x2: X(a), y1: T, y2: H - B + 6, class: 'ax0' })); g.append(svg('text', { x: (X(a) + X(b)) / 2, y: H - B + 18, 'text-anchor': 'middle', class: 'axt' }, t)); });
  for (const [k, c] of [['a', PAIR.native], ['b', PAIR.plan]]) g.append(svg('polyline', { points: rows.map((r) => `${X(r.x).toFixed(1)},${Y(r[k]).toFixed(1)}`).join(' '), fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  if (mark != null) { const r = rows[mark]; g.append(svg('circle', { cx: X(r.x), cy: Y(r.b), r: 5, fill: PAIR.plan, class: 'ring' })); }
  const line = svg('line', { y1: T, y2: H - B, class: 'ax0', visibility: 'hidden' }), hit = svg('rect', { x: L, y: T, width: W - L - R, height: H - T - B, fill: 'transparent' }); g.append(line, hit);
  hit.addEventListener('pointermove', (e) => { const q = hit.getBoundingClientRect(), v = x0 + ((e.clientX - q.left) / q.width) * (x1 - x0), r = rows.reduce((m, p) => (Math.abs(p.x - v) < Math.abs(m.x - v) ? p : m)); line.setAttribute('x1', X(r.x)); line.setAttribute('x2', X(r.x)); line.setAttribute('visibility', 'visible'); showTip(e, r.name, [[`${r.a.toFixed(digits)}${unit}`, 'before surgery', PAIR.native], [`${r.b.toFixed(digits)}${unit}`, 'planned', PAIR.plan]]); });
  hit.addEventListener('pointerleave', () => { hideTip(); line.setAttribute('visibility', 'hidden'); });
  return el('figure', { class: 'map' }, g, el('figcaption', { class: 'keys' }, el('span', { class: 'key' }, el('i', { class: 'dot', style: { background: PAIR.native } }), 'Before surgery'), el('span', { class: 'key' }, el('i', { class: 'dot', style: { background: PAIR.plan } }), 'Planned')));
}

/** A value on its target band: good zone, tolerated zone and a marker. */
export function bandBar(value, good, warn) {
  const g = good.map((x) => Math.max(-60, Math.min(160, x))), w = warn.map((x) => Math.max(-60, Math.min(160, x))), pad = Math.max(1e-6, (w[1] - w[0]) * 0.25), lo = Math.min(w[0] - pad, value), hi = Math.max(w[1] + pad, value), X = (v) => ((v - lo) / (hi - lo)) * 100;
  return svg('svg', { viewBox: '0 0 100 10', preserveAspectRatio: 'none', class: 'band', 'aria-hidden': 'true' }, svg('rect', { x: 0, y: 4, width: 100, height: 2, class: 'band-0' }), svg('rect', { x: X(w[0]), y: 3, width: X(w[1]) - X(w[0]), height: 4, class: 'band-1' }), svg('rect', { x: X(g[0]), y: 3, width: X(g[1]) - X(g[0]), height: 4, class: 'band-2' }), svg('rect', { x: Math.max(0, Math.min(98.2, X(value) - 0.9)), y: 0, width: 1.8, height: 10, class: 'band-v' }));
}

/** Colours of the contact picture: on bone, darker where more is reamed; gaps in a second hue with hatching. */
export const CONTACT = { on: [['#9cc7f2', 'under 1 mm reamed'], ['#5a94dc', '1 to 3 mm'], ['#2d5fa3', 'over 3 mm']], gap: [['#e8bd5a', 'gap under 2 mm'], ['#d0682f', 'gap over 2 mm'], ['#a8324a', 'beyond the bone']] };
const contactClass = (c) => (c >= 0 ? ['on', c < 10 ? 0 : c <= 30 ? 1 : 2] : ['gap', c <= -100 ? 2 : c > -20 ? 0 : 1]);
/** The back of the baseplate on the glenoid, seen from the front like the 3D view. map: contactMap() of plan.js; left: mirrored for a left shoulder. */
export function drawContact(map, { size = 210, left = false, dpr = 2, ink = '#e8edf3', faint = '#8b98a8', bone = '#4a4438', bg = null } = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, size, size); }
  const reach = 1.3 * Math.max(...map.edge.map((p) => Math.hypot(...p))), k = (size / 2 - 13) / reach, sx = left ? -1 : 1, X = ([x, y]) => [size / 2 + sx * k * y, size / 2 - k * x], line = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...X(p)) : c.moveTo(...X(p)))); c.closePath(); };
  c.save(); c.beginPath(); c.rect(13, 13, size - 26, size - 26); c.clip(); line(map.rim); c.fillStyle = bone; c.fill(); c.strokeStyle = faint; c.lineWidth = 1; c.stroke(); c.restore();
  c.save(); line(map.edge); c.clip(); const { n, step, v } = map, h = (n - 1) / 2, s = step * k;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = v[i * n + j]; if (q === 127) continue; const [t, b] = contactClass(q), [px, py] = X([(i - h) * step, (j - h) * step]); c.fillStyle = CONTACT[t][b][0]; c.fillRect(px - s / 2 - 0.2, py - s / 2 - 0.2, s + 0.4, s + 0.4); if (t === 'gap' && (i + j) % 3 === 0) { c.fillStyle = 'rgba(20,12,4,.55)'; c.fillRect(px - s / 2, py - s / 2, s * 0.55, s * 0.55); } }
  c.restore(); line(map.edge); c.strokeStyle = ink; c.lineWidth = 1.6; c.stroke();
  const ring = (p, r) => { const [x, y] = X(p); c.beginPath(); c.arc(x, y, r * k, 0, 7); c.fillStyle = 'rgba(15,19,24,.72)'; c.fill(); c.strokeStyle = ink; c.lineWidth = 1; c.stroke(); }; if (map.post) for (const q of map.postAt) ring(q, map.post); for (const q of map.screws) ring(q.at, q.r);
  c.fillStyle = faint; c.font = '10.5px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('up', size / 2, 9); c.save(); c.translate(8, size / 2); c.rotate(-Math.PI / 2); c.fillText(left ? 'front' : 'back', 0, 0); c.restore(); c.save(); c.translate(size - 5, size / 2); c.rotate(-Math.PI / 2); c.fillText(left ? 'back' : 'front', 0, 0); c.restore();
  cv._at = (px, py) => { const j = Math.round(((px - size / 2) * sx) / k / step + h), i = Math.round((size / 2 - py) / k / step + h); return i >= 0 && j >= 0 && i < n && j < n && v[i * n + j] !== 127 ? v[i * n + j] : null; };
  return cv;
}
export function contactChart(map, opts = {}) {
  const size = opts.size || 210, cv = drawContact(map, opts), pct = Math.round(map.pct), key = ([col, t], hatch) => el('span', { class: 'key' }, el('i', { class: hatch ? 'hatch' : '', style: { background: col } }), t), seen = new Set(Array.from(map.v).filter((q) => q !== 127).map((q) => contactClass(q).join()));
  const rest = [map.deepest >= 0.6 ? `gap up to ${map.deepest.toFixed(1)} mm` : '', map.over >= 1 ? `${Math.round(map.over)}% beyond the bone` : ''].filter(Boolean).join(', ') || 'no gap';
  cv.style.width = `${size}px`; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Contact of the baseplate: ${pct}% on bone, ${rest}`);
  cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(), q = cv._at(((e.clientX - r.left) / r.width) * size, ((e.clientY - r.top) / r.height) * size); if (q == null) hideTip(); else showTip(e, null, [q >= 0 ? ['On bone', q ? `${(q / 10).toFixed(1)} mm reamed` : 'nothing reamed'] : ['No contact', q <= -100 ? 'beyond the edge of the bone' : `gap of ${(-q / 10).toFixed(1)} mm`]]); }); cv.addEventListener('pointerleave', hideTip);
  return el('figure', { class: 'contact' }, el('figcaption', {}, el('b', {}, `${pct}% on bone`), el('span', { class: 'small muted' }, rest)), cv, el('div', { class: 'keys' }, CONTACT.on.filter((_, i) => seen.has(`on,${i}`)).map((x) => key(x)), CONTACT.gap.filter((_, i) => seen.has(`gap,${i}`)).map((x) => key(x, true))));
}
