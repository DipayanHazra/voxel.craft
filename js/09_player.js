/* Player: position, collision box and spawn. */

const P = { x: 0, y: H, z: 0, vx: 0, vy: 0, vz: 0, ground: false, yaw: 0, pitch: 0 };
const PR = 0.3,
  PH = 1.8,
  EYE = 1.62;
function hits(x, y, z) {
  for (let ix = Math.floor(x - PR); ix <= Math.floor(x + PR); ix++)
    for (let iy = Math.floor(y); iy <= Math.floor(y + PH); iy++)
      for (let iz = Math.floor(z - PR); iz <= Math.floor(z + PR); iz++) if (sol(get(ix, iy, iz))) return true;
  return false;
}
function spawn() {
  const x = spawnX,
    z = spawnZ;
  let y = H - 1;
  while (y > 0) {
    const t = get(x, y, z);
    if (t && t != 4 && t != 5 && t != 7 && t != 8) break;
    y--;
  }
  P.x = x + 0.5;
  P.z = z + 0.5;
  P.y = y + 1.05;
  P.vx = P.vy = P.vz = 0;
  camera.position.set(P.x, P.y + EYE, P.z);
}
