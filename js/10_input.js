/* Input: keyboard, mouse and touch controls, sprint, flying (creative), F3, pause. */

const keys = {},
  inp = { x: 0, z: 0, jump: false, down: false },
  held = { mine: false, place: false };
let running = false,
  cd = 0,
  sprintOn = false,
  inMenu = true;
addEventListener("keydown", (e) => {
  if (inMenu || e.target.tagName == "INPUT") return;
  if (e.code == "F3") {
    e.preventDefault();
    toggleDbg();
    return;
  }
  keys[e.code] = true;
  if (e.code == "Space" && !e.repeat && creative) {
    const n = performance.now();
    if (n - lastSp < 300) toggleFly();
    lastSp = n;
  }
  if ((e.code == "ShiftLeft" || e.code == "ShiftRight") && !e.repeat) sprintOn = true;
  if (/^Digit[1-9]$/.test(e.code)) pick(+e.code[5]);
  if (e.code == "KeyE") toggleInv();
  if (e.code == "Space") e.preventDefault();
});
addEventListener("keyup", (e) => {
  keys[e.code] = false;
  if (e.code == "ShiftLeft" || e.code == "ShiftRight") sprintOn = false;
});
addEventListener("wheel", (e) => {
  if (running) pick(((selSlot + 1) % 9) + 1);
});
addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("mousedown", (e) => {
  if (!running || touch) return;
  if (e.button == 0) {
    held.mine = true;
    cd = 0;
  }
  if (e.button == 2) {
    held.place = true;
    cd = 0;
  }
});
addEventListener("mouseup", (e) => {
  if (e.button == 0) held.mine = false;
  if (e.button == 2) held.place = false;
});
addEventListener("mousemove", (e) => {
  if (!running || touch) return;
  P.yaw -= e.movementX * 0.0022 * sens;
  P.pitch = Math.max(-1.55, Math.min(1.55, P.pitch - e.movementY * 0.0022 * sens));
});
function pauseGame() {
  syncTime();
  crack.visible = false;
  running = false;
  held.mine = held.place = false;
  inp.jump = false;
  $("msg").textContent = "Paused";
  $("play").textContent = "Resume";
  $("ov").style.display = "flex";
}
document.addEventListener("pointerlockchange", () => {
  if (!touch) {
    if (inMenu) return;
    if (document.pointerLockElement === renderer.domElement) {
      running = true;
      $("ov").style.display = "none";
    } else if (invOpen) running = false;
    else pauseGame();
  }
});
$("play").onclick = () => {
  if (touch) {
    running = true;
    $("ov").style.display = "none";
  } else renderer.domElement.requestPointerLock();
};
$("bPause").addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    pauseGame();
  },
  { passive: false },
);
let joyId = null,
  lookId = null,
  jc = { x: 0, y: 0 },
  lk = { x: 0, y: 0 };
let wasOver = false;
function moveJoy(t) {
  let dx = t.clientX - jc.x,
    dy = t.clientY - jc.y;
  const m = Math.hypot(dx, dy),
    r = 38;
  const fwd = dy / m < -0.5;
  if (!wasOver && m > r * 0.92 && fwd) {
    wasOver = true;
    sprintOn = true;
  } else if (wasOver && (m < r * 0.7 || !fwd)) {
    wasOver = false;
    sprintOn = false;
  }
  if (m > r) {
    dx *= r / m;
    dy *= r / m;
  }
  $("knob").style.transform = `translate(${dx}px,${dy}px)`;
  inp.x = dx / r;
  inp.z = -dy / r;
}
$("joy").addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    joyId = t.identifier;
    const b = $("joy").getBoundingClientRect();
    jc = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    moveJoy(t);
  },
  { passive: false },
);
addEventListener(
  "touchstart",
  (e) => {
    if (e.target !== renderer.domElement) return;
    e.preventDefault();
    if (lookId === null) {
      const t = e.changedTouches[0];
      lookId = t.identifier;
      lk = { x: t.clientX, y: t.clientY };
    }
  },
  { passive: false },
);
addEventListener(
  "touchmove",
  (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) moveJoy(t);
      else if (t.identifier === lookId) {
        P.yaw -= (t.clientX - lk.x) * 0.006 * sens;
        P.pitch = Math.max(-1.55, Math.min(1.55, P.pitch - (t.clientY - lk.y) * 0.006 * sens));
        lk = { x: t.clientX, y: t.clientY };
      }
    }
  },
  { passive: false },
);
function endT(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joyId) {
      joyId = null;
      inp.x = inp.z = 0;
      sprintOn = false;
      wasOver = false;
      $("knob").style.transform = "";
    }
    if (t.identifier === lookId) lookId = null;
  }
}
addEventListener("touchend", endT);
addEventListener("touchcancel", endT);
function hold(id, fn) {
  const el = $(id);
  el.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      fn(true);
    },
    { passive: false },
  );
  el.addEventListener(
    "touchend",
    (e) => {
      e.preventDefault();
      fn(false);
    },
    { passive: false },
  );
  el.addEventListener("touchcancel", () => fn(false));
}
hold("bJump", (v) => {
  inp.jump = v;
  if (v && creative) {
    const n = performance.now();
    if (n - lastSp < 300) toggleFly();
    lastSp = n;
  }
});
hold("bDown", (v) => (inp.down = v));
hold("bMine", (v) => {
  held.mine = v;
  if (v) cd = 0;
});
hold("bPlace", (v) => {
  held.place = v;
  if (v) cd = 0;
});
