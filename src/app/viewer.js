// three.js viewer: bones, implants, muscles, contacts and the adjustment handles.
// All data arrive in right-shoulder space; `root` is mirrored in x for a left shoulder, so directions, drags and angles are
// worked out in the local (right-shoulder) space of the group that is dragged and only projected through the world matrix.
// Mouse: left-drag rotates, right-drag pans, wheel zooms, double-click re-centres. Click an implant to adjust it.
import * as THREE from 'three';
import { crisp, edgeLines, implantMaterial, roomLight } from './materials.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export const PART_COLOR = {
  scapula: 0xe3dac8, humerus: 0xd8d2c6, clavicle: 0xc9c3b6,
  baseplate: 0x9fb2c6, post: 0x9fb2c6, screw: 0xc7d0da, glenosphere: 0xd5e2ee, stem: 0x8fa6bd, body: 0x8fa6bd, tray: 0xb0bfd0, liner: 0xf4f1e4, head: 0x3d444d,
};
export const PICK = { baseplate: 'baseplate', post: 'baseplate', body: 'stem', screw: 'screws', glenosphere: 'sphere', stem: 'stem', tray: 'liner', liner: 'liner', head: 'head' };
const v3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
const geometry = (m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setIndex(new THREE.BufferAttribute(m.indices, 1)); g.computeVertexNormals(); return g; };
/** Row-major 3x3 M about `from`, landing on `to`: x -> M (x - from) + to. */
const rigid = (M, from, to) => { const t = [0, 1, 2].map((a) => to[a] - M[3 * a] * from[0] - M[3 * a + 1] * from[1] - M[3 * a + 2] * from[2]); return new THREE.Matrix4().set(M[0], M[1], M[2], t[0], M[3], M[4], M[5], t[1], M[6], M[7], M[8], t[2], 0, 0, 0, 1); };

/** Best-fit sphere of the native head: a faint ball, its outline as a circle that always faces the viewer, and its centre. */
function fitSphere({ c, r }) {
  const g = new THREE.Group(), col = 0x45d6e8, ball = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.1, depthWrite: false }));
  const front = { color: col, transparent: true, depthTest: false, depthWrite: false }, ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.28, r + 0.28, 128), new THREE.MeshBasicMaterial({ ...front, opacity: 0.95, side: THREE.DoubleSide })), dot = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), new THREE.MeshBasicMaterial(front));
  const w = new THREE.Matrix4(); ring.onBeforeRender = (_r, _s, cam) => { // turned to the camera, whatever the arm does; also in the mirrored space of a left shoulder
    w.copy(g.matrixWorld).invert().multiply(cam.matrixWorld); const X = new THREE.Vector3().setFromMatrixColumn(w, 0).normalize(), Y = new THREE.Vector3().setFromMatrixColumn(w, 1).normalize(), Z = X.clone().cross(Y); ring.matrix.makeBasis(X, Y, Z); ring.matrixWorld.multiplyMatrices(g.matrixWorld, ring.matrix); ring.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, ring.matrixWorld); };
  ring.matrixAutoUpdate = false; ball.renderOrder = 20; ring.renderOrder = 34; dot.renderOrder = 34; for (const o of [ball, ring, dot]) { o.raycast = () => {}; g.add(o); } g.position.set(c[0], c[1], c[2]); g.userData = { fit: true, own: true }; return g;
}
/** A red mark at the point where the implant comes out of the bone, always in front, with a line to it. */
function alarm(k) {
  const g = new THREE.Group(), W = 480, H = 96, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), tx = `${k.mm.toFixed(1)} mm ${k.word || 'outside'}`;
  c.font = '600 44px system-ui, sans-serif'; const w = Math.min(W - 4, c.measureText(tx).width + 118); c.translate((W - w) / 2, 0); c.fillStyle = '#ff2d20'; c.beginPath(); c.roundRect(2, 6, w - 4, H - 12, 42); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(48, H / 2, 28, 0, 7); c.fill(); c.fillStyle = '#ff2d20'; c.font = '800 46px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 48, H / 2 + 3); c.fillStyle = '#fff'; c.font = '600 44px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText(tx, 90, H / 2 + 3);
  const p = v3(k.p), at = p.clone().addScaledVector(v3(k.out), 24), map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true })); s.scale.set(48, 9.6, 1); s.position.copy(at); s.renderOrder = 42;
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, at]), new THREE.LineBasicMaterial({ color: 0xff2d20, depthTest: false, transparent: true })), dot = new THREE.Mesh(new THREE.SphereGeometry(1.3, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff2d20, depthTest: false, transparent: true })); dot.position.copy(p); line.renderOrder = 40; dot.renderOrder = 41;
  for (const o of [line, dot, s]) { o.raycast = () => {}; g.add(o); } g.userData = { part: 'mark', own: true }; return g;
}
export class PlanViewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 1, 5, 6000);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x39424e, 1.35));
    this.key = new THREE.DirectionalLight(0xffffff, 1.9); this.scene.add(this.key, this.key.target);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.fixed = new THREE.Group(); this.arm = new THREE.Group(); this.arm.matrixAutoUpdate = false; // arm: everything that moves with the humerus
    this.overlay = new THREE.Group(); this.muscles = new THREE.Group(); this.lines = new THREE.Group();
    this.root.add(this.fixed, this.arm, this.overlay, this.muscles, this.lines);
    this.gizmo = new THREE.Group(); this.gizmo.matrixAutoUpdate = false; this.root.add(this.gizmo); this._giz = null;
    this.bones = new Map(); this.planBones = new Map(); this.opacity = { scapula: 1, humerus: 1 };
    this.mode = 'plan'; this.fit = null; this.fitOn = true; this.apart = 0; this.needsRender = true; this.pose = null; this.sel = null; this.anim = null; this.shapes = new Map(); this.env = roomLight(this.renderer);
    this.controls = null; this._controlsFor(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), 600);
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    canvas.addEventListener('dblclick', (e) => { const h = this._ray(e).intersectObjects(this._solid(), true)[0]; if (h) { this.controls.target.copy(h.point); this.requestRender(); } });
    // handles take the drag before the orbit controls see it (capture listeners run first)
    canvas.addEventListener('pointerdown', (e) => this._gizDown(e), { capture: true });
    canvas.addEventListener('pointermove', (e) => this._gizMove(e));
    canvas.addEventListener('pointerup', (e) => this._gizUp(e), { capture: true });
    canvas.addEventListener('pointercancel', (e) => this._gizUp(e, true), { capture: true });
    canvas.addEventListener('pointerdown', (e) => { this._down = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', (e) => { if (!this._down || e.button !== 0) return; const d = Math.hypot(e.clientX - this._down[0], e.clientY - this._down[1]); this._down = null; if (d < 4 && this.onPick) this.onPick(this.hitImplant(e), this._ray(e).intersectObjects(this._solid(), true).some((h) => h.object.visible)); });
    const loop = () => { requestAnimationFrame(loop); const moved = this.controls.update(); this._stepAnim(); if (moved || this.needsRender) { this.needsRender = false; this.render(); } };
    requestAnimationFrame(loop);
  }
  requestRender() { this.needsRender = true; }
  /** The sphere that fits the native head best, on the humerus. */
  showFit(on) { this.fitOn = on; this.applyMode(); }

  /** OrbitControls fixes its "up" when created: make new controls whenever the view's up direction changes. */
  _controlsFor(target, dir, up, dist) {
    if (this.controls) this.controls.dispose();
    const cam = this.camera; cam.up.copy(up).normalize(); cam.position.copy(target).addScaledVector(dir.clone().normalize(), dist); cam.lookAt(target);
    const c = new OrbitControls(cam, this.canvas); Object.assign(c, { enableDamping: true, dampingFactor: 0.15, rotateSpeed: 0.9, zoomSpeed: 1.1, panSpeed: 0.9, screenSpacePanning: true, zoomToCursor: true });
    c.target.copy(target); c.addEventListener('change', () => this.requestRender()); c.update(); this.controls = c; this.requestRender();
  }
  resize() { const el = this.canvas.parentElement, w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.requestRender(); }
  render() {
    this._gizSync(); const cam = this.camera, m = cam.matrixWorld, d = this.isolate ? 0.7 * cam.position.distanceTo(this.controls.target) : 0; // seen straight on, flat metal would reflect a light at the camera
    this.key.position.copy(cam.position).addScaledVector(new THREE.Vector3().setFromMatrixColumn(m, 0), -0.7 * d).addScaledVector(new THREE.Vector3().setFromMatrixColumn(m, 1), d);
    this.key.target.position.copy(this.controls.target); this.renderer.render(this.scene, this.camera); }
  _w(p) { return v3(p).applyMatrix4(this.root.matrixWorld); }
  _wd(d) { return v3(d).transformDirection(this.root.matrixWorld); }

  /** a: analysed case. */
  setCase(a) {
    for (const g of [this.fixed, this.arm, this.overlay, this.muscles, this.lines]) clear(g);
    this.bones.clear(); this.planBones.clear(); this.setGizmo(null); this.case = a; this.out = null; this.pose = null; this.apart = 0;
    this.root.scale.set(a.summary.side === 'L' ? -1 : 1, 1, 1); this.root.updateMatrixWorld(true);
    for (const m of a.meshes) { const mesh = new THREE.Mesh(geometry(m), boneMat(m.part)); mesh.userData = { bone: m.part }; this.bones.set(m.part, mesh); (m.part === 'humerus' ? this.arm : this.fixed).add(mesh); }
    const f = a.summary.headFit; this.fit = f ? fitSphere(f) : null; if (this.fit) { this.fit.visible = this.fitOn; this.arm.add(this.fit); }
    this.setArm(null); this.applyMode(); this.view('front');
  }
  /** Standard views in the scapular frame. */
  view(name, dist = null) {
    const f = this.case && this.case.summary.frame; if (!f) return; this.isolate = name === 'glenoid' ? 'glenoid' : null; this.back = null; this.applyMode(); const g = this.case.summary.glenoid, L = v3(f.L), A = v3(f.A), U = v3(f.U);
    const dir = { front: A, back: A.clone().negate(), side: L, top: U, medial: L.clone().negate(), glenoid: v3(g.n) }[name] || A, up = name === 'top' ? A.clone() : U;
    const t = v3(g.faceCentre).addScaledVector(L, name === 'side' || name === 'glenoid' ? 0 : 8).addScaledVector(U, -18), s = this.root.scale.x; for (const q of [dir, up, t]) q.x *= s;
    this.viewName = name; this._controlsFor(t, dir, up, dist || (this.camera.aspect < 0.9 ? 620 : 470));
  }
  /** Look straight at one component and hide what is in front of it: the humerus for the glenoid side, and for the baseplate and
   *  screws also the sphere; the scapula for the humeral side. unface() brings everything back, with the camera where it was. */
  face(comp) {
    const s = this.out && this.out.sites, hum = HUMERAL.includes(comp); if (!s || (!hum && !s.glen)) return;
    if (!this.back) this.back = this._cam(); this.isolate = comp; this.applyMode();
    const g = s.glen, h = s.hum, M = this.anim ? this.anim.M : this.arm.matrix, ax = v3(h.axis), k = v3(h.k); let t, dir, up, dist = 210;
    if (!hum) { t = v3(comp === 'sphere' ? g.centre : g.b); dir = v3(g.n); up = v3(g.u); } else if (comp === 'stem') { dir = v3(h.m).cross(ax); up = ax; t = v3(h.o).addScaledVector(ax, -38); dist = 330; } else { dir = k; up = ax.clone().addScaledVector(k, -ax.dot(k)); t = v3(h.centre); }
    if (this.camera.aspect < 0.9 && comp !== 'stem') t.addScaledVector(up.normalize(), -15); // on a phone the settings cover the lower part
    if (hum) { t.applyMatrix4(M); dir.transformDirection(M); up.transformDirection(M); } const W = this.root.matrixWorld;
    this.viewName = null; this._controlsFor(t.applyMatrix4(W), dir.transformDirection(W), up.transformDirection(W), dist * (this.camera.aspect < 0.9 ? 1.3 : 1));
  }
  unface() { const b = this.back; this.back = null; if (this.isolate) { this.isolate = null; this.applyMode(); } if (b) this._restore(b); }
  _cam() { return { p: this.camera.position.clone(), u: this.camera.up.clone(), t: this.controls.target.clone(), v: this.viewName }; }
  _restore(c) { this._controlsFor(c.t, c.p.clone().sub(c.t), c.u, c.p.distanceTo(c.t)); this.viewName = c.v; }
  _solid() { return [this.fixed, this.arm].filter((g) => g.visible); }
  _ray(e) { const r = this.canvas.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera); return rc; }

  // ── plan ──
  setPlan(out, plan) {
    this._gizCancel(); this.out = out; this.plan = plan;
    for (const g of [this.fixed, this.arm]) for (const c of [...g.children]) if (c.userData.part || c.userData.planBone) remove(c);
    this.planBones.clear();
    const used = new Set();
    for (const m of out.meshes) {
      if (m.bone) { const mesh = new THREE.Mesh(geometry(m), boneMat(m.part)); mesh.userData = { planBone: m.part }; this.planBones.set(m.part, mesh); (m.part === 'humerus' ? this.arm : this.fixed).add(mesh); continue; }
      if (m.part === 'outside') { const red = new THREE.Mesh(geometry(m), new THREE.MeshStandardMaterial({ color: 0xff1f12, emissive: 0xc01208, emissiveIntensity: 0.75, metalness: 0, roughness: 0.55, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12 })); red.userData = { part: 'outside', own: true }; red.renderOrder = 7; red.raycast = () => {}; this.arm.add(red); continue; }
      const poly = m.part === 'liner', mat = new THREE.MeshStandardMaterial({ color: PART_COLOR[m.part] || 0xaaaaaa, metalness: poly || m.part === 'head' ? 0.05 : 0.55, roughness: poly ? 0.6 : m.part === 'glenosphere' ? 0.18 : 0.38, side: poly ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: m.part === 'tray' || m.part === 'stem', polygonOffsetFactor: 2, polygonOffsetUnits: 8 }); // where the liner lies on the tray, the liner is drawn
      if (m.mat) { used.add(m.key); (m.side === 'humerus' ? this.arm : this.fixed).add(this._implant(m)); continue; }
      const mesh = new THREE.Mesh(geometry(m), mat); mesh.userData = { part: m.part, id: m.id || null }; (m.side === 'humerus' ? this.arm : this.fixed).add(mesh);
    }
    for (const k of (out.outside && out.outside.marks) || []) this.arm.add(alarm(k)); // follows the arm
    if (this.shapes.size > 120) for (const [k, s] of this.shapes) if (!used.has(k)) { s.geo.dispose(); if (s.lines) s.lines.geometry.dispose(); this.shapes.delete(k); }
    if (this.isolate && !out.sites.glen && !HUMERAL.includes(this.isolate)) this.unface();
    this.restM = rigid(out.pose.rest, out.pose.Hc, out.pose.C);
    this.applyMode(); this._tint();
  }
  /** A detailed implant part. Its geometry is made once per size and moved to where the plan puts it. */
  _implant(m) {
    let s = this.shapes.get(m.key); const F = frameMatrix(m.frame); if (!s) { s = { geo: crisp(m), lines: m.part === 'screw' ? null : edgeLines(m), inv: F.clone().invert() }; this.shapes.set(m.key, s); }
    const mesh = new THREE.Mesh(s.geo, implantMaterial(m.mat, { envMap: this.env, polygonOffset: m.part === 'tray' || m.part === 'stem' || m.part === 'body', polygonOffsetFactor: 2, polygonOffsetUnits: 8 })); mesh.userData = { part: m.part, id: m.id || null, shared: true }; mesh.applyMatrix4(F.multiply(s.inv)); if (s.lines) { const l = s.lines.clone(); l.raycast = () => {}; mesh.add(l); } return mesh;
  }
  /** plan | before | motion; parts of the joint can be pulled apart to work on one side. */
  setMode(mode) { this.mode = mode; if (mode !== 'motion') { this.pose = null; this.setContacts(null); } this.applyMode(); }
  setApart(mm, animate = true) { this.apart = mm; this.applyMode(animate); }
  setShow(side, on) { this.hide = { ...(this.hide || {}), [side]: !on }; this.applyMode(); }
  applyMode(animate = false) {
    const pre = this.mode === 'before' || !this.out, hide = this.hide || {}, iso = this.mode === 'plan' && !pre ? this.isolate : null, hum = HUMERAL.includes(iso);
    for (const [k, m] of this.bones) m.visible = (pre || !this.planBones.has(k)) && !(k === 'clavicle' && hide.clavicle);
    for (const m of this.planBones.values()) m.visible = !pre;
    for (const g of [this.fixed, this.arm]) for (const c of g.children) if (c.userData.part) c.visible = !pre && !(c.userData.part === 'glenosphere' && (iso === 'baseplate' || iso === 'screws'));
    this.fixed.visible = !hide.glenoid && !hum; this.arm.visible = !hide.humerus && !(iso && !hum); this.muscles.visible = !pre; this.lines.visible = !pre; if (this.fit) this.fit.visible = this.fitOn && this.mode !== 'motion';
    let M = pre ? new THREE.Matrix4() : (this.mode === 'motion' && this.pose) || this.restM || new THREE.Matrix4();
    if (!pre && this.mode === 'plan' && this.apart) { const L = this.case.summary.frame.L, o = new THREE.Matrix4().makeTranslation(L[0] * this.apart, L[1] * this.apart, L[2] * this.apart); M = o.multiply(M); }
    for (const c of this.fixed.children) if (['baseplate', 'post'].includes(c.userData.part)) { const see = iso === 'screws'; Object.assign(c.material, { transparent: see, opacity: see ? 0.3 : 1, depthWrite: !see, needsUpdate: true }); c.renderOrder = see ? 6 : 0; }
    this.setArm(M, animate); this.setBoneOpacity();
  }
  setBoneOpacity(o = {}) {
    Object.assign(this.opacity, o);
    for (const [k, m] of [...this.bones, ...this.planBones]) { const q = k === 'humerus' ? Math.min(this.opacity.humerus, this.mode === 'plan' && this.isolate === 'stem' ? 0.35 : 1) : Math.min(this.opacity.scapula, this.mode === 'plan' && this.isolate === 'screws' ? 0.4 : 1), mt = m.material; mt.transparent = q < 0.999; mt.opacity = q; mt.depthWrite = q >= 0.999; mt.needsUpdate = true; m.renderOrder = q < 0.999 ? 5 : 0; }
    this.requestRender();
  }
  /** Pose of the humerus: rotation (row-major) about the joint. */
  setPose(p) { this.pose = p ? rigid(p.M, p.Hc, p.C) : null; if (this.mode === 'motion') { this.setArm(this.pose || this.restM, false); this.setContacts(p && p.contacts); } }
  /** Place the humerus in any mode, without contacts (native joint in the muscle view). */
  setArmPose(p) { this.setArm(rigid(p.M, p.Hc, p.C)); }
  setArm(M, animate = false) {
    const T = M || new THREE.Matrix4();
    if (animate) { const d = (m) => { const o = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }; m.decompose(o.p, o.q, o.s); return o; }; this.anim = { a: d(this.arm.matrix), b: d(T), t0: performance.now(), ms: 420, M: T }; } else { this.anim = null; this.arm.matrix.copy(T); this.arm.matrixWorldNeedsUpdate = true; }
    this.requestRender();
  }
  _stepAnim() {
    const A = this.anim; if (!A) return; const u = Math.min(1, (performance.now() - A.t0) / A.ms), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
    if (u >= 1) { this.arm.matrix.copy(A.M); this.anim = null; } else this.arm.matrix.compose(A.a.p.clone().lerp(A.b.p, e), A.a.q.clone().slerp(A.b.q, e), new THREE.Vector3(1, 1, 1));
    this.arm.matrixWorldNeedsUpdate = true; this.needsRender = true;
  }
  setContacts(points) {
    clear(this.overlay); if (points && points.length) {
      const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30, depthTest: false, transparent: true, opacity: 0.9 }), points.length), m = new THREE.Matrix4();
      points.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); inst.setMatrixAt(i, m); }); inst.renderOrder = 30; this.overlay.add(inst);
    }
    this.requestRender();
  }
  /** Muscle lines of action [{ g, P: [[x,y,z]...] }] in world space (arm at 30 degrees). */
  setMuscles(paths, colours, width = 1.3) {
    clear(this.muscles); for (const p of paths || []) { if (p.P.length < 2) continue; const c = new THREE.CatmullRomCurve3(p.P.map(v3), false, 'centripetal'), t = new THREE.Mesh(new THREE.TubeGeometry(c, 40, width, 7), new THREE.MeshStandardMaterial({ color: new THREE.Color(colours[p.g] || '#c44'), roughness: 0.7 })); t.userData.muscle = p.g; this.muscles.add(t); }
    this.requestRender();
  }
  /** Reference lines [{ a, b, color, arm }]. */
  setLines(list) { clear(this.lines); for (const l of list || []) { const g = new THREE.BufferGeometry().setFromPoints([v3(l.a), v3(l.b)]), o = new THREE.Line(g, new THREE.LineDashedMaterial({ color: l.color || 0x6aa9f2, dashSize: 4, gapSize: 2.5, depthTest: false, transparent: true })); o.computeLineDistances(); o.renderOrder = 25; this.lines.add(o); } this.requestRender(); }

  /** Implant part under the cursor, or null; opaque bone in front hides it. */
  hitImplant(e) {
    if (this.mode === 'before' || !this.out) return null; const rc = this._ray(e), vis = [];
    for (const g of this._solid()) for (const c of g.children) if (c.visible && !c.userData.own && c.material.opacity >= 0.999 && (c.userData.part || c.userData.bone || c.userData.planBone)) vis.push(c);
    const h = rc.intersectObjects(vis, false)[0]; return h && h.object.userData.part ? { part: h.object.userData.part, comp: PICK[h.object.userData.part], id: h.object.userData.id, point: h.point } : null;
  }
  select(comp) { this.sel = comp; this._tint(); }
  _tint() { for (const g of [this.fixed, this.arm]) for (const c of g.children) if (c.userData.part && !c.userData.own) c.material.emissive.setHex(this.sel && PICK[c.userData.part] === this.sel ? 0x5a3608 : 0x000000); this.requestRender(); }

  // ── handles ──
  /** spec: { pivot, arm: bool, handles: [{ id, type: 'move' | 'turn', dir, color, r }] } in right-shoulder space (arm: scanned humerus). */
  setGizmo(spec) {
    this._gizCancel(); clear(this.gizmo); this._giz = null;
    if (spec && spec.handles.length) {
      const inner = new THREE.Group(); inner.matrixAutoUpdate = false; const picks = [], pickMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false });
      for (const h of spec.handles) {
        const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: h.color, depthTest: false, transparent: true, opacity: 0.95 }); let pick;
        if (h.type === 'move') {
          const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 16), m), c2 = c1.clone(); c1.position.y = 0.98; c2.position.y = -0.98; c2.rotation.x = Math.PI;
          pick = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.3, 8), pickMat); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.75, 10), m), c1, c2, pick); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3(h.dir).normalize());
        } else { pick = new THREE.Mesh(new THREE.TorusGeometry(h.r || 0.8, 0.1, 6, 48), pickMat); g.add(new THREE.Mesh(new THREE.TorusGeometry(h.r || 0.8, 0.024, 8, 72), m), pick); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v3(h.dir).normalize()); }
        pick.userData.handle = h; picks.push(pick); g.traverse((o) => { o.renderOrder = 40; }); g.userData.handle = h; inner.add(g);
      }
      this.gizmo.add(inner); this._giz = { spec, inner, picks, drag: null, D: new THREE.Matrix4() };
    }
    this.requestRender();
  }
  /** Keep the handles on the component and at a constant size on screen. */
  _gizSync() {
    const G = this._giz; if (!G) return; if (G.spec.arm) this.gizmo.matrix.copy(this.arm.matrix); else this.gizmo.matrix.identity(); this.gizmo.matrixWorldNeedsUpdate = true; this.gizmo.updateMatrixWorld(true);
    const P = v3(G.spec.pivot), Pw = P.clone().applyMatrix4(this.gizmo.matrixWorld), s = Math.max(8, this.camera.position.distanceTo(Pw) * 0.062);
    G.inner.matrix.copy(G.D).multiply(new THREE.Matrix4().makeTranslation(P.x, P.y, P.z).multiply(new THREE.Matrix4().makeScale(s, s, s))); G.inner.matrixWorldNeedsUpdate = true;
    const view = Pw.sub(this.camera.position).normalize(); // an arrow pointing at the viewer is only a dot over the other handles
    for (const g of G.inner.children) if (g.userData.handle.type === 'move') g.visible = Math.abs(v3(g.userData.handle.dir).transformDirection(this.gizmo.matrixWorld).dot(view)) < 0.95;
  }
  _gizRay(e) { const G = this._giz; if (!G) return null; this._gizSync(); this.gizmo.updateMatrixWorld(true); return this._ray(e).intersectObjects(G.picks.filter((p) => p.parent.visible), false)[0] || null; }
  _px(v) { const r = this.canvas.getBoundingClientRect(), p = v.clone().project(this.camera); return new THREE.Vector2(((p.x + 1) / 2) * r.width, ((1 - p.y) / 2) * r.height); }
  _gizDown(e) {
    if (e.button !== 0) return; const h = this._gizRay(e); if (!h) return; const G = this._giz, hd = h.object.userData.handle;
    e.stopImmediatePropagation(); e.preventDefault(); this._down = null; this.controls.enabled = false; this.canvas.setPointerCapture(e.pointerId);
    const W = this.gizmo.matrixWorld, inv = W.clone().invert(), P = v3(G.spec.pivot), k = v3(hd.dir).normalize(), at = (p) => this._px(p.clone().applyMatrix4(W)), q = h.point.clone().applyMatrix4(inv), r = q.clone().sub(P);
    const rate = hd.type === 'move' ? at(P.clone().add(k)).sub(at(P)) : at(q.clone().addScaledVector(k.clone().cross(r), 0.01)).sub(at(q)).multiplyScalar(100); // pixels per mm, or per radian
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0), Pw = P.clone().applyMatrix4(W), face = this._px(Pw.clone().add(right)).sub(this._px(Pw)).length() * (hd.type === 'move' ? 1 : r.length());
    const min = Math.max(0.35 * face, hd.type === 'move' ? 9 : 4 * (180 / Math.PI)); if (rate.length() > 1e-6 && rate.length() < min) rate.setLength(min); // fine enough for implant work, even seen end-on
    G.drag = { hd, x0: e.clientX, y0: e.clientY, rate, value: 0, P, id: e.pointerId };
    const g = G.spec.arm ? this.arm : this.fixed, set = new Set(G.spec.parts || []); G.preview = g.children.filter((c) => set.has(c.userData.part)).map((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; return { o, m: o.matrix.clone() }; });
  }
  _gizMove(e) {
    const G = this._giz; if (!G) return; if (!G.drag) { this.canvas.style.cursor = !this._down && this._gizRay(e) ? 'grab' : ''; return; }
    const d = G.drag, rr = d.rate.lengthSq(); if (rr < 0.04) return; let v = new THREE.Vector2(e.clientX - d.x0, e.clientY - d.y0).dot(d.rate) / rr; if (d.hd.type === 'turn') v *= 180 / Math.PI; if (e.shiftKey) v *= 0.2;
    const st = d.hd.step || (d.hd.type === 'turn' ? 1 : 0.5); v = Math.round(v / st) * st; if (v === d.value) return; d.value = v;
    const k = v3(d.hd.dir).normalize(); if (d.hd.type === 'move') G.D.makeTranslation(k.x * v, k.y * v, k.z * v); else G.D.makeTranslation(d.P.x, d.P.y, d.P.z).multiply(new THREE.Matrix4().makeRotationAxis(k, (v * Math.PI) / 180)).multiply(new THREE.Matrix4().makeTranslation(-d.P.x, -d.P.y, -d.P.z));
    for (const t of G.preview || []) { t.o.matrix.multiplyMatrices(G.D, t.m); t.o.matrixWorldNeedsUpdate = true; }
    this.canvas.style.cursor = 'grabbing'; if (this.onGizmoDrag) this.onGizmoDrag(d.hd, v); this.requestRender();
  }
  _gizUp(e, cancel = false) {
    const G = this._giz; if (!G || !G.drag) return; e.stopImmediatePropagation(); const d = G.drag; G.drag = null; try { this.canvas.releasePointerCapture(d.id); } catch { /* already released */ }
    this.controls.enabled = true; this.canvas.style.cursor = ''; this._down = null;
    if (cancel || !d.value) { this._gizCancel(); this.requestRender(); return; }
    if (this.onGizmoCommit) this.onGizmoCommit(d.hd, d.value); // the preview stays until the new plan arrives
  }
  _gizCancel() { const G = this._giz; if (!G) return; for (const t of G.preview || []) { t.o.matrix.copy(t.m); t.o.matrixWorldNeedsUpdate = true; } G.preview = null; G.D.identity(); }

  /** JPEG of the current scene at a fixed size, optionally from a standard view, without handles. */
  snapshot({ w = 1200, h = 900, view = null, dist = null, bg = '#ffffff' } = {}) {
    const old = this.renderer.getSize(new THREE.Vector2()), pr = this.renderer.getPixelRatio(), cam = this._cam(), iso = this.isolate, back = this.back;
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.gizmo.visible = false; const sel = this.sel; this.select(null);
    if (view) this.view(view, dist); const b = this.scene.background; this.scene.background = new THREE.Color(bg); this.render(); const url = this.canvas.toDataURL('image/jpeg', 0.9);
    this.scene.background = b; this.gizmo.visible = true; this.select(sel); this.renderer.setPixelRatio(pr); this.renderer.setSize(old.x, old.y, false); this.camera.aspect = old.x / Math.max(1, old.y); this.camera.updateProjectionMatrix();
    if (view) { this._restore(cam); this.back = back; if (this.isolate !== iso) { this.isolate = iso; this.applyMode(); } } this.render(); return url;
  }
}
const HUMERAL = ['stem', 'liner', 'head'];
const boneMat = (part) => new THREE.MeshStandardMaterial({ color: PART_COLOR[part] || 0xcccccc, roughness: 0.82, metalness: 0.02 });
/** Frame [origin, X, Y, Z] of a component as a matrix. */
const frameMatrix = ([o, X, Y, Z]) => new THREE.Matrix4().set(X[0], Y[0], Z[0], o[0], X[1], Y[1], Z[1], o[1], X[2], Y[2], Z[2], o[2], 0, 0, 0, 1);
function remove(o) { if (o.parent) o.parent.remove(o); if (o.isGroup) clear(o); if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.material) o.material.dispose(); }
function clear(g) { for (const c of [...g.children]) { c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); g.remove(c); } }
