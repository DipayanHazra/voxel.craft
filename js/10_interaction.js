/* Targeting ray, block highlight and block placing. */

const REACH = 6,
  dirv = new THREE.Vector3();
function raycast() {
  camera.getWorldDirection(dirv);
  const o = camera.position;
  let x = Math.floor(o.x),
    y = Math.floor(o.y),
    z = Math.floor(o.z);
  const sx = Math.sign(dirv.x),
    sy = Math.sign(dirv.y),
    sz = Math.sign(dirv.z);
  const td = (d) => (d == 0 ? Infinity : Math.abs(1 / d));
  const dx = td(dirv.x),
    dy = td(dirv.y),
    dz = td(dirv.z);
  let mx = dirv.x == 0 ? Infinity : (sx > 0 ? x + 1 - o.x : o.x - x) * dx;
  let my = dirv.y == 0 ? Infinity : (sy > 0 ? y + 1 - o.y : o.y - y) * dy;
  let mz = dirv.z == 0 ? Infinity : (sz > 0 ? z + 1 - o.z : o.z - z) * dz;
  let f = [0, 0, 0],
    t = 0;
  while (t <= REACH) {
    const b = get(x, y, z);
    if (b && b != 7) return { x, y, z, px: x - f[0], py: y - f[1], pz: z - f[2] }; // water is ignored by the ray
    if (mx < my && mx < mz) {
      x += sx;
      t = mx;
      mx += dx;
      f = [sx, 0, 0];
    } else if (my < mz) {
      y += sy;
      t = my;
      my += dy;
      f = [0, sy, 0];
    } else {
      z += sz;
      t = mz;
      mz += dz;
      f = [0, 0, sz];
    }
  }
  return null;
}
const hl = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
  new THREE.LineBasicMaterial({ color: 0x000000 }),
);
hl.visible = false;
scene.add(hl);
function act(hit) {
  if (!hit) return;
  if (held.place) {
    const { px, py, pz } = hit,
      sel = slots[selSlot];
    if (!sel || isSp(sel) || cnts[selSlot] < 1) return;
    if (py < 0 || py >= H || sol(get(px, py, pz))) return;
    if (
      sel != 7 &&
      px + 1 > P.x - PR &&
      px < P.x + PR &&
      pz + 1 > P.z - PR &&
      pz < P.z + PR &&
      py + 1 > P.y &&
      py < P.y + PH
    )
      return;
    setB(px, py, pz, sel, sel == 5 ? 2 : 8);
    flushDirty(9);
    swing();
    if (sel != 7) {
      if (--cnts[selSlot] <= 0) {
        slots[selSlot] = 0;
        cnts[selSlot] = 0;
      }
      updateUI();
    }
  }
}
