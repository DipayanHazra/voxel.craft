/* Targeting ray, block highlight, placing blocks, bucket, crafting table and furnace. */

const REACH = 6,
  dirv = new THREE.Vector3();
function raycast(wt) {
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
    if (b && (b != 7 || (wt && lvl(x, y, z) >= 9)))
      return { x, y, z, px: x - f[0], py: y - f[1], pz: z - f[2] }; // water is ignored by the ray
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
    if (get(hit.x, hit.y, hit.z) == 20) {
      toggleInv(true);
      return;
    } // crafting table
    if (get(hit.x, hit.y, hit.z) == 23) {
      openFurnace(hit.x, hit.y, hit.z);
      return;
    } // furnace
    if (sel == 21) {
      // empty bucket: scoop up a water source
      if (get(hit.x, hit.y, hit.z) == 7 && lvl(hit.x, hit.y, hit.z) >= 9) {
        setB(hit.x, hit.y, hit.z, 0);
        flushDirty(9);
        if (!creative) {
          slots[selSlot] = 7;
          cnts[selSlot] = 1;
        }
        updateUI();
        swing();
      }
      return;
    }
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
    const fy = Math.sin(P.yaw),
      fz = Math.cos(P.yaw),
      face = Math.abs(fy) > Math.abs(fz) ? (fy > 0 ? 1 : 0) : fz > 0 ? 5 : 4; // furnace front faces you
    setB(px, py, pz, sel, sel == 5 ? 2 : sel == 7 ? 9 : sel == 23 ? face + 1 : 8);
    flushDirty(9);
    swing();
    if (!creative) {
      if (sel == 7) {
        slots[selSlot] = 21;
        cnts[selSlot] = 1;
      } else if (--cnts[selSlot] <= 0) {
        slots[selSlot] = 0;
        cnts[selSlot] = 0;
      }
    } // the bucket empties itself
    updateUI();
  }
}
