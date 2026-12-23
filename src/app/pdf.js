// Minimal PDF writer (no dependencies, no network): A4 pages with text, rules, rectangles, dots, tables and JPEG images.
// Text uses the standard Helvetica fonts with WinAnsi encoding; characters outside it are transliterated.

const A4 = [595.28, 841.89];

// Helvetica AFM advance widths (1/1000 em) for codes 32..126, so that wrapping and right alignment are exact.
const nums = (s) => s.split(' ').map(Number);
const REG = nums('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584');
const BOLD = nums('278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584');

// WinAnsi codes for the typographic characters Latin-1 lacks, and ASCII look-alikes for the rest.
const WIN = { '€': 0x80, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };
const ALIAS = { '≥': '>=', '≤': '<=', '→': '->', '←': '<-', '−': '-', '‐': '-', '‑': '-', '≈': '~', '′': "'", 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'ı': 'i' };
const EXTRA = { 0x85: 1000, 0x91: 222, 0x92: 222, 0x93: 333, 0x94: 333, 0x95: 350, 0x96: 556, 0x97: 1000, 0xa0: 278, 0xb0: 400, 0xb1: 584, 0xb5: 556, 0xb7: 278, 0xd7: 584, 0xd8: 778, 0xf7: 584, 0xf8: 611 };

/** WinAnsi byte values of a string. */
function encode(s) {
  const out = [];
  const put = (ch) => {
    const c = ch.codePointAt(0);
    if (WIN[ch]) out.push(WIN[ch]);
    else if (ALIAS[ch]) for (const d of ALIAS[ch]) put(d);
    else if (c >= 32 && c < 127) out.push(c);
    else if (c >= 160 && c < 256) out.push(c);
    else if (/\s/.test(ch) || c < 32) out.push(32);
    else {
      const base = ch.normalize('NFD').replace(/\p{M}/gu, '');
      if (base !== ch && base) for (const d of base) put(d); else out.push(63);
    }
  };
  for (const ch of String(s)) put(ch);
  return out;
}

function widthOf(code, bold) {
  if (code < 127) return (bold ? BOLD : REG)[code - 32];
  if (EXTRA[code]) return EXTRA[code];
  const base = String.fromCharCode(code).normalize('NFD').charCodeAt(0); // accented letters are as wide as their base
  return base < 127 ? (bold ? BOLD : REG)[base - 32] : 556;
}

/** Width in points of a string. */
export const textWidth = (s, size = 10, bold = false) => (encode(s).reduce((w, c) => w + widthOf(c, bold), 0) * size) / 1000;

const esc = (s) => encode(s).map((c) => (c === 40 || c === 41 || c === 92 ? `\\${String.fromCharCode(c)}` : c < 128 ? String.fromCharCode(c) : `\\${c.toString(8).padStart(3, '0')}`)).join('');

const f2 = (v) => Number(v).toFixed(2);
const rgb = (c) => c.map(f2).join(' ');
const STATUS = { ok: [0.2, 0.55, 0.25], near: [0.93, 0.62, 0.1], out: [0.78, 0.16, 0.13], none: [0.6, 0.6, 0.6] };

export class PdfDoc {
  constructor({ footer = '3dplan - planning aid, not a medical device', margin = 42 } = {}) {
    this.footer = footer; this.left = margin; this.right = A4[0] - margin; this.width = this.right - this.left;
    this.top = A4[1] - 38; this.bottom = 44; this.pages = []; this.images = []; this.page();
  }

  page() { this.cur = { ops: [], images: new Set() }; this.pages.push(this.cur); this.y = this.top; return this; }

  /** Start a new page unless `h` points remain; true if it did. */
  ensure(h) { if (this.y - h >= this.bottom || this.y >= this.top) return false; this.page(); return true; }

  /** Single line with its baseline at y. align 'right' ends the text at x. */
  text(x, y, s, { size = 10, bold = false, color = [0, 0, 0], align = 'left' } = {}) {
    const xx = align === 'right' ? x - textWidth(s, size, bold) : align === 'center' ? x - textWidth(s, size, bold) / 2 : x;
    this.cur.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${f2(xx)} ${f2(y)} Td (${esc(s)}) Tj ET`);
  }

  /** Lines of a text no wider than `width`; words longer than a line are cut. */
  wrap(s, width, size = 10, bold = false) {
    const lines = [];
    for (const part of String(s).split('\n')) {
      let line = '';
      for (let w of part.split(/\s+/).filter(Boolean)) {
        const t = line ? `${line} ${w}` : w;
        if (textWidth(t, size, bold) <= width) { line = t; continue; }
        if (line) lines.push(line);
        while (textWidth(w, size, bold) > width && w.length > 1) {
          let n = w.length - 1; while (n > 1 && textWidth(w.slice(0, n), size, bold) > width) n--;
          lines.push(w.slice(0, n)); w = w.slice(n);
        }
        line = w;
      }
      lines.push(line);
    }
    return lines;
  }

  /** Wrapped paragraph at the running cursor (y is the top of the next free line). */
  para(s, { x = this.left, width = this.right - x, size = 9, bold = false, color = [0, 0, 0], gap = 3, lh = size * 1.28 } = {}) {
    const lines = this.wrap(s, width, size, bold);
    if (lines.length <= 3) this.ensure(lines.length * lh); // short paragraphs stay together
    for (const l of lines) { this.ensure(lh); this.text(x, this.y - size * 0.9, l, { size, bold, color }); this.y -= lh; }
    this.y -= gap;
    return this.y;
  }

  /** Section heading with a rule; `keep` points of following content stay on the same page. */
  heading(s, size = 11, keep = 40) {
    this.ensure(size * 2.4 + keep);
    if (this.y < this.top) this.y -= 5;
    this.text(this.left, this.y - size * 0.9, s, { size, bold: true });
    this.y -= size * 1.35;
    this.rule(this.y, { color: [0.35, 0.35, 0.35], w: 0.8 });
    this.y -= 4;
  }

  rect(x, y, w, h, { fill = null, stroke = null, r = 0, lw = 0.6 } = {}) {
    if (!fill && !stroke) return;
    const k = r * 0.5523, p = (...v) => v.map(f2).join(' ');
    const path = r ? `${p(x + r, y)} m ${p(x + w - r, y)} l ${p(x + w - r + k, y, x + w, y + r - k, x + w, y + r)} c ${p(x + w, y + h - r)} l ${p(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h)} c ${p(x + r, y + h)} l ${p(x + r - k, y + h, x, y + h - r + k, x, y + h - r)} c ${p(x, y + r)} l ${p(x, y + r - k, x + r - k, y, x + r, y)} c h` : `${p(x, y, w, h)} re`;
    this.cur.ops.push(`${fill ? `${rgb(fill)} rg ` : ''}${stroke ? `${rgb(stroke)} RG ${lw} w ` : ''}${path} ${fill && stroke ? 'B' : fill ? 'f' : 'S'}`);
  }

  /** Status dot: ok green, near orange, out red, otherwise grey. */
  dot(x, y, status, r = 3) { this.rect(x - r, y - r, 2 * r, 2 * r, { fill: STATUS[status] || STATUS.none, r }); }

  line(x1, y1, x2, y2, { color = [0.78, 0.78, 0.78], w = 0.5 } = {}) { this.cur.ops.push(`${rgb(color)} RG ${w} w ${f2(x1)} ${f2(y1)} m ${f2(x2)} ${f2(y2)} l S`); }
  rule(y, { x1 = this.left, x2 = this.right, ...o } = {}) { this.line(x1, y, x2, y, o); }

  /**
   * Table at the cursor. cols: [{ w, label, align }] (w in points; a missing w takes the rest). rows: arrays of cells,
   * a cell being a string or { t, bold, color, dot }. Cells wrap; a row that does not fit starts a new page with the header.
   */
  table(cols, rows, { x = this.left, size = 8.5, header = true, zebra = false, rules = true, gap = 6, pad = 3 } = {}) {
    const fixed = cols.reduce((s, c) => s + (c.w || 0), 0), free = cols.filter((c) => !c.w).length;
    const ws = cols.map((c) => c.w || (this.right - x - fixed) / free), W = ws.reduce((a, b) => a + b, 0), lh = size * 1.2;
    const layout = (row, bold) => cols.map((c, i) => {
      const cell = row[i] && typeof row[i] === 'object' ? row[i] : { t: row[i] ?? '' }, indent = cell.dot ? 10 : 0;
      return { ...cell, bold: cell.bold ?? bold, indent, lines: this.wrap(cell.t ?? '', ws[i] - 2 * pad - indent, size, cell.bold ?? bold) };
    });
    const height = (cells) => Math.max(...cells.map((c) => c.lines.length)) * lh + 2 * pad - 1;
    const draw = (cells, h, shade) => {
      if (shade) this.rect(x, this.y - h, W, h, { fill: shade });
      let cx = x;
      cells.forEach((c, i) => {
        const right = cols[i].align === 'right';
        c.lines.forEach((l, k) => this.text(right ? cx + ws[i] - pad : cx + pad + c.indent, this.y - pad - size * 0.8 - k * lh, l, { size, bold: c.bold, color: c.color, align: right ? 'right' : 'left' }));
        if (c.dot) this.dot(cx + pad + 3, this.y - pad - size * 0.45, c.dot, 2.8);
        cx += ws[i];
      });
      this.y -= h;
    };
    const head = header && cols.some((c) => c.label) ? layout(cols.map((c) => c.label || ''), true) : null;
    const drawHead = () => { if (!head) return; draw(head, height(head), null); this.rule(this.y, { x1: x, x2: x + W, color: [0.45, 0.45, 0.45], w: 0.7 }); };
    const laid = rows.map((r) => layout(r, false));
    if (laid.length) this.ensure((head ? height(head) : 0) + height(laid[0]) + (laid[1] ? height(laid[1]) : 0));
    drawHead();
    laid.forEach((cells, i) => {
      const h = height(cells);
      if (this.ensure(h)) drawHead();
      draw(cells, h, zebra && i % 2 ? [0.94, 0.94, 0.94] : null);
      if (rules) this.rule(this.y, { x1: x, x2: x + W, color: [0.82, 0.82, 0.82], w: 0.4 });
    });
    this.y -= gap;
    return this.y;
  }

  /**
   * JPEG data URL contained in the box whose top left corner is (x, y), centred horizontally. Returns the drawn height,
   * or 0 when the data is not a readable JPEG. The cursor is not moved.
   */
  image(dataUrl, { x = this.left, y = this.y, w = this.width, h = 300 } = {}) {
    let bytes, size;
    try {
      const bin = atob(String(dataUrl).split(',')[1]);
      bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      size = jpegSize(bytes);
    } catch { return 0; }
    const s = Math.min(w / size.width, h / size.height), dw = size.width * s, dh = size.height * s;
    const name = `Im${this.images.length + 1}`;
    this.images.push({ name, bytes, ...size });
    this.cur.images.add(name);
    this.cur.ops.push(`q ${f2(dw)} 0 0 ${f2(dh)} ${f2(x + (w - dw) / 2)} ${f2(y - dh)} cm /${name} Do Q`);
    return dh;
  }

  bytes() {
    const objs = [], enc = new TextEncoder();
    const add = (s) => objs.push(s);
    const catalog = add(null), pagesId = add(null);
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fb = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const imgIds = {};
    for (const im of this.images) imgIds[im.name] = add({ head: `<< /Type /XObject /Subtype /Image /Width ${im.width} /Height ${im.height} /ColorSpace ${im.parts === 1 ? '/DeviceGray' : '/DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>`, bytes: im.bytes });
    const pageIds = this.pages.map((p, i) => {
      const num = `Page ${i + 1} of ${this.pages.length}`, grey = '0.40 0.40 0.40 rg';
      const content = enc.encode([...p.ops,
        `BT /F1 7.5 Tf ${grey} ${f2(this.left)} 24 Td (${esc(this.footer)}) Tj ET`,
        `BT /F1 7.5 Tf ${grey} ${f2(this.right - textWidth(num, 7.5))} 24 Td (${num}) Tj ET`].join('\n'));
      const cid = add({ head: `<< /Length ${content.length} >>`, bytes: content });
      const xo = [...p.images].map((n) => `/${n} ${imgIds[n]} 0 R`).join(' ');
      return add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${A4[0]} ${A4[1]}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${fb} 0 R >> /XObject << ${xo} >> >> /Contents ${cid} 0 R >>`);
    });
    objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((i) => `${i} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    const chunks = [enc.encode('%PDF-1.4\n%âã\n')];
    let off = chunks[0].length;
    const xref = [];
    objs.forEach((o, i) => {
      xref.push(off);
      const parts = typeof o === 'string' ? [enc.encode(`${i + 1} 0 obj\n${o}\nendobj\n`)] : [enc.encode(`${i + 1} 0 obj\n${o.head}\nstream\n`), o.bytes, enc.encode('\nendstream\nendobj\n')];
      for (const p of parts) { chunks.push(p); off += p.length; }
    });
    chunks.push(enc.encode([`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`, ...xref.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`), `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${off}\n%%EOF\n`].join('')));
    const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
    chunks.reduce((at, c) => { out.set(c, at); return at + c.length; }, 0);
    return out;
  }

  build() { return new Blob([this.bytes()], { type: 'application/pdf' }); }
}

function jpegSize(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error('not a JPEG');
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8], parts: b[i + 9] };
    i += 2 + ((b[i + 2] << 8) | b[i + 3]);
  }
  throw new Error('bad JPEG');
}
