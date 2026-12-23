import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { buildPrint, mirrorX, write3MF, volumeOf, fillVoids } from '../src/shoulder/print.js';
import { sphereCap, cylinder } from '../src/implants/geometry.js';
import { edgeCheck, meshComponents } from '../src/core/meshops.js';

const closed = (m) => { const c = edgeCheck(m.indices, m.positions.length / 3); return m.indices.length > 0 && !c.boundaryEdges && !c.nonManifoldEdges; };
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * b, `${a} is not within ${tol * 100}% of ${b}`);

/** Stub bone field like boneField's: 100 units per mm, positive inside. */
function ballField(c, r, voxel = 1) {
  const n = Math.ceil((2 * r + 8) / voxel), origin = c.map((v) => v - r - 4), F = new Int16Array(n ** 3);
  for (let k = 0, q = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, q++) F[q] = Math.max(-100, Math.min(100, 100 * (r - Math.hypot(origin[0] + i * voxel - c[0], origin[1] + j * voxel - c[1], origin[2] + k * voxel - c[2]))));
  return { dims: [n, n, n], voxel, origin, F };
}
const ball = (c, r) => sphereCap(c, [0, 0, 1], r, 180);
const lens = (r, d) => (Math.PI * (4 * r + d) * (2 * r - d) ** 2) / 12; // overlap of two equal spheres

test('union of overlapping closed meshes is one watertight solid of the right volume', () => {
  const { objects } = buildPrint([{ name: 'a', meshes: [ball([0, 0, 0], 10)] }, { name: 'b', meshes: [ball([12, 0, 0], 10)] }], { voxel: 0.5 });
  assert.equal(objects.length, 1);
  const m = objects[0];
  assert.ok(closed(m));
  assert.equal(meshComponents(m.indices, m.positions.length / 3).count, 1);
  near(volumeOf(m), 2 * (4 / 3) * Math.PI * 1000 - lens(10, 12), 0.03);
});

test('a drilled bone is fused with its screw, and crumbs away from the implants are dropped', () => {
  const screw = cylinder([0, 0, 0], [1, 0, 0], 20, 2);
  const drill = { sdf: ([x, y, z]) => Math.max(Math.hypot(y, z) - 1.7, -x - 1, x - 20) };
  const crumb = { name: 'crumb', field: ballField([0, 20, 0], 2) };
  const { objects } = buildPrint([{ name: 'bone', field: ballField([0, 0, 0], 12), edits: [drill] }, crumb, { name: 'screws', meshes: [screw], inflate: 0.3 }]);
  const m = objects[0];
  assert.ok(closed(m));
  assert.equal(meshComponents(m.indices, m.positions.length / 3).count, 1);
  near(volumeOf(m), (4 / 3) * Math.PI * 12 ** 3 + Math.PI * 4 * 8, 0.03);
});

test('sealed voids are filled', () => {
  const dims = [9, 9, 9], F = new Int16Array(729).fill(-50);
  for (let k = 2; k < 7; k++) for (let j = 2; j < 7; j++) for (let i = 2; i < 7; i++) F[i + 9 * (j + 9 * k)] = 50;
  F[4 + 9 * (4 + 9 * 4)] = -50;
  assert.equal(fillVoids(F, dims), 1);
  const hollow = { name: 'shell', field: ballField([0, 0, 0], 10), edits: [{ sdf: (p) => Math.hypot(...p) - 5 }] };
  near(volumeOf(buildPrint([hollow]).objects[0]), (4 / 3) * Math.PI * 1000, 0.03);
});

test('left side: mirrored in x with normals still outwards', () => {
  const { objects } = buildPrint([{ name: 'a', meshes: [ball([30, 5, 0], 8)] }], { place: mirrorX });
  const m = objects[0], xs = m.positions.filter((_, i) => i % 3 === 0);
  assert.ok(Math.max(...xs) < 0);
  near(volumeOf(m), (4 / 3) * Math.PI * 512, 0.04); // negative if the winding had not been flipped
});

test('separate components keep their names and position in one 3MF, without patient fields', () => {
  const glenosphere = ball([14, 0, 0], 6);
  const { objects } = buildPrint([{ name: 'bone', field: ballField([0, 0, 0], 10) }, { name: 'glenosphere', meshes: [glenosphere] }], { solid: false });
  assert.deepEqual(objects.map((o) => o.name), ['bone', 'glenosphere']);
  assert.ok(objects.every(closed));
  assert.deepEqual(objects[1].positions, glenosphere.positions); // implants are not re-surfaced
  const files = unzipSync(write3MF(objects, '3dplan scapula R'));
  assert.deepEqual(Object.keys(files).sort(), ['3D/3dmodel.model', '[Content_Types].xml', '_rels/.rels']);
  const xml = strFromU8(files['3D/3dmodel.model']);
  assert.deepEqual([...xml.matchAll(/<object id="\d+" type="model" name="([^"]*)"/g)].map((x) => x[1]), ['bone', 'glenosphere', '3dplan scapula R']);
  assert.equal([...xml.matchAll(/<component objectid/g)].length, 2);
  assert.match(xml, /<item objectid="3"\/>/);
  assert.deepEqual([...xml.matchAll(/<metadata name="([^"]*)"/g)].map((x) => x[1]), ['Title', 'Application']);
});
