/* Sky: 20 minute day/night cycle, sun, moon, stars and drifting clouds. */

let tod = 0.3,
  moonM,
  dayF = 1;
const SKY_DAY = new THREE.Color(0x86aefe),
  SKY_NIGHT = new THREE.Color(0x0a0b12),
  DUSK = new THREE.Color(0xff9a5c),
  WFOG = new THREE.Color(0x2c5bdc),
  _c = new THREE.Color(),
  _w = new THREE.Color(1, 1, 1),
  NIGHT_TINT = new THREE.Color(0.3, 0.34, 0.5),
  _d = new THREE.Vector3();
const sunTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  const x = c.getContext("2d");
  x.fillStyle = "#fffbd2";
  x.fillRect(0, 0, 16, 16);
  x.fillStyle = "#ffffff";
  x.fillRect(1, 1, 14, 14);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
})();
const sunM = new THREE.Mesh(
  new THREE.PlaneGeometry(44, 44),
  new THREE.MeshBasicMaterial({ map: sunTex, fog: false }),
);
sunM.frustumCulled = false;
scene.add(sunM);
const stars = (() => {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 512;
  const x = cv.getContext("2d");
  for (let i = 0; i < 520; i++) {
    const th = Math.acos(Math.random() * 2 - 1),
      px = Math.floor(Math.random() * 1024),
      py = Math.floor((th / Math.PI) * 512),
      sz = Math.random() < 0.2 ? 3 : 2,
      sw = Math.min(40, Math.round(sz / Math.max(0.3, Math.sin(th))));
    x.fillStyle = "rgba(255,255,255," + (0.55 + Math.random() * 0.45).toFixed(2) + ")";
    x.fillRect(px, py, sw, sz);
  }
  const s = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 16),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(cv),
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.BackSide,
    }),
  );
  s.frustumCulled = false;
  scene.add(s);
  return s;
})();
const CELL = 12,
  CR = 60,
  CY = 88,
  CT = 4; // clouds out to 45 chunks
const cloudMat = new THREE.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.9,
  fog: false,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const cloudM = new THREE.Mesh(new THREE.BufferGeometry(), cloudMat);
cloudM.frustumCulled = false;
scene.add(cloudM);
let cloudOff = 0,
  ccx = 1e9,
  ccz = 1e9;
function updateClouds(dt) {
  cloudOff += dt * 2;
  const cp = camera.position,
    cx = Math.floor((cp.x - cloudOff) / CELL),
    cz = Math.floor(cp.z / CELL);
  if (cx != ccx || cz != ccz) {
    ccx = cx;
    ccz = cz;
    const N = 2 * CR + 3,
      i0 = cx - CR - 1,
      j0 = cz - CR - 1,
      grid = new Uint8Array(N * N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++)
        grid[i + N * j] = fbm(nCl, (i0 + i) * 0.16, (j0 + j) * 0.16, 2) > 0.08 ? 1 : 0; // Perlin cloud cells
    const pos = [],
      col = [],
      ind = [];
    const quad = (a, b, c, d, s) => {
      const n = pos.length / 3;
      pos.push(...a, ...b, ...c, ...d);
      for (let k = 0; k < 4; k++) col.push(s, s, s);
      ind.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    for (let j = 1; j < N - 1; j++)
      for (let i = 1; i < N - 1; i++) {
        if (!grid[i + N * j]) continue;
        const x = (i0 + i) * CELL,
          z = (j0 + j) * CELL,
          x1 = x + CELL,
          z1 = z + CELL;
        quad([x, 0, z], [x1, 0, z], [x1, 0, z1], [x, 0, z1], 1); // flat 2D cloud
      }
    const g = cloudM.geometry;
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ind);
  }
  cloudM.position.set(cloudOff, CY, 0);
}
function updateSky() {
  const a = (tod - 0.25) * Math.PI * 2,
    sy = Math.sin(a);
  _d.set(Math.cos(a), sy, 0.3).normalize();
  const day = SM(sy, -0.12, 0.18);
  dayF = day;
  _c.copy(SKY_NIGHT)
    .lerp(SKY_DAY, day)
    .lerp(DUSK, Math.max(0, 1 - Math.abs(sy) / 0.3) * 0.35);
  const cp = camera.position;
  const uw = get(Math.floor(cp.x), Math.floor(cp.y), Math.floor(cp.z)) == 7;
  if (uw) {
    _c.copy(WFOG).multiplyScalar(0.25 + 0.75 * day);
    scene.fog.near = 0.1;
    scene.fog.far = 9;
  } else if (fogOn) {
    scene.fog.near = Math.max(20, rdSet * 16 * 0.28);
    scene.fog.far = rdSet * 16 + 6;
  } else {
    scene.fog.near = 1e8;
    scene.fog.far = 1e8 + 1;
  }
  renderer.setClearColor(_c);
  scene.fog.color.copy(_c);
  if (mat) {
    mat.color.copy(NIGHT_TINT).lerp(_w, day);
    pmat.color.copy(mat.color);
    wmat.color.copy(mat.color);
    cloudMat.color.set(0x2b3045).lerp(_w, day);
  }
  sunM.position.copy(cp).addScaledVector(_d, 260);
  sunM.lookAt(cp);
  sunM.visible = sy > -0.08;
  if (moonM) {
    moonM.position.copy(cp).addScaledVector(_d, -260);
    moonM.lookAt(cp);
    moonM.visible = sy < 0.08;
  }
  stars.position.copy(cp);
  stars.rotation.z = a;
  stars.material.opacity = 1 - day;
  stars.visible = day < 0.98;
}
