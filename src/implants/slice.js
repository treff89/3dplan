// Cutting a mesh with a plane, for the outlines on the CT slices. Kept apart so that the page does not load the solid modeller.
/** Intersection of a mesh with the plane (p, n): line segments [[a, b], ...] in space. */
export function sliceMesh(mesh, p, n) {
  const P = mesh.positions, F = mesh.indices, s = [], d = new Float32Array(P.length / 3);
  for (let i = 0; i < d.length; i++) d[i] = (P[3 * i] - p[0]) * n[0] + (P[3 * i + 1] - p[1]) * n[1] + (P[3 * i + 2] - p[2]) * n[2];
  for (let t = 0; t < F.length; t += 3) {
    const a = F[t], b = F[t + 1], c = F[t + 2], sa = d[a] >= 0, sb = d[b] >= 0, sc = d[c] >= 0;
    if (sa === sb && sb === sc) continue;
    const q = []; for (const [i, j] of [[a, b], [b, c], [c, a]]) if ((d[i] >= 0) !== (d[j] >= 0)) { const u = d[i] / (d[i] - d[j]); q.push([0, 1, 2].map((k) => P[3 * i + k] + u * (P[3 * j + k] - P[3 * i + k]))); }
    if (q.length === 2) s.push(q);
  }
  return s;
}
