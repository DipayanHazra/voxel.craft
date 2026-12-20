/* Game loop: per-frame update (movement, swimming, flying, camera bob, timers) and rendering. */

let last = performance.now(),
  bobT = 0,
  bobAmp = 0,
  dip = 0,
  fT = 0,
  sT = 0,
  ajT = 0,
  wasW = false;
function update(dt) {
  tod = (tod + dt / 1200) % 1; // 20 minute day
  const kx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + inp.x,
    kz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + inp.z;
  const fx = Math.floor(P.x),
    fz = Math.floor(P.z);
  const feetW = get(fx, Math.floor(P.y + 0.2), fz) == 7,
    chestW = get(fx, Math.floor(P.y + 1.1), fz) == 7;
  if (feetW !== wasW) {
    const yy = feetW ? Math.floor(P.y + 0.2) : Math.floor(P.y - 0.1);
    splash(P.x, yy + 0.9, P.z, feetW ? 8 + Math.min(12, (Math.abs(P.vy) * 1.2) | 0) : 5);
    wasW = feetW;
  } else if (
    feetW &&
    get(fx, Math.floor(P.y + 1.1), fz) != 7 &&
    Math.hypot(P.vx, P.vz) > 1.2 &&
    Math.random() < dt * 8
  )
    splash(P.x, Math.floor(P.y + 0.2) + 0.9, P.z, 2);
  const m = Math.hypot(kx, kz),
    s = m > 1 ? 1 / m : 1;
  const sprint = sprintOn && kz > 0.1,
    swim = feetW && chestW && sprint;
  const fly = creative && flying,
    sp = fly ? 12 : feetW ? (swim ? 4.6 : 2.1) : sprint ? 5.612 : 4.317; // wading is slow, sprinting in deep water = swimming
  const sn = Math.sin(P.yaw),
    cs = Math.cos(P.yaw);
  P.vx = (kx * cs - kz * sn) * sp * s;
  P.vz = (-kx * sn - kz * cs) * sp * s;
  const jmp = keys.Space || inp.jump;
  if (fly) {
    P.vy = ((jmp ? 1 : 0) - (keys.ShiftLeft || keys.ShiftRight || inp.down ? 1 : 0)) * 7;
    if (P.ground && P.vy < 0) {
      flying = false;
      document.body.classList.remove("flying");
    }
  } else if (feetW) {
    P.vy -= 5 * dt;
    P.vy *= Math.max(0, 1 - 3 * dt);
    if (jmp) P.vy = Math.max(P.vy, 3.8);
    if (swim) P.vy += (Math.sin(P.pitch) * 4.6 - P.vy) * Math.min(1, dt * 6);
  } else {
    P.vy -= 25 * dt;
    if (jmp && P.ground) {
      P.vy = 8.5;
      P.ground = false;
    }
  }
  let aj = false,
    n = P.x + P.vx * dt;
  if (!hits(n, P.y, P.z)) P.x = n;
  else {
    if (!feetW) sprintOn = false;
    if ((autoJ || feetW) && Math.abs(P.vx) > 0.5 && !hits(n, P.y + 1.001, P.z)) aj = true;
    else ajT = 0;
  }
  n = P.z + P.vz * dt;
  if (!hits(P.x, P.y, n)) P.z = n;
  else {
    if (!feetW) sprintOn = false;
    if ((autoJ || feetW) && Math.abs(P.vz) > 0.5 && !hits(P.x, P.y + 1.001, n)) aj = true;
    else ajT = 0;
  }
  if (aj && P.ground && !feetW) {
    P.vy = 8.5;
    P.ground = false;
    if (sprint) ajT = 0.4;
  } else if (aj && feetW) P.vy = Math.max(P.vy, 5.2);
  if (ajT > 0) {
    ajT -= dt;
    if (ajT <= 0 && kz > 0.1 && (keys.ShiftLeft || keys.ShiftRight || wasOver)) sprintOn = true;
  }
  const wasG = P.ground,
    pvy = P.vy;
  n = P.y + P.vy * dt;
  P.ground = false;
  if (!hits(P.x, n, P.z)) P.y = n;
  else {
    if (P.vy < 0) P.ground = true;
    P.vy = 0;
  }
  if (P.ground && !wasG && pvy < -6) dip = Math.min(0.22, -pvy * 0.012);
  if (P.y < -20) spawn();
  const spd = Math.hypot(P.vx, P.vz),
    moving = P.ground && kz > 0.1 && spd > 0.5 && !feetW;
  bobAmp += ((moving ? Math.min(spd / 4.317, 1.4) : 0) - bobAmp) * Math.min(1, dt * 10);
  if (moving) bobT += (spd * dt * Math.PI) / 2.2;
  dip *= Math.exp(-dt * 9);
  const bY = Math.sin(bobT * 2) * 0.045 * bobAmp,
    bL = Math.sin(bobT) * 0.035 * bobAmp;
  camera.position.set(P.x + Math.cos(P.yaw) * bL, P.y + EYE + bY - dip, P.z - Math.sin(P.yaw) * bL);
  camera.rotation.set(
    P.pitch + Math.sin(bobT * 2 + 1) * 0.004 * bobAmp,
    P.yaw,
    Math.sin(bobT) * 0.01 * bobAmp,
  );
  camera.fov += ((sprint ? 85 : 75) - camera.fov) * Math.min(1, dt * 8);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const hit = raycast(slots[selSlot] == 21);
  lastHit = hit;
  hl.visible = !!hit;
  if (hit) hl.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
  cd -= dt;
  if (held.place && !held.mine && cd <= 0) {
    cd = 0.22;
    act(hit);
  }
  mining(dt, hit);
  updateHand(dt);
  updateParticles(dt);
  updateDrops(dt);
  updateFalls(dt);
  updateDecay(dt);
  fT += dt;
  if (fT >= 0.25) {
    fT = 0;
    tickWater();
  } // water moves 4 blocks per second
  sT += dt;
  if (sT >= 0.1) {
    sT = 0;
    tickSand();
  }
}
let ready = false;
function coreReady() {
  const sx = spawnX >> 4,
    sz = spawnZ >> 4;
  for (let a = -2; a <= 2; a++)
    for (let b = -2; b <= 2; b++) {
      const c = chunks.get(K(sx + a, sz + b));
      if (!c || !c.meshed) return false;
    }
  return true;
}
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(),
    dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (inMenu) return;
  if (running) update(dt);
  if (running || invOpen) updateFurnaces(dt);
  stream(ready ? (running ? 5 : 14) : 30);
  if (!ready) {
    const pr = loadProgress(),
      pc = (pr * 100) | 0;
    $("lbar").style.width = pc + "%";
    $("lpct").textContent = pc + "%";
    if (pr >= 1) {
      ready = true;
      spawn();
      syncTime();
      $("hand").style.display = "block";
      $("load").style.display = "none";
      document.body.classList.remove("menu");
      $("ov").style.display = "flex";
      $("msg").textContent = "World ready";
      $("play").textContent = "Play";
      $("play").style.display = "inline-block";
    } else return;
  }
  updateSky();
  updateClouds(dt);
  updateLOD();
  renderer.render(scene, camera);
  updateDebug(dt);
}
