/* Distant terrain: cheap coloured heightmap rings that extend the view beyond 32 chunks, up to 2048 chunks. */

const DETAIL_MAX = 32,
  LODN = 64;
const lodMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  lods = [];
let lodSig = "";
const lodLevels = () => (rdSet > DETAIL_MAX ? Math.max(1, Math.ceil(Math.log2((rdSet * 16) / 1024)) + 1) : 0);
function freeLOD() {
  for (const l of lods)
    if (l && l.m) {
      scene.remove(l.m);
      l.m.geometry.dispose();
    }
  lods.length = 0;
}
function buildLOD(k) {
  // level k covers a square of half-size 1024*2^k with 64 cells; the hole in the middle is the level below
  const R = 1024 * 2 ** k,
    cell = R / (LODN / 2),
    px = P.x,
    pz = P.z,
    cx0 = Math.floor(px / cell) * cell,
    cz0 = Math.floor(pz / cell) * cell;
  const inner = k == 0 ? (RD + 0.3) * 16 : 1024 * 2 ** (k - 1) * 0.9,
    maxD = rdSet * 16 + cell,
    V = LODN + 1,
    hs = new Float32Array(V * V);
  for (let j = 0; j < V; j++)
    for (let i = 0; i < V; i++) hs[i + V * j] = height(cx0 - R + i * cell, cz0 - R + j * cell);
  const pos = new Float32Array(V * V * 3),
    col = new Float32Array(V * V * 3),
    yo = -1.2 * (k + 1);
  const gC = TCOL[0] || [0.4, 0.65, 0.25],
    sC = TCOL[8] || [0.85, 0.8, 0.55],
    rC = TCOL[3] || [0.5, 0.5, 0.5],
    wC = TCOL[9] || [0.2, 0.4, 0.9];
  for (let j = 0; j < V; j++)
    for (let i = 0; i < V; i++) {
      const h = hs[i + V * j],
        o = (i + V * j) * 3,
        sl = ((hs[Math.min(V - 1, i + 1) + V * j] - hs[Math.max(0, i - 1) + V * j]) / (2 * cell)) * 8,
        sh = Math.max(0.75, Math.min(1.15, 1 - sl * 0.12));
      const c = h < SEA ? wC : h <= SEA + 2 ? sC : h > 46 ? rC : gC;
      pos[o] = cx0 - R + i * cell;
      pos[o + 1] = (h < SEA ? SEA + 0.9 : h + 1) + yo;
      pos[o + 2] = cz0 - R + j * cell;
      col[o] = c[0] * sh;
      col[o + 1] = c[1] * sh;
      col[o + 2] = c[2] * sh;
    }
  const ind = [];
  for (let j = 0; j < LODN; j++)
    for (let i = 0; i < LODN; i++) {
      const mx = cx0 - R + (i + 0.5) * cell - px,
        mz = cz0 - R + (j + 0.5) * cell - pz;
      if (k == 0 ? Math.hypot(mx, mz) < inner : Math.max(Math.abs(mx), Math.abs(mz)) < inner) continue;
      if (Math.hypot(mx, mz) > maxD) continue;
      const a = i + V * j;
      ind.push(a, a + 1, a + V, a + 1, a + V + 1, a + V);
    }
  const old = lods[k];
  if (old && old.m) {
    scene.remove(old.m);
    old.m.geometry.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(ind);
  const m = new THREE.Mesh(g, lodMat);
  m.frustumCulled = false;
  scene.add(m);
  lods[k] = { m, cx: px, cz: pz };
}
function updateLOD() {
  const n = lodLevels(),
    sig = rdSet + "|" + RD + "|" + S0;
  if (sig != lodSig) {
    freeLOD();
    lodSig = sig;
  }
  if (!n) return;
  lodMat.color.copy(mat.color);
  for (let k = 0; k < n; k++) {
    // one level per frame
    const l = lods[k],
      lim = (1024 * 2 ** k) / 8;
    if (!l || Math.abs(P.x - l.cx) > lim || Math.abs(P.z - l.cz) > lim) {
      buildLOD(k);
      return;
    }
  }
}
