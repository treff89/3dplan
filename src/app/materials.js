// How implant materials look in 3D. Metals mirror a neutral room that is computed on the page (no image files).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const M = (color, metalness, roughness, extra = {}) => ({ color, metalness, roughness, envMapIntensity: 0.9, ...extra });
/** satin, ti: machined titanium; polished: cobalt chrome; grit: blasted; porous: 3D-printed or plasma-sprayed; tm: trabecular metal; ha: hydroxyapatite; tin: gold-coloured nitride; poly: polyethylene; pyro: pyrocarbon. */
export const MATERIALS = {
  satin: M(0xaeb4bc, 0.85, 0.42), ti: M(0x9ba1a9, 0.8, 0.45), polished: M(0xd5dae0, 1, 0.13), grit: M(0x83888f, 0.45, 0.8), porous: M(0x6d7177, 0.25, 0.95, { bumps: 1 }), tm: M(0x45494f, 0.3, 0.95, { bumps: 1 }), ha: M(0xd2cfc6, 0.02, 0.92, { bumps: 0.7, envMapIntensity: 0.4 }),
  tin: M(0xd3a24a, 1, 0.24), blue: M(0x2f59b8, 0.85, 0.3), gold: M(0xd2a95c, 0.9, 0.3), poly: M(0xddd3ba, 0, 0.55, { envMapIntensity: 0.22 }), pyro: M(0x191b1e, 0.15, 0.16), dark: M(0x14161a, 0, 0.9, { envMapIntensity: 0.1 }),
};

/** Fine grain for porous surfaces, made in space so it needs no texture coordinates. */
function grain(mat, amount) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vObj;
float h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat gr = n3(vObj * 2.6) * .6 + n3(vObj * 5.5) * .4; diffuseColor.rgb *= mix(1., .55 + .9 * gr, ${(0.85 * amount).toFixed(2)});`);
  }; mat.customProgramCacheKey = () => `grain${amount}`; return mat;
}
export function implantMaterial(name, extra = {}) { const { bumps, ...m } = MATERIALS[name] || MATERIALS.satin, mat = new THREE.MeshStandardMaterial({ ...m, ...extra }); return bumps ? grain(mat, bumps) : mat; }
/** Room reflections for the metals. */
export function roomLight(renderer) { const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(new RoomEnvironment(), 0.04).texture; g.dispose(); return t; }
const LINE = new THREE.LineBasicMaterial({ color: 0x10151c, transparent: true, opacity: 0.42, depthWrite: false });
/** Thin lines along the sharp edges of a part, so that holes and seams also show on faces seen straight on. */
export function edgeLines(m, deg = 34) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setIndex(new THREE.BufferAttribute(m.indices, 1)); const l = new THREE.LineSegments(new THREE.EdgesGeometry(g, deg), LINE); l.renderOrder = 1; l.raycast = () => {}; g.dispose(); return l; }
/** Geometry with crisp edges where faces meet at more than `deg`. */
export function crisp(m, deg = 26) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setIndex(new THREE.BufferAttribute(m.indices, 1)); return toCreasedNormals(g, (deg * Math.PI) / 180); }
