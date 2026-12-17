/* World generation: seed, terrain from several noises, caves, water, sand, ores, trees, grass and flowers. One chunk = 16 x 64 x 16 blocks. */

// blocks: 0 air,1 grass,2 dirt,3 stone,4 log,5 leaves,6 sand,7 water,8 grass tuft
const CS = 16,
  H = 64,
  SEA = 24;
let RD = rdSet,
  S0 = 0,
  nC,
  nH,
  nD,
  nR,
  nM,
  nK,
  nL,
  nCl;
function setSeed(s) {
  S0 = s | 0;
  nC = mkNoise(S0);
  nH = mkNoise(S0 + 1);
  nD = mkNoise(S0 + 2);
  nR = mkNoise(S0 + 3);
  nM = mkNoise(S0 + 4);
  nK = mkNoise(S0 + 5);
  nL = mkNoise(S0 + 6);
  nCl = mkNoise(S0 + 7);
}
const SM = THREE.MathUtils.smoothstep,
  lerp = THREE.MathUtils.lerp;
function fbm(n, x, z, o) {
  let s = 0,
    a = 1,
    t = 0;
  for (let i = 0; i < o; i++) {
    s += a * n(x, 0.37, z);
    t += a;
    a *= 0.5;
    x *= 2;
    z *= 2;
  }
  return s / t;
}
function hash(a, b, c) {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177) ^ S0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function hBase(x, z) {
  const c = fbm(nC, x * 0.006, z * 0.006, 2),
    m = SM(c, -0.05, 0.35); // continents + mountain mask
  const hl = fbm(nH, x * 0.015, z * 0.015, 3),
    dt = fbm(nD, x * 0.06, z * 0.06, 2); // hills + fine detail
  const rg = Math.max(0, 1 - Math.abs(fbm(nR, x * 0.01, z * 0.01, 3)) * 2.2); // ridged mountains
  return (
    SEA +
    1 +
    c * 20 +
    hl * 7 * (0.4 + m) +
    dt * 2 +
    rg * rg * 22 * m -
    SM(fbm(nL, x * 0.011, z * 0.011, 2), 0.1, 0.28) * 16
  ); // minus lake basins
}
let spawnX = 0,
  spawnZ = 0,
  poolX = 1e6,
  poolZ = 1e6;
function height(x, z) {
  let h = hBase(x, z);
  const d = Math.hypot(x - poolX, z - poolZ);
  if (d < 16) h = lerp(h, SEA - 3, 1 - SM(d, 7, 16)); // guaranteed pool near spawn
  return Math.max(2, Math.min(H - 8, Math.round(h)));
}
function findSpawn() {
  for (let r = 0; r < 600; r += 3) {
    const n = Math.max(1, (r / 3) | 0);
    for (let a = 0; a < n; a++) {
      const t = (a / n) * 6.283,
        x = Math.round(Math.cos(t) * r),
        z = Math.round(Math.sin(t) * r);
      if (hBase(x, z) >= SEA + 3.5) {
        spawnX = x;
        spawnZ = z;
        poolX = x + 18;
        poolZ = z + 10;
        return;
      }
    }
  }
}
const dry = (x, z) => fbm(nM, x * 0.008 + 90, z * 0.008, 2) > 0.3;
const forest = (x, z) => fbm(nM, x * 0.02 + 31, z * 0.02 + 17, 2);
const chunks = new Map(),
  K = (cx, cz) => (cx + 2048) * 4096 + (cz + 2048);
const sol = (t) => t && t != 7 && t != 8;
const C = (x, z) => chunks.get(K(x >> 4, z >> 4));
function get(x, y, z) {
  if (y < 0) return 3;
  if (y >= H) return 0;
  const c = C(x, z);
  return c ? c.b[(x & 15) + 16 * ((z & 15) + 16 * y)] : 3;
}
function lvl(x, y, z) {
  const c = C(x, z);
  return c ? c.w[(x & 15) + 16 * ((z & 15) + 16 * y)] : 0;
}
function genChunk(cx, cz) {
  const b = new Uint8Array(256 * H),
    w = new Uint8Array(256 * H),
    top = new Int16Array(256),
    hs = new Int16Array(256),
    x0 = cx * 16,
    z0 = cz * 16;
  for (let lz = 0; lz < 16; lz++)
    for (let lx = 0; lx < 16; lx++) {
      const x = x0 + lx,
        z = z0 + lz,
        col = lx + 16 * lz,
        h = height(x, z);
      hs[col] = h;
      const sand = h <= SEA + 2;
      for (let y = 0; y <= h; y++) {
        let t;
        if (y > h - 4 && y > 0) t = sand ? 6 : y == h ? 1 : 2;
        else t = y > 2 && nK(x * 0.07, y * 0.09, z * 0.07) > 0.35 ? 0 : 3; // 3D Perlin caves
        b[col + 256 * y] = t;
      }
      for (let y = h + 1; y <= SEA; y++) {
        b[col + 256 * y] = 7;
        w[col + 256 * y] = 9;
      } // 9 = water source
    }
  const vein = (id, att, s0, s1, mode) => {
    // ore veins: random walks inside stone
    for (let i = 0; i < att; i++) {
      const rr = (k) => hash(cx * 7919 + i * 104729 + id * 31, cz * 3571 + id * 131 + k, id + k);
      let lx = (rr(1) * 16) | 0,
        lz = (rr(2) * 16) | 0;
      const h0 = hs[lx + 16 * lz];
      let y =
        mode == 0
          ? 1 + ((rr(3) * (h0 - 4)) | 0)
          : mode == 1
            ? h0 - 5 - ((rr(3) * 14) | 0)
            : 1 + ((rr(3) * 15) | 0);
      const n = s0 + ((rr(4) * (s1 - s0 + 1)) | 0);
      for (let k = 0; k < n; k++) {
        if (lx >= 0 && lx < 16 && lz >= 0 && lz < 16 && y > 0) {
          const q = lx + 16 * lz;
          if (y < hs[q] - 3 && b[q + 256 * y] == 3) b[q + 256 * y] = id;
        }
        const d = (hash(cx * 131 + i * 17 + k * 977, cz * 53 + id * 7, id + k) * 6) | 0,
          sg = d & 1 ? 1 : -1,
          ax = d >> 1;
        if (ax == 0) lx += sg;
        else if (ax == 1) lz += sg;
        else y += sg;
      }
    }
  };
  vein(11, 12, 6, 10, 0);
  vein(12, 7, 4, 7, 1);
  vein(13, 3, 3, 5, 2); // coal any height, iron shallow-underground, diamond deep
  for (let y = 1; y < H - 8; y++)
    for (let lz = 0; lz < 16; lz++)
      for (let lx = 0; lx < 16; lx++) {
        // ores showing on cave walls
        const col = lx + 16 * lz,
          i = col + 256 * y;
        if (b[i] != 3 || y > hs[col] - 4) continue;
        if (!(
          b[i + 256] == 0 ||
          b[i - 256] == 0 ||
          (lx > 0 && b[i - 1] == 0) ||
          (lx < 15 && b[i + 1] == 0) ||
          (lz > 0 && b[i - 16] == 0) ||
          (lz < 15 && b[i + 16] == 0)
        ))
          continue;
        const r = hash(x0 + lx, y * 7 + 3, z0 + lz);
        if (y <= 18 && r < 0.02) b[i] = 13;
        else if (r > 0.985) b[i] = 12;
        else if (r > 0.965) b[i] = 11;
      }
  const put = (x, y, z, t, air) => {
    const lx = x - x0,
      lz = z - z0;
    if (lx < 0 || lx > 15 || lz < 0 || lz > 15) return;
    const i = lx + 16 * lz + 256 * y;
    if (air && b[i]) return;
    b[i] = t;
  };
  for (let gx = Math.floor((x0 - 3) / 6); gx <= Math.floor((x0 + 18) / 6); gx++)
    for (let gz = Math.floor((z0 - 3) / 6); gz <= Math.floor((z0 + 18) / 6); gz++) {
      const tx = gx * 6 + 1 + ((hash(gx, gz, 1) * 4) | 0),
        tz = gz * 6 + 1 + ((hash(gx, gz, 2) * 4) | 0);
      if (tx < x0 - 2 || tx > x0 + 17 || tz < z0 - 2 || tz > z0 + 17) continue;
      if (hash(gx, gz, 3) > (forest(tx, tz) > 0.1 ? 0.75 : 0.1)) continue;
      const h = height(tx, tz);
      if (h <= SEA + 2) continue;
      const th = 4 + ((hash(gx, gz, 4) * 3) | 0),
        tp = h + th;
      if (tp + 2 >= H) continue;
      for (let i = 1; i <= th; i++) put(tx, h + i, tz, 4);
      for (let dy = -2; dy <= 1; dy++) {
        const r = dy < 0 ? 2 : 1;
        for (let dz = -r; dz <= r; dz++)
          for (let dx = -r; dx <= r; dx++) {
            if (dy == 1) {
              if (Math.abs(dx) + Math.abs(dz) > 1) continue;
            } else if (
              Math.abs(dx) == r &&
              Math.abs(dz) == r &&
              hash(tx * 7 + dx, tz * 13 + dz, dy + 9) < 0.5
            )
              continue;
            put(tx + dx, tp + dy, tz + dz, 5, true);
          }
      }
    }
  for (let lz = 0; lz < 16; lz++)
    for (let lx = 0; lx < 16; lx++) {
      // grass tufts in Perlin patches
      const col = lx + 16 * lz,
        h = hs[col];
      if (b[col + 256 * h] != 1 || b[col + 256 * (h + 1)]) continue;
      const x = x0 + lx,
        z = z0 + lz;
      if (hash(x, z, 9) < (nD(x * 0.13 + 71, 0.53, z * 0.13 + 43) > 0.12 ? 0.7 : 0.012))
        b[col + 256 * (h + 1)] = 8;
      else if (hash(x, z, 12) < (nD(x * 0.09 + 13, 0.21, z * 0.09 + 57) > 0.25 ? 0.06 : 0.002)) {
        b[col + 256 * (h + 1)] = 8;
        w[col + 256 * (h + 1)] = 1;
      } // flower
    }
  for (let col = 0; col < 256; col++) {
    let y = H - 1;
    while (y > 0) {
      const q = b[col + 256 * y];
      if (q && q != 5 && q != 7 && q != 8) break;
      y--;
    }
    top[col] = y;
  }
  return { cx, cz, b, w, top, mod: 0, meshed: false, m: null, pm: null, wm: null };
}
