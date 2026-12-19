/* Block editing, water (sources, 5-block flow, drying when the source is blocked, pouring down cliffs) and falling sand. */

const wq = new Map(),
  sq = new Map(),
  wk = (x, y, z) => x + "," + y + "," + z;
function wake(x, y, z) {
  for (const [a, b, c] of [
    [0, 0, 0],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ])
    wq.set(wk(x + a, y + b, z + c), [x + a, y + b, z + c]);
}
function setB(x, y, z, t, lv) {
  const c = C(x, z);
  if (!c || y < 0 || y >= H) return;
  const lx = x & 15,
    lz = z & 15,
    col = lx + 16 * lz,
    i = col + 256 * y;
  c.b[i] = t;
  c.w[i] = t == 7 ? lv || 8 : t == 23 ? lv : t == 5 && lv == 2 ? 2 : 0;
  c.mod = 1;
  const cl = (q) => !q || q == 5 || q == 7 || q == 8 || q == 37;
  if (!cl(t)) {
    if (y > c.top[col]) c.top[col] = y;
  } else if (c.top[col] == y) {
    let yy = y - 1;
    while (yy > 0 && cl(c.b[col + 256 * yy])) yy--;
    c.top[col] = yy;
  }
  if (!t && get(x, y + 1, z) == 8) setB(x, y + 1, z, 0);
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      if ((a < 0 && lx) || (a > 0 && lx < 15) || (b < 0 && lz) || (b > 0 && lz < 15)) continue;
      const n = chunks.get(K(c.cx + a, c.cz + b));
      if (n) dirty.add(n);
    }
  wake(x, y, z);
  if (t == 6) sq.set(wk(x, y, z), [x, y, z]);
  if (y + 1 < H) sq.set(wk(x, y + 1, z), [x, y + 1, z]);
}
const D4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
function waterFed(x, y, z, l) {
  // flowing water only survives while a source feeds it
  if (get(x, y + 1, z) == 7) return true;
  if (l < 8) for (const [a, d] of D4) if (get(x + a, y, z + d) == 7 && lvl(x + a, y, z + d) > l) return true;
  return false;
}
function dropDist(x, y, z) {
  // steps (1-4) to a place the water can fall, per direction; 99 = none
  const res = [99, 99, 99, 99];
  for (let di = 0; di < 4; di++) {
    const seen = new Set([x + "," + z]);
    let fr = [[x + D4[di][0], z + D4[di][1]]];
    for (let d = 1; d <= 4 && fr.length && res[di] == 99; d++) {
      const nx = [];
      for (const [cx, cz] of fr) {
        const k = cx + "," + cz;
        if (seen.has(k)) continue;
        seen.add(k);
        const q = get(cx, y, cz);
        if (q && q != 7 && q != 8) continue;
        const bb = get(cx, y - 1, cz);
        if (bb == 0 || bb == 8) {
          res[di] = d;
          break;
        }
        for (const [a, e] of D4) nx.push([cx + a, cz + e]);
      }
      fr = nx;
    }
  }
  return res;
}
function tickWater() {
  const L = [...wq.values()];
  wq.clear();
  for (const [x, y, z] of L) {
    if (get(x, y, z) != 7) continue;
    const l = lvl(x, y, z),
      b = get(x, y - 1, z);
    if (l < 9 && !waterFed(x, y, z, l)) {
      setB(x, y, z, 0);
      continue;
    } // source blocked -> flow dries up
    if (y > 0 && (b == 0 || b == 8))
      setB(x, y - 1, z, 7, 8); // falls until it hits a block
    else if (b == 7) {
      if (lvl(x, y - 1, z) < 8) setB(x, y - 1, z, 7, 8);
    } else if (l > 1) {
      const dd = dropDist(x, y, z),
        mn = Math.min(...dd); // a cliff nearby: pour that way, do not spread
      for (let di = 0; di < 4; di++) {
        if (mn < 99 && dd[di] != mn) continue;
        const [a, d] = D4[di],
          n = get(x + a, y, z + d),
          nl = l >= 8 ? 5 : l - 1; // reaches 5 blocks on flat ground
        if (n == 0 || n == 8 || (n == 7 && lvl(x + a, y, z + d) < nl)) setB(x + a, y, z + d, 7, nl);
      }
    }
  }
}
function tickSand() {
  const L = [...sq.values()];
  sq.clear();
  for (const [x, y, z] of L) {
    if (get(x, y, z) != 6 || y < 1) continue;
    const b = get(x, y - 1, z);
    if (b == 0 || b == 8 || b == 7) {
      setB(x, y, z, 0);
      spawnFall(x, y, z);
    }
  }
}
