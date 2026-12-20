/* Effects: hand and held item animation, block cracks, break particles, water splash, mining. */

const hand = $("hand"),
  holdEl = $("hold"),
  TCOL = [],
  TPX = [],
  FR = [],
  parts = [],
  BT = { 1: 0, 2: 2, 3: 3, 4: 5, 5: 6, 6: 8, 9: 10, 10: 11, 11: 12, 12: 13, 13: 14, 20: 22, 23: 24, 37: 41 };
let swT = 0,
  swHold = 0,
  mT = 0,
  mCool = 0,
  mKey = "",
  crackT,
  handL = 1;
const crack = new THREE.Mesh(
  new THREE.BoxGeometry(1.003, 1.003, 1.003),
  new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }),
);
crack.visible = false;
scene.add(crack);
function makeCrack(img) {
  // 6 stages from the sheet, each frame centred on the face
  const tmp = document.createElement("canvas");
  tmp.width = 96;
  tmp.height = 16;
  const t2 = tmp.getContext("2d");
  t2.drawImage(img, 0, 0);
  const d = t2.getImageData(0, 0, 96, 16).data,
    cv = document.createElement("canvas");
  cv.width = 96;
  cv.height = 16;
  const c = cv.getContext("2d"),
    o = c.createImageData(96, 16);
  for (let st = 0; st < 6; st++) {
    const f = 5 - st;
    let n = 0,
      sx = 0,
      sy = 0,
      x0 = 16,
      x1 = -1,
      y0 = 16,
      y1 = -1;
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        if (d[(y * 96 + f * 16 + x) * 4 + 3] > 128) {
          n++;
          sx += x;
          sy += y;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
    const dx = n ? Math.max(-x0, Math.min(15 - x1, Math.round(7.5 - sx / n))) : 0,
      dy = n ? Math.max(-y0, Math.min(15 - y1, Math.round(7.5 - sy / n))) : 0;
    if (st == 5 && n) {
      const bw = x1 - x0 + 1,
        bh = y1 - y0 + 1; // last frame: stretched to fill the whole face evenly
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const si = ((y0 + Math.floor((y * bh) / 16)) * 96 + f * 16 + x0 + Math.floor((x * bw) / 16)) * 4;
          if (d[si + 3] > 128) o.data[(y * 96 + st * 16 + x) * 4 + 3] = d[si] > 200 ? 175 : 90;
        }
    } else
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const si = (y * 96 + f * 16 + x) * 4;
          if (d[si + 3] > 128) o.data[((y + dy) * 96 + st * 16 + x + dx) * 4 + 3] = d[si] > 200 ? 175 : 90;
        }
  }
  c.putImageData(o, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.repeat.set(1 / 6, 1);
  crack.material.map = t;
  crack.material.needsUpdate = true;
  return t;
}
function swing() {
  if (swT <= 0) swT = 0.3;
}
function updateHand(dt) {
  if (swT > 0) swT = Math.max(0, swT - dt);
  const p = swT > 0 ? Math.sin((1 - swT / 0.3) * Math.PI) : 0;
  const bx = Math.sin(bobT) * 5 * bobAmp,
    by = Math.abs(Math.sin(bobT)) * 7 * bobAmp;
  hand.style.transform = `translate(${bx - p * 46}px,${by - p * 26}px) rotate(${6 - p * 20}deg) scale(${1 + p * 0.08})`;
  holdEl.style.transform = `translate(${bx - p * 58}px,${by - p * 40}px) rotate(${-p * 16}deg) scale(${1 + p * 0.06})`;
  handL += (0.35 + 0.65 * skyLight(P.x, P.y + 1.2, P.z) - handL) * Math.min(1, dt * 6);
  const f = `brightness(${((0.3 + 0.7 * dayF) * handL).toFixed(3)})`;
  hand.style.filter = f;
  holdEl.style.filter = f;
}
const tileOf = (x, y, z) => {
  const t = get(x, y, z);
  return t == 8 ? (lvl(x, y, z) == 1 ? 15 : 7) : (BT[t] ?? 3);
};
function patchTex(tile) {
  // 4 texels (2x2) from a random offset of the block texture
  const d = TPX[tile];
  for (let tries = 0; tries < 10; tries++) {
    const ox = (Math.random() * 15) | 0,
      oy = (Math.random() * 15) | 0,
      cv = document.createElement("canvas");
    cv.width = cv.height = 2;
    const c = cv.getContext("2d"),
      im = c.createImageData(2, 2);
    let n = 0;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const q = ((oy + j) * 16 + ox + i) * 4,
          o = (j * 2 + i) * 4;
        if (d[q + 3] > 128) {
          im.data[o] = d[q];
          im.data[o + 1] = d[q + 1];
          im.data[o + 2] = d[q + 2];
          im.data[o + 3] = 255;
          n++;
        }
      }
    if (n >= 2 || tries == 9) {
      c.putImageData(im, 0, 0);
      const t = new THREE.CanvasTexture(cv);
      t.magFilter = t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      return t;
    }
  }
}
function addPart(tile, x, y, z, vx, vy, vz, sz, life) {
  const m0 = mat ? mat.color : _w,
    m = new THREE.SpriteMaterial({
      map: patchTex(tile),
      color: new THREE.Color(m0.r, m0.g, m0.b),
      fog: false,
      alphaTest: 0.3,
    });
  const s = new THREE.Sprite(m);
  s.position.set(x, y, z);
  s.scale.set(sz, sz, 1);
  scene.add(s);
  parts.push({ s, sz, v: new THREE.Vector3(vx, vy, vz), age: 0, life });
}
function burst(x, y, z, tile) {
  // block break: chips of the block's own texture
  const T = tile == 0 ? [0, 1, 2] : tile == 5 ? [4, 5] : [tile];
  for (let i = 0; i < 10; i++)
    addPart(
      T[(Math.random() * T.length) | 0],
      x + 0.15 + Math.random() * 0.7,
      y + 0.15 + Math.random() * 0.7,
      z + 0.15 + Math.random() * 0.7,
      (Math.random() - 0.5) * 3,
      Math.random() * 3 + 0.5,
      (Math.random() - 0.5) * 3,
      0.15 + Math.random() * 0.1,
      0.5 + Math.random() * 0.4,
    );
}
function splash(x, y, z, n) {
  // water droplets (water texture)
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283,
      r = Math.random() * 0.5,
      sp = 0.6 + Math.random() * 1.4;
    addPart(
      9,
      x + Math.cos(a) * r,
      y,
      z + Math.sin(a) * r,
      Math.cos(a) * sp,
      2.5 + Math.random() * 3,
      Math.sin(a) * sp,
      0.1 + Math.random() * 0.1,
      0.45 + Math.random() * 0.4,
    );
  }
}
function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.age += dt;
    if (p.age >= p.life) {
      scene.remove(p.s);
      if (p.s.material.map) p.s.material.map.dispose();
      p.s.material.dispose();
      parts.splice(i, 1);
      continue;
    }
    p.v.y -= 12 * dt;
    p.s.position.addScaledVector(p.v, dt);
    const k = p.sz * (1 - (p.age / p.life) * 0.5);
    p.s.scale.set(k, k, 1);
  }
}
function mining(dt, hit) {
  if (held.mine) {
    swHold -= dt;
    if (swHold <= 0) {
      swing();
      swHold = 0.32;
    }
  } else swHold = 0;
  if (mCool > 0) {
    mCool -= dt;
    crack.visible = false;
    return;
  }
  if (!(held.mine && hit && hit.y > 0 && get(hit.x, hit.y, hit.z) != 7)) {
    mT = 0;
    mKey = "";
    crack.visible = false;
    return;
  }
  const k = hit.x + "," + hit.y + "," + hit.z;
  if (k != mKey) {
    mKey = k;
    mT = 0;
  }
  const insta = instant || creative || get(hit.x, hit.y, hit.z) == 8,
    need = insta ? 0 : 0.5; // every block takes 0.5 s (plants are instant)
  mT += dt;
  if (mT >= need) {
    const bid = get(hit.x, hit.y, hit.z),
      fl = bid == 8 && lvl(hit.x, hit.y, hit.z) == 1;
    burst(hit.x, hit.y, hit.z, tileOf(hit.x, hit.y, hit.z));
    setB(hit.x, hit.y, hit.z, 0);
    flushDirty(9);
    {
      const did = fl ? 14 : bid == 8 || bid == 7 ? 0 : (DROP[bid] ?? bid);
      if (did && !creative) spawnDrop(did, hit.x, hit.y, hit.z);
    }
    if (bid == 23) dropFurnace(hit.x, hit.y, hit.z);
    if (bid == 5 && !creative) leafDrops(hit.x, hit.y, hit.z);
    if (bid == 4) scheduleDecay(hit.x, hit.y, hit.z);
    mT = 0;
    mKey = "";
    mCool = insta ? 0.2 : 0.05;
    crack.visible = false;
    return;
  }
  crack.visible = mT > 0;
  if (crack.visible) {
    crack.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    crackT.offset.x = Math.min(5, Math.floor((mT / need) * 6)) / 6;
  }
}
