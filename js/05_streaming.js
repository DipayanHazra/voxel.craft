/* Chunk streaming: generates, meshes and unloads chunks around the player (detail radius up to 32 chunks). */

let offs = [];
function buildOffs() {
  offs = [];
  for (let dx = -RD - 3; dx <= RD + 3; dx++)
    for (let dz = -RD - 3; dz <= RD + 3; dz++) {
      const d = dx * dx + dz * dz;
      if (d <= (RD + 2.2) ** 2) offs.push([dx, dz, d]);
    }
  offs.sort((a, b) => a[2] - b[2]);
}
const dirty = new Set();
let pcx = 1e9,
  pcz = 1e9;
const ready8 = (c) => {
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) if (!chunks.has(K(c.cx + a, c.cz + b))) return false;
  return true;
};
function flushDirty(n) {
  for (const c of dirty) {
    dirty.delete(c);
    if (c.meshed && chunks.get(K(c.cx, c.cz)) === c) buildChunk(c);
    if (--n <= 0) break;
  }
}
function stream(ms) {
  const cx = Math.floor(P.x) >> 4,
    cz = Math.floor(P.z) >> 4;
  if (cx != pcx || cz != pcz) {
    pcx = cx;
    pcz = cz;
    for (const [k, c] of chunks) {
      if ((c.cx - cx) ** 2 + (c.cz - cz) ** 2 > (RD + 3) ** 2) {
        dispose(c);
        dirty.delete(c);
        if (!c.mod) chunks.delete(k);
      }
    }
  }
  const t0 = performance.now();
  for (const [dx, dz, d] of offs) {
    if (d > (RD + 0.5) ** 2) break;
    const c = chunks.get(K(cx + dx, cz + dz));
    if (!c || c.meshed || !ready8(c)) continue;
    buildChunk(c);
    if (performance.now() - t0 > ms / 2) break;
  }
  for (const [dx, dz] of offs) {
    const k = K(cx + dx, cz + dz);
    if (!chunks.has(k)) {
      chunks.set(k, genChunk(cx + dx, cz + dz));
      if (performance.now() - t0 > ms) break;
    }
  }
  flushDirty(3);
}
