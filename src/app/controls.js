// Adjustment controls for each implant component, used in the side panel and in the pop-over next to a clicked implant.
// Every control changes a copy of the plan through app.change(fn); the worker then measures the new plan.
import { faceFits, fits, pairs, centralLengths, trayTakes, turnedHoles, holeName, glenoid, screwKind, humerus, hemi, val } from '../implants/catalogue.js';
import { el, stepper, pickRow, check, words, fmt } from './dom.js';

export const COMPONENTS = { baseplate: 'Baseplate', screws: 'Screws', sphere: 'Glenosphere', stem: 'Stem', liner: 'Tray and liner', head: 'Pyrocarbon head' };
export const compsOf = (plan) => (plan.kind === 'hemi' ? (hemi(plan.hum.sys).stems ? ['head', 'stem'] : ['head']) : ['baseplate', 'screws', 'sphere', 'stem', 'liner']);

const DIM = { t: 'thickness', d: 'diameter', w: 'width', h: 'height', lat: 'offset', len: 'length', distal: 'tip diameter', prox: 'upper diameter', cor: 'centre of rotation', ecc: 'eccentricity', cover: 'coverage', jump: 'cup depth', angle: 'neck angle', plus: 'nominal thickness', v: 'angle' };
/** "est." when any size of the part is inferred, with the list on hover. */
export function estTag(part, extra = []) {
  if (!part) return null; const names = [], notes = new Set(), look = (o) => { for (const [k, x] of Object.entries(o || {})) if (x && typeof x === 'object' && x.prov === 'estimated' && x.v) { names.push(DIM[k] || k); if (x.note) notes.add(x.note); } };
  look(part); if (part.wedge) look(part.wedge); if (part.post) look(part.post); for (const e of extra) look(e);
  return names.length ? el('span', { class: 'est', title: `Estimated, not published: ${[...new Set(names)].join(', ')}. ${[...notes].slice(0, 2).join('. ')}` }, 'est.') : null;
}
const onFace = ['up', 'up and forward', 'forward', 'down and forward', 'down', 'down and back', 'back', 'up and back'], around = ['medial', 'medial and back', 'back', 'lateral and back', 'lateral', 'lateral and forward', 'forward', 'medial and forward'];
const dirWord = (list) => (v) => `${((v % 360) + 360) % 360}° ${list[Math.round((((v % 360) + 360) % 360) / 45) % 8]}`;
const opt = (list, id) => list.map((x) => ({ v: x[id || 'id'], t: x.label || x.id }));
/** Baseplates for the menu: flat ones first, then the augmented ones by kind. */
const plateList = (list) => { const g = [['Flat', (b) => !b.wedge], ['Half wedge', (b) => b.wedge && b.wedge.type === 'half'], ['Full wedge', (b) => b.wedge && b.wedge.type !== 'half']].map(([group, f]) => ({ group, items: opt(list.filter(f)) })).filter((x) => x.items.length); return g.length > 1 ? g : opt(list); };
const by = (list, id) => (list || []).find((x) => x.id === id) || (list || [])[0];
const near = (list, v) => list.reduce((m, x) => (Math.abs(x - v) < Math.abs(m - v) ? x : m), list[0]);

export function controlsFor(app, comp) {
  const { st } = app, P = st.plan, G = P.glen, H = P.hum, ex = st.out ? st.out.extra : {}, set = (f, after) => app.change((p) => f(p), { after });
  if (comp === 'baseplate') {
    const sys = glenoid(G.sys), pl = by(sys.baseplates, G.plate), posts = (pl.post.lOptions || [pl.post.l]).map(val), cs = sys.centralScrew, cl = centralLengths(sys, pl, near(posts, G.post ?? posts[0])), hasScrew = cl.length > 0, hasPost = pl.post.type !== 'screw';
    return [
      pickRow('Baseplate', plateList(sys.baseplates), pl.id, (v) => set((p) => { const n = by(sys.baseplates, v), l = (n.post.lOptions || [n.post.l]).map(val); p.glen.plate = v; p.glen.post = near(l, p.glen.post ?? l[0]); if (!n.wedge) p.glen.augDir = 0; if (cs && /screw/.test(n.post.type)) p.glen.central = near(cs.lengths, p.glen.central ?? 30); }, 'plate'), estTag(pl)),
      stepper('Version', G.version, { min: -30, max: 25, show: (v) => words(v, 'antev.', 'retrov.'), less: 'more retroversion', more: 'more anteversion' }, (v) => set((p) => { p.glen.version = v; })),
      stepper('Tilt', G.tilt, { min: -30, max: 25, show: (v) => words(v, 'superior', 'inferior'), less: 'more inferior tilt', more: 'more superior tilt' }, (v) => set((p) => { p.glen.tilt = v; })),
      stepper('Up / down', G.si, { step: 0.5, min: -15, max: 15, show: (v) => words(v, 'up', 'down', ' mm', 1), less: 'lower', more: 'higher', title: 'From the centre of the best-fit circle of the lower glenoid' }, (v) => set((p) => { p.glen.si = v; })),
      stepper('Front / back', G.ap, { step: 0.5, min: -12, max: 12, show: (v) => words(v, 'front', 'back', ' mm', 1), less: 'backwards', more: 'forwards' }, (v) => set((p) => { p.glen.ap = v; })),
      stepper('Reaming depth', G.depth, { step: 0.5, min: -8, max: 12, show: (v) => fmt(v, 1, ' mm'), less: 'shallower', more: 'deeper', title: 'Depth of the back of the plate below the glenoid face at its centre' }, (v) => set((p) => { p.glen.depth = v; })),
      pl.wedge && pl.wedge.dir == null && stepper('Augment points', G.augDir, { step: 15, min: -360, max: 360, show: dirWord(onFace), less: 'turn back', more: 'turn forward' }, (v) => set((p) => { p.glen.augDir = v; })),
      stepper('Rotation', G.roll, { step: 5, min: -180, max: 180, show: (v) => `${v}°`, title: 'Turns the plate and its screw holes' }, (v) => set((p) => { p.glen.roll = v; })),
      hasPost && posts.length > 1 && pickRow('Post or peg', posts.map((l) => ({ v: l, t: `${l} mm` })), near(posts, G.post ?? posts[0]), (v) => set((p) => { p.glen.post = +v; const n = centralLengths(sys, pl, +v); if (n.length && p.glen.central) p.glen.central = near(n, p.glen.central); })),
      hasScrew && pickRow('Central screw', [...(cs.optional ? [{ v: 0, t: 'None' }] : []), ...cl.map((l) => ({ v: l, t: `${l} mm` }))], G.central === 0 && cs.optional ? 0 : near(cl, G.central ?? 30), (v) => set((p) => { p.glen.central = +v; })),
      hasScrew && cs.ds && !pl.centralD && pickRow('Its diameter', cs.ds.map((d) => ({ v: d, t: `${fmt(d, 1)} mm` })), G.centralD || cs.ds[0], (v) => set((p) => { p.glen.centralD = +v; })),
      el('div', { class: 'row gap wrap' }, el('button', { type: 'button', class: 'btn small', title: 'Version, tilt, depth and direction of the augment for the best contact with the least reaming', onclick: () => app.redo_('plate') }, 'Best position'), el('button', { type: 'button', class: 'btn small', onclick: () => app.redo_('screws') }, 'Re-aim screws')),
    ];
  }
  if (comp === 'screws') {
    const sys = glenoid(G.sys), plate = by(sys.baseplates, G.plate), holes = turnedHoles(sys, plate, plate.wedge ? plate.wedge.dir ?? G.augDir : 0), info = Object.fromEntries((ex.screws || []).map((s) => [s.id, s]));
    return [
      ...holes.filter((h) => G.screws[h.id]).flatMap((h) => {
        const k = h.id, t = holeName(h), s = G.screws[k], i = info[k], kinds = h.kinds || sys.screws.kinds, kind = screwKind(sys, h, s.kind), lock = kind.lock, lens = kind.lengths; return [
          el('div', { class: 'sub' }, check(t, s.on, (v) => set((p) => { p.glen.screws[k].on = v; })), el('span', { class: 'spacer' }), s.on && i ? el('span', { class: 'small muted' }, `${fmt(i.inside, 0)} mm in bone${i.exit ? ', far cortex passed' : ''}`) : null),
          s.on && pickRow('Length', lens.map((l) => ({ v: l, t: `${l} mm` })), near(lens, s.l), (v) => set((p) => { p.glen.screws[k].l = +v; })),
          s.on && kinds && kinds.length > 1 && pickRow('Type', kinds.map((x) => ({ v: x.id, t: x.label })), kind.id, (v) => set((p) => { p.glen.screws[k].kind = v; }, 'screws')),
          s.on && !lock && el('p', { class: 'small muted' }, `Locking screw with one direction: ${kind.away ? `${kind.away}° outwards` : 'parallel to the axis of the plate'}.`),
          s.on && lock > 0 && stepper('Aim up / down', s.up, { step: 1, min: -lock, max: lock, show: (v) => words(v, 'up', 'down') }, (v) => set((p) => { p.glen.screws[k].up = v; })),
          s.on && lock > 0 && stepper('Aim front / back', s.ant, { step: 1, min: -lock, max: lock, show: (v) => words(v, 'front', 'back') }, (v) => set((p) => { p.glen.screws[k].ant = v; })),
        ];
      }),
      el('div', { class: 'row gap wrap' }, el('button', { type: 'button', class: 'btn small', onclick: () => app.redo_('screws') }, 'Aim all automatically'), estTag(sys.screws)),
    ];
  }
  if (comp === 'sphere') {
    const sys = glenoid(G.sys), hs = humerus(H.sys), liners = new Set(hs.inserts.map((i) => val(i.d))), s = by(sys.spheres, G.sphere), usable = sys.spheres.filter((x) => liners.has(val(x.d)) && fits(by(sys.baseplates, G.plate), x));
    return [
      pickRow('Glenosphere', opt(usable.length ? usable : sys.spheres), s.id, (v) => app.setSphere(v), estTag(s)),
      val(s.ecc) > 0 && stepper('Eccentric towards', G.eccRoll, { step: 15, min: -180, max: 180, show: (v) => (v ? `${Math.abs(v)}° ${v > 0 ? 'front' : 'back'} of down` : 'straight down') }, (v) => set((p) => { p.glen.eccRoll = v; })),
      el('p', { class: 'small muted' }, `Radius ${fmt(val(s.d) / 2, 1)} mm, centre of rotation ${fmt(val(s.cor), 1)} mm lateral to the plate${val(s.ecc) ? `, ${fmt(val(s.ecc), 1)} mm eccentric` : ''}.`),
      el('div', { class: 'row gap wrap' }, el('button', { type: 'button', class: 'btn small', onclick: () => app.compare() }, 'Compare sizes by motion')),
    ];
  }
  if (comp === 'stem') {
    const sys = P.kind === 'hemi' ? hemi(H.sys) : humerus(H.sys), s = by(sys.stems, H.stem);
    return [
      sys.stems && pickRow('Stem', opt(sys.stems), s.id, (v) => app.setStem(v), estTag(s)),
      ...humeralPose(app, set), !!(sys.spacers || []).length && pickRow('Spacer', [{ v: 0, t: 'None' }, ...sys.spacers.map((x) => ({ v: val(x), t: `${val(x)} mm` }))], H.spacer || 0, (v) => set((p) => { p.hum.spacer = +v; })),
      el('div', { class: 'row gap wrap' }, sys.stems && el('button', { type: 'button', class: 'btn small', onclick: () => app.redo_('stem') }, 'Best-fitting size'), el('button', { type: 'button', class: 'btn small', onclick: () => app.redo_('humerus') }, 'Refit the humeral side')),
    ];
  }
  if (comp === 'liner') {
    const hs = humerus(H.sys), ball = by(glenoid(G.sys).spheres, G.sphere), D = val(ball.d), stm = hs.stems && by(hs.stems, H.stem), right = hs.inserts.filter((i) => val(i.d) === D && pairs(ball, i)), own = right.filter((i) => !i.meta || !stm || !stm.meta || i.meta === stm.meta), ins = own.length ? own : right, i = by(hs.inserts, H.insert), tr = by(hs.trays, H.tray), fit0 = ins.length ? ins : hs.inserts, may = fit0.filter((x) => !tr.only || tr.only(x)), fit = may.length ? may : fit0, plain = fit.filter((x) => !x.constrained && !x.special), low = fit.filter((x) => x.special), con = fit.filter((x) => x.constrained);
    return [
      hs.trays.length > 1 && pickRow('Tray', opt(hs.trays.filter((x) => trayTakes(x, D, ball.poly))), tr.id, (v) => set((p) => { p.hum.tray = v; }), estTag(tr)),
      val(tr.ecc) > 0 && tr.dir == null && stepper('Tray offset towards', H.trayDir, { step: 15, min: -360, max: 360, show: dirWord(around) }, (v) => set((p) => { p.hum.trayDir = v; })),
      pickRow('Liner', con.length || low.length ? [{ group: 'Standard', items: opt(plain) }, ...(low.length ? [{ group: 'Shallow, for more motion', items: opt(low) }] : []), ...(con.length ? [{ group: 'Constrained', items: opt(con) }] : [])] : opt(plain), i.id, (v) => set((p) => { p.hum.insert = v; }), estTag(i)),
      hs.faceDeg.length > 1 && i.angle == null && pickRow('Neck angle', opt(hs.faceDeg.filter((f) => f.id === H.face || faceFits(f, D, stm))), H.face, (v) => set((p) => { p.hum.face = v; }), estTag(by(hs.faceDeg, H.face))),
      i.special && el('p', { class: 'small muted' }, 'A shallower liner gives more motion and resists dislocation less.'),
      i.constrained && el('p', { class: 'small muted' }, 'A constrained liner resists dislocation and gives less motion.'),
    ];
  }
  const sys = hemi(H.sys), h = by(sys.heads, H.head), ecc = (h.ecc || []).map(val);
  return [
    pickRow('Head', opt(sys.heads), h.id, (v) => set((p) => { p.hum.head = v; const e = (by(sys.heads, v).ecc || []).map(val); if (e.length) p.hum.ecc = near(e, p.hum.ecc || 0); }), estTag(h)),
    ecc.length > 1 && pickRow('Eccentricity', ecc.map((e) => ({ v: e, t: `${e} mm` })), near(ecc, H.ecc ?? ecc[0]), (v) => set((p) => { p.hum.ecc = +v; })),
    ecc.some((e) => e > 0) && stepper('Offset towards', H.eccDir || 0, { step: 15, min: -360, max: 360, show: dirWord(around) }, (v) => set((p) => { p.hum.eccDir = v; })),
    stepper('Head height', H.gap || 0, { step: 0.5, min: -3, max: 8, show: (v) => words(v, 'proud', 'sunk', ' mm', 1), less: 'lower', more: 'higher', title: 'Gap between the head and the cut' }, (v) => set((p) => { p.hum.gap = v; })),
    ...(sys.stems ? [] : humeralPose(app, set)),
    el('div', { class: 'row gap wrap' }, el('button', { type: 'button', class: 'btn small', onclick: () => app.redo_('humerus') }, 'Refit to the native head')),
  ];
}
const humeralPose = ({ st }, set) => { const H = st.plan.hum; return [
  stepper('Retroversion', H.retro, { min: -30, max: 90, show: (v) => words(v, 'retrov.', 'antev.'), less: 'less retroversion', more: 'more retroversion', title: 'Against the forearm. It relies on the native version shown under Patient.' }, (v) => set((p) => { p.hum.retro = v; })),
  stepper('Varus / valgus', H.varus || 0, { step: 0.5, min: -12, max: 12, show: (v) => words(v, 'varus', 'valgus', '°', 1), less: 'more valgus', more: 'more varus', title: 'Tilts the stem in the shaft. Varus: the tip moves to the outer cortex. The cut follows the stem.' }, (v) => set((p) => { p.hum.varus = v; })),
  stepper('Tip front / back', H.flex || 0, { step: 0.5, min: -12, max: 12, show: (v) => words(v, 'back', 'front', '°', 1), less: 'tip forwards', more: 'tip backwards', title: 'Tilts the stem in the shaft, seen from the side' }, (v) => set((p) => { p.hum.flex = v; })),
  stepper('Cut height', H.cut, { step: 0.5, min: -12, max: 12, show: (v) => words(v, 'higher', 'lower', ' mm', 1), less: 'lower cut', more: 'higher cut', title: 'From the anatomic neck' }, (v) => set((p) => { p.hum.cut = v; })),
  stepper('Medial / lateral', H.ml, { step: 0.5, min: -8, max: 8, show: (v) => words(v, 'medial', 'lateral', ' mm', 1), less: 'lateral', more: 'medial' }, (v) => set((p) => { p.hum.ml = v; })),
  stepper('Front / back', H.ap, { step: 0.5, min: -8, max: 8, show: (v) => words(v, 'back', 'front', ' mm', 1), less: 'forwards', more: 'backwards' }, (v) => set((p) => { p.hum.ap = v; })),
]; };

const RED = 0xff6b5e, GREEN = 0x4ecb8f, BLUE = 0x5aa2ff;
/** Drag handles in the 3D view for a component, or null when it only has choices. */
export function gizmoFor(comp, out) {
  const s = out.sites, h = s.hum, neg = (v) => v.map((x) => -x);
  if (comp === 'baseplate' && s.glen) { const g = s.glen; return { pivot: g.b, arm: false, parts: ['baseplate', 'post', 'screw', 'glenosphere'], handles: [
    { id: 'si', type: 'move', dir: g.u, color: GREEN, step: 0.5 }, { id: 'gap', type: 'move', dir: g.a, color: RED, step: 0.5 }, { id: 'depth', type: 'move', dir: g.n, color: BLUE, step: 0.5 },
    { id: 'version', type: 'turn', dir: g.u, color: GREEN, r: 0.8 }, { id: 'tilt', type: 'turn', dir: neg(g.a), color: RED, r: 0.72 }, { id: 'roll', type: 'turn', dir: g.n, color: BLUE, r: 0.64, step: 5 }] }; }
  if (comp === 'stem' || comp === 'head') { const post = [h.axis[1] * h.m[2] - h.axis[2] * h.m[1], h.axis[2] * h.m[0] - h.axis[0] * h.m[2], h.axis[0] * h.m[1] - h.axis[1] * h.m[0]]; return { pivot: h.o, arm: true, parts: ['stem', 'body', 'tray', 'liner', 'head'], handles: [
    { id: 'cut', type: 'move', dir: h.k, color: GREEN, step: 0.5 }, { id: 'ml', type: 'move', dir: h.m, color: BLUE, step: 0.5 }, { id: 'hap', type: 'move', dir: post, color: RED, step: 0.5 }, { id: 'retro', type: 'turn', dir: h.axis, color: GREEN, r: 0.8 }, { id: 'varus', type: 'turn', dir: post, color: RED, r: 0.72, step: 0.5 }, { id: 'flex', type: 'turn', dir: h.m, color: BLUE, r: 0.64, step: 0.5 }] }; }
  return null;
}
const mm = (a, b) => (v) => words(v, a, b, ' mm', 1), dg = (a, b) => (v) => words(v, a, b);
export const HANDLE = {
  si: { at: (p) => p.glen.si, put: (p, v) => { p.glen.si += v; }, show: mm('up', 'down'), t: 'Baseplate' }, gap: { at: (p) => p.glen.ap, put: (p, v) => { p.glen.ap += v; }, show: mm('front', 'back'), t: 'Baseplate' },
  depth: { at: (p) => p.glen.depth, put: (p, v) => { p.glen.depth -= v; }, neg: true, show: (v) => fmt(v, 1, ' mm'), t: 'Reaming depth' }, version: { at: (p) => p.glen.version, put: (p, v) => { p.glen.version += v; }, show: dg('anteversion', 'retroversion'), t: 'Baseplate' },
  tilt: { at: (p) => p.glen.tilt, put: (p, v) => { p.glen.tilt += v; }, show: dg('superior tilt', 'inferior tilt'), t: 'Baseplate' }, roll: { at: (p) => p.glen.roll, put: (p, v) => { p.glen.roll += v; }, show: (v) => `${v}° rotation`, t: 'Baseplate' },
  cut: { at: (p) => p.hum.cut, put: (p, v) => { p.hum.cut += v; }, show: mm('higher', 'lower'), t: 'Humeral cut' }, ml: { at: (p) => p.hum.ml, put: (p, v) => { p.hum.ml += v; }, show: mm('medial', 'lateral'), t: 'Stem' },
  varus: { at: (p) => p.hum.varus || 0, put: (p, v) => { p.hum.varus = (p.hum.varus || 0) + v; }, show: (v) => words(v, 'varus', 'valgus', '°', 1), t: 'Stem' }, flex: { at: (p) => p.hum.flex || 0, put: (p, v) => { p.hum.flex = (p.hum.flex || 0) + v; }, show: (v) => words(v, 'back', 'front', '°', 1), t: 'Tip of the stem' },
  hap: { at: (p) => p.hum.ap, put: (p, v) => { p.hum.ap += v; }, show: mm('back', 'front'), t: 'Stem' }, retro: { at: (p) => p.hum.retro, put: (p, v) => { p.hum.retro += v; }, show: dg('retroversion', 'anteversion'), t: 'Stem' },
};
