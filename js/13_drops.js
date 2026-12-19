/* Dropped items (magnet pickup, shadows) and smooth falling sand. */

const drops = [],
  falls = [],
  geoC = {},
  DROP = { 1: 2, 3: 9, 5: 0, 11: 15, 12: 16, 13: 17 }; // grass->dirt, stone->cobble, leaves->nothing, ores->items
const shadowGeo = new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({
  color: 0x2a2a2a,
  transparent: true,
  opacity: 0.45,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
});
function itemGeo(id) {
  if (geoC[id]) return geoC[id];
  const pos = [],
    uv = [],
    col = [],
    ind = [],
    e = 0.002;
  if (isSp(id)) {
    const tile = ITEM_TILE[id],
      g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3),
    );
    g.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(
        [(tile + e) / NT, e, (tile + 1 - e) / NT, e, (tile + e) / NT, 1 - e, (tile + 1 - e) / NT, 1 - e],
        2,
      ),
    );
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    return (geoC[id] = g);
  }
  for (let fi = 0; fi < 6; fi++) {
    const f = FACES[fi],
      tile =
        id == 37
          ? 41
          : id == 23
            ? fi == 3 || fi == 2
              ? 23
              : fi == 5
                ? 25
                : 24
            : id == 20
              ? fi == 3
                ? 21
                : fi == 2
                  ? 11
                  : 22
              : id > 8
                ? id + 1
                : id == 6
                  ? 8
                  : id == 5
                    ? 6
                    : id == 4
                      ? fi == 2 || fi == 3
                        ? 4
                        : 5
                      : id == 3
                        ? 3
                        : id == 2
                          ? 2
                          : fi == 3
                            ? 0
                            : fi == 2
                              ? 2
                              : 1,
      n = pos.length / 3;
    for (const q of f.c) {
      pos.push(q[0] - 0.5, q[1] - 0.5, q[2] - 0.5);
      uv.push((tile + (q[3] ? 1 - e : e)) / NT, q[4] ? 1 - e : e);
      col.push(f.s, f.s, f.s);
    }
    ind.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ind);
  return (geoC[id] = g);
}
function skyLight(x, y, z) {
  // smooth sky exposure 0..1 (3x3 columns)
  const fx = Math.floor(x),
    fz = Math.floor(z);
  let s = 0;
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      const c = C(fx + a, fz + b);
      s += !c || y > c.top[((fx + a) & 15) + 16 * ((fz + b) & 15)] ? 1 : 0;
    }
  return s / 9;
}
function groundY(x, y, z) {
  const fx = Math.floor(x),
    fz = Math.floor(z);
  let yy = Math.min(H - 1, Math.floor(y + 0.3));
  for (; yy >= 0; yy--) if (sol(get(fx, yy, fz))) return yy + 1;
  return 0;
}
function spawnDrop(id, x, y, z) {
  const sc = isSp(id) ? 0.45 : 0.28,
    m = new THREE.Mesh(itemGeo(id), (isSp(id) || id == 37 ? pmat : mat).clone());
  m.scale.setScalar(sc);
  m.frustumCulled = false;
  const sh = new THREE.Mesh(shadowGeo, shadowMat);
  scene.add(m);
  scene.add(sh);
  drops.push({
    id,
    sc,
    l: 1,
    m,
    sh,
    x: x + 0.5,
    y: y + 0.1,
    z: z + 0.5,
    vx: (Math.random() - 0.5) * 1.6,
    vy: 3,
    vz: (Math.random() - 0.5) * 1.6,
    age: 0,
    t0: Math.random() * 6,
    mag: false,
  });
}
function updateDrops(dt) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.age += dt;
    const dx = P.x - d.x,
      dy = P.y + 0.9 - (d.y + 0.15),
      dz = P.z - d.z,
      dist = Math.hypot(dx, dy, dz) || 0.001;
    if (!d.mag && d.age > 0.45 && dist < 1.5 && canAdd(d.id)) d.mag = true; // magnet
    let hb = 0,
      gy = d.y;
    if (d.mag) {
      const sp = 5 + (1.5 - Math.min(dist, 1.5)) * 6;
      d.x += (dx / dist) * sp * dt;
      d.y += (dy / dist) * sp * dt;
      d.z += (dz / dist) * sp * dt;
      d.m.scale.setScalar(Math.max(0.04, d.sc * Math.min(1, dist / 1.2)));
      d.sh.visible = false;
      if (dist < 0.5) {
        addItem(d.id, 1);
        scene.remove(d.m);
        scene.remove(d.sh);
        d.m.material.dispose();
        drops.splice(i, 1);
        continue;
      }
    } else {
      gy = groundY(d.x, d.y, d.z);
      d.vy -= 20 * dt;
      d.y += d.vy * dt;
      if (d.y <= gy) {
        d.y = gy;
        d.vy = 0;
      }
      const nx = d.x + d.vx * dt,
        nz = d.z + d.vz * dt,
        cy = Math.floor(d.y + 0.1);
      if (!sol(get(Math.floor(nx), cy, Math.floor(d.z)))) d.x = nx;
      else d.vx = 0;
      if (!sol(get(Math.floor(d.x), cy, Math.floor(nz)))) d.z = nz;
      else d.vz = 0;
      if (d.y <= gy + 0.01) {
        const fr = Math.exp(-6 * dt);
        d.vx *= fr;
        d.vz *= fr;
        hb = 0.1 + Math.sin(d.age * 2.2 + d.t0) * 0.06;
      } // slow up/down bob
      const h = Math.max(0, d.y + hb - gy),
        s = 0.34 * (1 - Math.min(1, h / 1.5) * 0.45);
      d.sh.position.set(d.x, gy + 0.02, d.z);
      d.sh.scale.set(s, 1, s);
    }
    const tl = 0.35 + 0.65 * skyLight(d.x, d.y + 0.3, d.z);
    d.l += (tl - d.l) * Math.min(1, dt * 8);
    d.m.material.color.copy(mat.color).multiplyScalar(d.l);
    d.m.position.set(d.x, d.y + d.sc / 2 + hb, d.z);
    d.m.rotation.y += dt * 1.2;
  }
}
function spawnFall(x, y, z) {
  const m = new THREE.Mesh(itemGeo(6), mat.clone());
  m.frustumCulled = false;
  m.position.set(x + 0.5, y + 0.5, z + 0.5);
  scene.add(m);
  falls.push({ m, x, z, y, vy: 0 });
}
function updateFalls(dt) {
  for (let i = falls.length - 1; i >= 0; i--) {
    const f = falls[i];
    f.vy = Math.max(f.vy - 26 * dt, -30);
    f.y += f.vy * dt;
    const cy = Math.floor(f.y);
    if (sol(get(f.x, cy, f.z))) {
      let ly = cy + 1;
      while (ly < H && sol(get(f.x, ly, f.z))) ly++;
      setB(f.x, ly, f.z, 6);
      scene.remove(f.m);
      f.m.material.dispose();
      falls.splice(i, 1);
      continue;
    }
    f.m.material.color
      .copy(mat.color)
      .multiplyScalar(0.35 + 0.65 * skyLight(f.x + 0.5, f.y + 0.5, f.z + 0.5));
    f.m.position.set(f.x + 0.5, f.y + 0.5, f.z + 0.5);
  }
}
