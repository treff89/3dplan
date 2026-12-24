// Every component of every system in every size: it is drawn, closed, and as large as the catalogue says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCase, autoPlan, evaluate, PRESETS, sysG, sysH, sysP, val } from '../src/shoulder/case.js';
import { cadReady } from '../src/implants/cad.js';
import { glenoidShapes, humeralShapes, designOf } from '../src/implants/shapes.js';
import { edgeCheck } from '../src/core/meshops.js';
import { phantom } from './phantom.js';

assert.ok(await cadReady(), 'the solid modeller starts');
const cx = buildCase(phantom()), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Points of the given parts in the frame of the first one: x, y, z. */
const local = (list) => { const [o, X, Y, Z] = list[0].frame, out = []; for (const m of list) for (let i = 0; i < m.positions.length; i += 3) { const d = [0, 1, 2].map((a) => m.positions[i + a] - o[a]); out.push([dot(d, X), dot(d, Y), dot(d, Z)]); } return out; };
const span = (P, a) => { let lo = Infinity, hi = -Infinity; for (const p of P) { lo = Math.min(lo, p[a]); hi = Math.max(hi, p[a]); } return [lo, hi]; };
/** Medial-lateral width of the parts at height z of their frame. */
const width = (list, z) => { let lo = Infinity, hi = -Infinity; for (const m of list) { const [o, X, , Z] = m.frame, at = (i) => { const d = [0, 1, 2].map((a) => m.positions[3 * i + a] - o[a]); return [dot(d, X), dot(d, Z) - z]; }; for (let t = 0; t < m.indices.length; t += 3) for (let e = 0; e < 3; e++) { const p = at(m.indices[t + e]), q = at(m.indices[t + ((e + 1) % 3)]); if (p[1] * q[1] > 0 || p[1] === q[1]) continue; const x = p[0] + ((q[0] - p[0]) * p[1]) / (p[1] - q[1]); lo = Math.min(lo, x); hi = Math.max(hi, x); } } return hi - lo; };
const near = (x, y, tol, what) => assert.ok(Math.abs(x - y) <= tol, `${what}: ${x.toFixed(2)}, expected ${y.toFixed(2)}`);
function sound(meshes, what) {
  assert.ok(meshes && meshes.length, `${what}: drawn`);
  for (const m of meshes) { const c = edgeCheck(m.indices, m.positions.length / 3); assert.ok(m.indices.length > 30 && m.positions.every(Number.isFinite), `${what} ${m.part}: finite`); assert.ok(!c.boundaryEdges && !c.nonManifoldEdges, `${what} ${m.part} ${m.mat}: closed (${c.boundaryEdges} open, ${c.nonManifoldEdges} shared edges)`); }
}
const pick = (plan, side, x) => ({ ...plan, [side]: { ...plan[side], ...x } });

/** The systems in three parts, so that they run side by side. */
export function checkDesigns(part, parts = 3) {
const seenG = new Set(), seenH = new Set();
for (const { id } of PRESETS.filter((_, i) => i % parts === part)) test(`${id}: every size is drawn to size`, () => {
  const plan = autoPlan(cx, id);
  if (plan.glen && !seenG.has(plan.glen.sys)) {
    const Gs = sysG(plan.glen.sys); seenG.add(plan.glen.sys); assert.ok(designOf(Gs), 'glenoid design');
    const at = (x, what, f) => { const { ge } = evaluate(cx, pick(plan, 'glen', x)); let L; assert.doesNotThrow(() => { L = glenoidShapes(ge.g); }, what); sound(L, what); f(L, ge.g); };
    for (const pl of Gs.baseplates) at({ plate: pl.id }, `plate ${pl.id}`, (L) => { const P = local(L.filter((m) => m.part === 'baseplate')), x = span(P, 0), y = span(P, 1), h = val(pl.d || pl.h), w = val(pl.d || pl.w); near(x[1] - x[0], h, h * 0.14, `plate ${pl.id} height`); near(y[1] - y[0], w, w * 0.14, `plate ${pl.id} width`); });
    for (const s of Gs.spheres) at({ sphere: s.id }, `sphere ${s.id}`, (L, g) => { const S = L.filter((m) => m.part === 'glenosphere'), P = local(S); near(Math.max(...P.map((p) => Math.hypot(p[0], p[1], Math.max(0, p[2])))), val(s.d) / 2, 0.25, `sphere ${s.id} radius`); /* below the equator there may be a straight skirt */ near(span(P, 2)[1], g.R, 0.6, `sphere ${s.id} top`); });
  }
  const hk = `${plan.kind}|${plan.hum.sys}`; if (seenH.has(hk)) return; seenH.add(hk);
  const Hs = plan.kind === 'reverse' ? sysH(plan.hum.sys) : sysP(plan.hum.sys); assert.ok(designOf(Hs), 'humeral design');
  const at = (x, what, f) => { const { h } = evaluate(cx, pick(plan, 'hum', x)); let L; assert.doesNotThrow(() => { L = humeralShapes(h); }, what); sound(L, what); f(L, h); };
  for (const s of Hs.stems || []) at({ stem: s.id }, `stem ${s.id}`, (L, h) => {
    const P = local(L.filter((m) => m.part === 'stem' || m.part === 'body')), z = span(P, 2), d = val(s.distal); near(z[0], -h.stem.len, 0.6, `stem ${s.id} tip`);
    if (h.stem.len > 45) { const wide = (f) => width(L.filter((m) => m.part === 'stem' || m.part === 'body'), h.stem.len * (f - 1)), mid = Math.max(wide(0.45), wide(0.4)); /* one of them may meet a cross hole */ assert.ok(wide(0.15) < d * 1.35 + 4 && mid > d * 0.7 && (h.stem.len < 100 || wide(0.3) < d * 1.35 + 1.5), `stem ${s.id} Ø${d}: ${wide(0.15).toFixed(1)} wide near the tip, ${mid.toFixed(1)} in the middle`); }
  });
  for (const t of Hs.trays || []) at({ tray: t.id }, `tray ${t.id}`, (L, h) => { const T = L.filter((m) => m.part === 'tray'); if (T.length && t.d && !t.aug) { const y = span(local(T), 1); near(y[1] - y[0], val(t.d), 1.2, `tray ${t.id} diameter`); }
    if (t.aug) { const P = local(T), x = span(P, 0), y = span(P, 1); near(Math.max(-y[0], y[1]), val(t.aug.back), 1, `tray ${t.id} back`); let out = 0; for (const q of T) for (let i = 0; i < q.positions.length; i += 3) out = Math.max(out, -dot([0, 1, 2].map((a) => q.positions[i + a] - h.q[a] - h.k[a] * (h.trayH - 2)), h.m)); near(out, val(t.aug.out), 1.5, `tray ${t.id} lateral edge`); } });
  for (const i of Hs.inserts || []) { const s = sysG(plan.glen.sys).spheres.find((q) => val(q.d) === val(i.d)); if (!s) continue; const { h } = evaluate(cx, { ...plan, glen: { ...plan.glen, sphere: s.id }, hum: { ...plan.hum, insert: i.id } }); let L; assert.doesNotThrow(() => { L = humeralShapes(h); }, `liner ${i.id}`); sound(L, `liner ${i.id}`);
    // the bearing: nothing reaches into the sphere, and the cup lies on it
    const B = L.filter((m) => m.part === 'liner' || m.part === 'tray'), c = h.centre; let deep = Infinity; for (const m of B) for (let q = 0; q < m.positions.length; q += 3) deep = Math.min(deep, Math.hypot(m.positions[q] - c[0], m.positions[q + 1] - c[1], m.positions[q + 2] - c[2])); near(deep, h.R, 0.35, `liner ${i.id} radius`); }
  for (const q of Hs.heads || []) at({ head: q.id }, `head ${q.id}`, (L) => { const y = span(local(L.filter((m) => m.part === 'head')), 1); near(y[1] - y[0], val(q.d), 1.2, `head ${q.id} diameter`); });
});
}
