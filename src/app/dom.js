// Small page helpers. All text goes in as text nodes: nothing from a file is ever parsed as HTML.
export const $ = (s, r = document) => r.querySelector(s);
export const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag); setAttrs(e, attrs); put(e, kids); return e;
};
const NS = 'http://www.w3.org/2000/svg';
export const svg = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v); put(e, kids); return e; };
function setAttrs(e, attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [a, b] of Object.entries(v)) (a.startsWith('--') ? e.style.setProperty(a, b) : (e.style[a] = b)); // CSP: no style attributes, only the CSSOM
    else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'disabled' || k === 'open' || k === 'hidden') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
}
function put(e, kids) { for (const k of kids.flat(Infinity)) if (k != null && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k))); }
export const clear = (e) => { e.textContent = ''; return e; };

const num = Number.isFinite;
export const fmt = (v, d = 1, unit = '') => (num(v) ? `${(Math.round(v * 10 ** d) / 10 ** d + 0).toFixed(d)}${unit}` : '—');
export const sgn = (v, d = 1, unit = '') => (num(v) ? `${v > 0 ? '+' : ''}${fmt(v, d)}${unit}` : '—');
export const words = (v, plus, minus, unit = '°', d = 0) => { if (!num(v)) return '—'; const r = Math.abs(Math.round(v * 10 ** d) / 10 ** d); return r ? `${r}${unit} ${v > 0 ? plus : minus}` : `0${unit}`; };

export const card = (title, ...kids) => el('section', { class: 'card' }, title ? el('h3', {}, ...[title].flat()) : null, ...kids);
export const fold = (title, open, ...kids) => el('details', { class: 'card fold', open }, el('summary', {}, el('h3', {}, ...[title].flat())), el('div', { class: 'fold-in' }, ...kids));
export const kv = (rows) => el('dl', { class: 'kv' }, rows.filter(Boolean).map(([k, v, c, title]) => [el('dt', { class: 'k', title }, k), el('dd', { class: `v ${c || ''}`, title }, v)]));
export const field = (label, input, extra = null) => el('label', { class: 'fld' }, el('span', {}, label, extra), input);
export const select = (opts, value, on, attrs = {}) => {
  const s = el('select', { onchange: () => on(s.value), ...attrs }), opt = (o) => el('option', { value: o.v, selected: String(o.v) === String(value) }, o.t);
  for (const o of opts) s.append(o.group ? el('optgroup', { label: o.group }, o.items.map(opt)) : opt(o)); return s;
};
export const chips = (opts, value, on, label) => el('div', { class: 'chips', role: 'group', 'aria-label': label }, opts.map((o) => el('button', { type: 'button', class: `chip ${o.v === value ? 'on' : ''}`, 'aria-pressed': String(o.v === value), title: o.title, disabled: o.disabled, onclick: () => on(o.v) }, o.t)));
export const check = (label, on, change, title) => el('label', { class: 'chk', title }, el('input', { type: 'checkbox', checked: on, onchange: (e) => change(e.target.checked) }), el('span', {}, label));
/** Minus, value, plus. `show` turns the number into words; holding a button repeats. */
export function stepper(label, value, { step = 1, min = -1e9, max = 1e9, show = (v) => String(v), less = 'less', more = 'more', title } = {}, on) {
  const go = (d) => { const v = Math.min(max, Math.max(min, Math.round((value + d * step) / step) * step)); if (v !== value) on(+v.toFixed(3)); };
  return el('div', { class: 'stp', title }, el('span', { class: 'stp-l' }, label),
    el('button', { type: 'button', class: 'stp-b', 'aria-label': `${label}: ${less}`, title: less, disabled: value <= min, onclick: () => go(-1) }, '−'),
    el('span', { class: 'stp-v' }, show(value)),
    el('button', { type: 'button', class: 'stp-b', 'aria-label': `${label}: ${more}`, title: more, disabled: value >= max, onclick: () => go(1) }, '+'));
}
export const pickRow = (label, opts, value, on, extra) => el('div', { class: 'stp pick' }, el('span', { class: 'stp-l' }, label, extra), select(opts, value, on, { 'aria-label': label }));

export function download(blob, name) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Read files and folders dropped on the page. */
export async function filesFromDrop(dt) {
  const items = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), out = [];
  if (!items.length) return [...dt.files];
  const walk = async (e) => {
    if (e.isFile) { out.push(await new Promise((r, j) => e.file(r, j))); return; }
    const rd = e.createReader(); for (;;) { const b = await new Promise((r, j) => rd.readEntries(r, j)); if (!b.length) break; for (const x of b) await walk(x); }
  };
  for (const i of items) await walk(i); return out;
}

let tip = null;
/** One tooltip for every chart. rows: [[value, label, colour?]] */
export function showTip(e, title, rows) {
  if (!tip) { tip = el('div', { class: 'hint', role: 'status' }); document.body.append(tip); }
  clear(tip).append(...(title ? [el('div', { class: 'tip-t' }, title)] : []), ...rows.map(([v, l, c]) => el('div', { class: 'tip-r' }, c ? el('i', { style: { background: c } }) : null, el('b', {}, v), el('span', {}, l))));
  tip.hidden = false; const r = tip.getBoundingClientRect(), b = e.currentTarget && e.clientX == null ? e.currentTarget.getBoundingClientRect() : null, x = b ? b.right : e.clientX, y = b ? b.top : e.clientY;
  tip.style.left = `${Math.max(6, Math.min(window.innerWidth - r.width - 8, x + 14))}px`; tip.style.top = `${Math.max(6, Math.min(window.innerHeight - r.height - 8, y + 14))}px`;
}
export const hideTip = () => { if (tip) tip.hidden = true; };
