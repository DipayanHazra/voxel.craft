/* Leaves: stick and apple drops, decay when no log is nearby. */

const decayQ = [];
function leafDrops(x, y, z) {
  if (Math.random() < 0.2) spawnDrop(18, x, y, z);
  if (Math.random() < 0.06) spawnDrop(19, x, y, z);
}
function scheduleDecay(x, y, z) {
  // natural leaves with no log within 4 leaf-steps rot away (placed leaves never do)
  const R = 8,
    N = 2 * R + 1,
    dist = new Int8Array(N * N * N).fill(-1),
    q = [],
    ix = (a, b, c) => a + R + N * (b + R + N * (c + R));
  for (let a = -R; a <= R; a++)
    for (let b = -R; b <= R; b++)
      for (let c = -R; c <= R; c++)
        if (get(x + a, y + b, z + c) == 4) {
          dist[ix(a, b, c)] = 0;
          q.push([a, b, c]);
        }
  for (let h = 0; h < q.length; h++) {
    const [a, b, c] = q[h],
      d = dist[ix(a, b, c)];
    if (d >= 4) continue;
    for (const [da, db, dc] of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ]) {
      const A = a + da,
        B = b + db,
        E = c + dc;
      if (
        Math.abs(A) > R ||
        Math.abs(B) > R ||
        Math.abs(E) > R ||
        dist[ix(A, B, E)] >= 0 ||
        get(x + A, y + B, z + E) != 5
      )
        continue;
      dist[ix(A, B, E)] = d + 1;
      q.push([A, B, E]);
    }
  }
  for (let a = -4; a <= 4; a++)
    for (let b = -4; b <= 4; b++)
      for (let c = -4; c <= 4; c++)
        if (get(x + a, y + b, z + c) == 5 && dist[ix(a, b, c)] < 0 && lvl(x + a, y + b, z + c) != 2)
          decayQ.push({ x: x + a, y: y + b, z: z + c, t: 0.4 + Math.random() * 4 });
}
function updateDecay(dt) {
  for (let i = decayQ.length - 1; i >= 0; i--) {
    const d = decayQ[i];
    d.t -= dt;
    if (d.t > 0) continue;
    decayQ.splice(i, 1);
    if (get(d.x, d.y, d.z) != 5 || lvl(d.x, d.y, d.z) == 2) continue;
    burst(d.x, d.y, d.z, 6);
    setB(d.x, d.y, d.z, 0);
    leafDrops(d.x, d.y, d.z);
  }
}
