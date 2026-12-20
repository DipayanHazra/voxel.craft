/* Main menu, seeds, creative option, loading screen, return to main menu. */

document.body.classList.add("menu");
function parseSeed(s) {
  s = s.trim();
  if (!s) return ((Math.random() * 2e9) | 0) - 1e9;
  if (/^-?\d{1,9}$/.test(s)) return +s;
  let h = 0;
  for (const ch of s) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return h;
}
function loadProgress() {
  const sx = spawnX >> 4,
    sz = spawnZ >> 4,
    LR = Math.min(RD, 4);
  let n = 0,
    m = 0;
  for (let a = -LR; a <= LR; a++)
    for (let b = -LR; b <= LR; b++) {
      if (a * a + b * b > (LR + 0.5) ** 2) continue;
      m++;
      const c = chunks.get(K(sx + a, sz + b));
      if (c && c.meshed) n++;
    }
  return n / m;
}
function freeWorld() {
  for (const c of chunks.values()) dispose(c);
  chunks.clear();
  dirty.clear();
  for (const d of drops) {
    scene.remove(d.m);
    scene.remove(d.sh);
    d.m.material.dispose();
  }
  drops.length = 0;
  for (const f of falls) {
    scene.remove(f.m);
    f.m.material.dispose();
  }
  falls.length = 0;
  for (const p of parts) {
    scene.remove(p.s);
    if (p.s.material.map) p.s.material.map.dispose();
    p.s.material.dispose();
  }
  parts.length = 0;
  wq.clear();
  sq.clear();
  decayQ.length = 0;
  freeLOD();
  lodSig = "";
  furnaces.clear();
  curFurnace = "";
  for (const i of [51, 52, 53]) {
    slots[i] = 0;
    cnts[i] = 0;
  }
  pcx = pcz = 1e9;
  ccx = 1e9;
  crack.visible = false;
}
function startWorld(str) {
  const seed = parseSeed(str);
  setCreative($("creative").checked);
  freeWorld();
  setSeed(seed);
  poolX = poolZ = 1e6;
  findSpawn();
  P.x = spawnX + 0.5;
  P.z = spawnZ + 0.5;
  P.y = H;
  P.vx = P.vy = P.vz = 0;
  P.yaw = 0;
  P.pitch = 0;
  P.ground = false;
  resetInv();
  updateUI();
  tod = 0.3;
  cloudOff = Math.random() * 1000;
  $("seedinfo").textContent = "Seed: " + (str.trim() || seed);
  inMenu = false;
  ready = false;
  running = false;
  invOpen = false;
  $("inv").style.display = "none";
  $("menu").style.display = "none";
  $("ov").style.display = "none";
  $("load").style.display = "flex";
  $("lbar").style.width = "0%";
  $("lpct").textContent = "0%";
  document.body.classList.add("menu");
}
function goMenu() {
  inMenu = true;
  running = false;
  invOpen = false;
  carry = -1;
  $("inv").style.display = "none";
  if (document.pointerLockElement) document.exitPointerLock();
  $("ov").style.display = "none";
  $("load").style.display = "none";
  $("menu").style.display = "flex";
  document.body.classList.add("menu");
  $("hand").style.display = "none";
  freeWorld();
  ready = false;
}
$("create").onclick = () => startWorld($("seed").value);
$("seed").onkeydown = (e) => {
  if (e.key == "Enter") $("create").click();
};
$("toMenu").onclick = goMenu;
