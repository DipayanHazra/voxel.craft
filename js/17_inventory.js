/* Hotbar, inventory (stacks, split, move), crafting 2x2 / table 3x3, furnace screen, creative item palette. */

const ICON = {},
  TILEURL = [],
  NS = 54,
  slots = new Array(NS).fill(0),
  cnts = new Array(NS).fill(0),
  hcs = [],
  ihs = [];
let selSlot = 0,
  invOpen = false,
  carry = -1,
  tableMode = false;
// 0-8 hotbar, 9-35 inventory, 36-39 2x2 crafting (40 = result), 41-49 crafting table 3x3 (50 = result), 51 furnace input, 52 fuel, 53 output
const bar = $("bar"),
  inv = $("inv"),
  box = $("invbox"),
  cpan = $("craft"),
  cpan3 = $("craft3"),
  cfur = $("furnace"),
  pal = $("palette");
bar.style.backgroundImage = `url(${touch ? TEX.hotbar : TEX.hotbar9})`;
box.style.backgroundImage = `url(${TEX.inv})`;
const ITEM_TILE = {
  14: 15,
  15: 16,
  16: 17,
  17: 18,
  18: 19,
  19: 20,
  21: 26,
  22: 27,
  24: 28,
  25: 29,
  26: 30,
  27: 31,
  28: 32,
  29: 33,
  30: 34,
  31: 35,
  32: 36,
  33: 37,
  34: 38,
  35: 39,
  36: 40,
};
const isSp = (id) => ITEM_TILE[id] !== undefined;
const HAND = new Set([18, 22, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35]); // held like a tool (flipped, handle in your hand)
const MS = (id) => (id == 7 || id == 21 || id == 22 || (id >= 24 && id <= 35) ? 1 : 64); // max stack size
const PAL = [
  1, 2, 3, 9, 4, 5, 6, 10, 11, 12, 13, 20, 23, 37, 14, 15, 16, 17, 36, 18, 19, 7, 21, 22, 24, 25, 26, 27, 28,
  29, 30, 31, 32, 33, 34, 35,
];
const FT = { 1: [0, 1, 2], 4: [4, 5, 4], 20: [21, 22, 11] },
  BTILE = { 2: 2, 3: 3, 5: 6, 6: 8, 9: 10, 10: 11, 11: 12, 12: 13, 13: 14, 37: 41 };
const GRID2 = [36, 37, 38, 39],
  GRID3 = [41, 42, 43, 44, 45, 46, 47, 48, 49];
function pixArt(rows, pal) {
  const cv = document.createElement("canvas");
  cv.width = rows[0].length;
  cv.height = rows.length;
  const x = cv.getContext("2d");
  rows.forEach((r, y) =>
    [...r].forEach((ch, i) => {
      if (pal[ch]) {
        x.fillStyle = pal[ch];
        x.fillRect(i, y, 1, 1);
      }
    }),
  );
  return cv.toDataURL();
}
const FLAMEROWS = [
  "....o....",
  "...oXo...",
  "...oXo...",
  "..oXXXo..",
  "..oXXXo..",
  ".oXXXXXo.",
  ".oXXXXXo.",
  ".oXXXXXo.",
  "..oXXXo..",
  "...ooo...",
];
const arrowRows = () => {
  const r = [];
  for (let y = 0; y < 15; y++) {
    let s = "";
    for (let x = 0; x < 22; x++) {
      const sh = y >= 5 && y <= 9 && x <= 13,
        hd = x >= 14 && Math.abs(y - 7) <= 21 - x;
      s += sh || hd ? "X" : ".";
    }
    r.push(s);
  }
  return r;
};
const FLAMEURL = pixArt(FLAMEROWS, { X: "#8b8b8b", o: "#555555" }),
  FLAMEON = pixArt(FLAMEROWS, { X: "#ffb02e", o: "#d4501c" });
const ARROWURL = pixArt(arrowRows(), { X: "#8b8b8b" }),
  ARROWON = pixArt(arrowRows(), { X: "#fafafa" });
function resetInv() {
  slots.fill(0);
  cnts.fill(0);
  slots[8] = 7;
  cnts[8] = 1;
  selSlot = 0;
  carry = -1;
} // only the water bucket
function canAdd(id) {
  for (let i = 0; i < 36; i++) if (!slots[i] || (slots[i] == id && cnts[i] < MS(id))) return true;
  return false;
}
function addItem(id, n) {
  // returns what did not fit
  for (let pass = 0; pass < 2 && n > 0; pass++)
    for (let i = 0; i < 36 && n > 0; i++) {
      if (pass == 0 && slots[i] == id && cnts[i] < MS(id)) {
        const k = Math.min(n, MS(id) - cnts[i]);
        cnts[i] += k;
        n -= k;
      } else if (pass == 1 && !slots[i]) {
        const k = Math.min(n, MS(id));
        slots[i] = id;
        cnts[i] = k;
        n -= k;
      }
    }
  updateUI();
  return n;
}
const patKey = (c) =>
  c
    .slice()
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map((v) => v.join(","))
    .join("|");
const PAT = new Map();
(() => {
  const add = (cells, out) => PAT.set(patKey(cells), out);
  [
    [10, 0],
    [9, 1],
    [36, 2],
    [17, 3],
  ].forEach(([m, i]) => {
    // planks / cobblestone / iron ingot / diamond -> wood / stone / iron / diamond tools
    add(
      [
        [0, 0, m],
        [1, 0, m],
        [2, 0, 18],
      ],
      [32 + i, 1],
    ); // sword
    add(
      [
        [0, 0, m],
        [0, 1, m],
        [0, 2, m],
        [1, 1, 18],
        [2, 1, 18],
      ],
      [24 + i, 1],
    ); // pickaxe
    add(
      [
        [0, 0, m],
        [0, 1, m],
        [1, 0, m],
        [1, 1, 18],
        [2, 1, 18],
      ],
      [28 + i, 1],
    ); // axe
    add(
      [
        [0, 0, m],
        [0, 1, m],
        [1, 1, m],
        [1, 0, 18],
        [2, 0, 18],
      ],
      [28 + i, 1],
    ); // axe, mirrored
  });
  add(
    [
      [0, 0, 9],
      [0, 1, 9],
      [0, 2, 9],
      [1, 0, 9],
      [1, 2, 9],
      [2, 0, 9],
      [2, 1, 9],
      [2, 2, 9],
    ],
    [23, 1],
  ); // furnace: ring of 8 cobblestone
})();
function recipe(ids, N) {
  // crafting recipes (shapes can sit anywhere in the grid)
  const cells = [];
  for (let i = 0; i < N * N; i++) if (ids[i]) cells.push([Math.floor(i / N), i % N, ids[i]]);
  if (!cells.length) return null;
  const r0 = Math.min(...cells.map((c) => c[0])),
    r1 = Math.max(...cells.map((c) => c[0])),
    c0 = Math.min(...cells.map((c) => c[1])),
    c1 = Math.max(...cells.map((c) => c[1]));
  const h = r1 - r0 + 1,
    w = c1 - c0 + 1,
    n = cells.length,
    all = (id) => cells.every((c) => c[2] == id);
  if (n == 1 && cells[0][2] == 4) return [10, 4]; // 1 log -> 4 planks
  if (n == 4 && h == 2 && w == 2 && all(10)) return [20, 1]; // 4 planks (2x2) -> crafting table
  if (n == 2 && w == 1 && h == 2 && all(10)) return [18, 4]; // 2 planks top+bottom -> 4 sticks
  if (n == 2 && all(36)) return [22, 1]; // 2 iron ingots, any orientation -> shears
  if (n == 3 && w == 3 && h == 2 && all(36)) {
    const s = new Set(cells.map((c) => (c[0] - r0) * 3 + (c[1] - c0)));
    if (s.has(0) && s.has(2) && s.has(4)) return [21, 1];
  } // 3 iron ingots in a V -> bucket
  const hit = PAT.get(patKey(cells.map((c) => [c[0] - r0, c[1] - c0, c[2]])));
  return hit ? hit.slice() : null;
}
function takeResult(res) {
  const cells = res == 40 ? GRID2 : GRID3,
    r = recipe(
      cells.map((i) => slots[i]),
      res == 40 ? 2 : 3,
    );
  if (!r) return;
  const s0 = slots.slice(),
    c0 = cnts.slice();
  if (addItem(r[0], r[1]) > 0) {
    for (let i = 0; i < NS; i++) {
      slots[i] = s0[i];
      cnts[i] = c0[i];
    }
    return;
  }
  for (const i of cells)
    if (slots[i]) {
      if (--cnts[i] <= 0) {
        slots[i] = 0;
        cnts[i] = 0;
      }
    }
}
const SMELT = { 16: [36, 1], 6: [37, 1], 9: [3, 1] }; // raw iron -> iron ingot, sand -> glass, cobblestone -> stone
const FUEL = { 15: 80, 4: 15, 10: 15, 18: 5 }; // seconds of burning: coal, log, planks, stick
const furnaces = new Map();
let curFurnace = "",
  furFlame = null,
  furArrow = null;
const fKey = (x, y, z) => x + "," + y + "," + z;
function getFurnace(x, y, z) {
  const k = fKey(x, y, z);
  let f = furnaces.get(k);
  if (!f) {
    f = {
      x,
      y,
      z,
      inn: [0, 0],
      fuel: [0, 0],
      out: [0, 0],
      burn: 0,
      burnMax: 0,
      prog: 0,
      lit: false,
      sig: "",
    };
    furnaces.set(k, f);
  }
  return f;
}
function openFurnace(x, y, z) {
  toggleInv("furnace");
  if (!invOpen) return;
  curFurnace = fKey(x, y, z);
  const f = getFurnace(x, y, z);
  [slots[51], cnts[51]] = f.inn;
  [slots[52], cnts[52]] = f.fuel;
  [slots[53], cnts[53]] = f.out;
  updateUI();
}
function closeFurnace() {
  // the items stay in the furnace and it keeps smelting
  const f = furnaces.get(curFurnace);
  if (f) {
    f.inn = [slots[51], cnts[51]];
    f.fuel = [slots[52], cnts[52]];
    f.out = [slots[53], cnts[53]];
  }
  for (const i of [51, 52, 53]) {
    slots[i] = 0;
    cnts[i] = 0;
  }
  curFurnace = "";
}
function dropFurnace(x, y, z) {
  // mining a furnace drops what is inside
  const k = fKey(x, y, z),
    f = furnaces.get(k);
  if (!f) return;
  if (!creative)
    for (const [id, n] of [f.inn, f.fuel, f.out]) for (let i = 0; i < n; i++) if (id) spawnDrop(id, x, y, z);
  furnaces.delete(k);
}
function updateFurnaces(dt) {
  for (const [key, f] of furnaces) {
    const open = invOpen && key === curFurnace;
    if (open) {
      f.inn = [slots[51], cnts[51]];
      f.fuel = [slots[52], cnts[52]];
      f.out = [slots[53], cnts[53]];
    }
    const rec = SMELT[f.inn[0]],
      can = rec && f.inn[1] > 0 && (!f.out[0] || (f.out[0] == rec[0] && f.out[1] < MS(rec[0])));
    if (f.burn > 0) {
      f.burn -= dt;
      if (f.burn < 0) f.burn = 0;
    }
    if (f.burn <= 0 && can && f.fuel[0] && FUEL[f.fuel[0]]) {
      f.burnMax = f.burn = FUEL[f.fuel[0]];
      if (--f.fuel[1] <= 0) f.fuel = [0, 0];
    }
    if (f.burn > 0 && can) {
      f.prog += dt;
      if (f.prog >= 10) {
        f.prog = 0;
        if (--f.inn[1] <= 0) f.inn = [0, 0];
        if (f.out[0]) f.out[1]++;
        else f.out = [rec[0], 1];
      } // 10 s per item
    } else if (f.prog > 0) f.prog = Math.max(0, f.prog - 2 * dt);
    const lit = f.burn > 0;
    if (lit !== f.lit) {
      f.lit = lit;
      if (get(f.x, f.y, f.z) == 23) setB(f.x, f.y, f.z, 23, (lvl(f.x, f.y, f.z) & 7) + (lit ? 8 : 0));
    } // lit front texture
    if (open) {
      const sig = f.inn + "|" + f.fuel + "|" + f.out;
      if (sig !== f.sig) {
        f.sig = sig;
        [slots[51], cnts[51]] = f.inn;
        [slots[52], cnts[52]] = f.fuel;
        [slots[53], cnts[53]] = f.out;
        updateUI();
      }
      if (furFlame)
        furFlame.style.clipPath = `inset(${f.burnMax ? (1 - f.burn / f.burnMax) * 100 : 100}% 0 0 0)`;
      if (furArrow) furArrow.style.clipPath = `inset(0 ${(1 - f.prog / 10) * 100}% 0 0)`;
    }
  }
}
function clickSlot(i) {
  if (i == 40 || i == 50) {
    takeResult(i);
    updateUI();
    return;
  }
  if (i == 53 && carry >= 0) return; // the furnace output slot only gives items
  if (carry < 0) {
    if (slots[i]) carry = i;
    updateUI();
    return;
  }
  if (i != carry) {
    if (slots[i] && slots[i] == slots[carry] && MS(slots[i]) > 1) {
      const k = Math.min(cnts[carry], MS(slots[i]) - cnts[i]);
      cnts[i] += k;
      cnts[carry] -= k;
      if (cnts[carry] <= 0) {
        slots[carry] = 0;
        cnts[carry] = 0;
      }
    } else {
      [slots[i], slots[carry]] = [slots[carry], slots[i]];
      [cnts[i], cnts[carry]] = [cnts[carry], cnts[i]];
    }
  }
  carry = -1;
  updateUI();
}
function returnCraft() {
  for (const i of [...GRID2, ...GRID3]) {
    if (!slots[i]) continue;
    const id = slots[i];
    let n = cnts[i];
    slots[i] = 0;
    cnts[i] = 0;
    n = addItem(id, n);
    for (; n > 0; n--) spawnDrop(id, Math.floor(P.x), Math.floor(P.y) + 1, Math.floor(P.z));
  }
}
let altAt = 0;
function altSlot(i) {
  // right-click / long-press: place ONE carried item, or split a stack in half
  altAt = performance.now();
  if (i == 40 || i == 50 || i == 53) return;
  if (carry >= 0 && carry != i) {
    const id = slots[carry];
    if (!slots[i] || (slots[i] == id && cnts[i] < MS(id))) {
      if (!slots[i]) {
        slots[i] = id;
        cnts[i] = 0;
      }
      cnts[i]++;
      cnts[carry]--;
      if (cnts[carry] <= 0) {
        slots[carry] = 0;
        cnts[carry] = 0;
        carry = -1;
      }
    }
    updateUI();
    return;
  }
  if (carry < 0 && slots[i] && cnts[i] > 1) {
    const e = [...Array(40).keys()].find((k) => !slots[k]);
    if (e !== undefined) {
      const h = cnts[i] >> 1;
      cnts[i] -= h;
      slots[e] = slots[i];
      cnts[e] = h;
    }
    updateUI();
  }
}
function givePal(id) {
  slots[selSlot] = id;
  cnts[selSlot] = MS(id) == 1 ? 1 : 64;
  updateUI();
} // creative: infinite items
function pick(n) {
  selSlot = n - 1;
  updateUI();
}
function showHeld() {
  // no arm while holding something; tools are flipped so the handle sits in your hand
  const id = slots[selSlot],
    cube = holdEl.querySelector(".cube"),
    spr = $("spr");
  $("hand").style.visibility = id ? "hidden" : "visible";
  if (!id) {
    holdEl.style.display = "none";
    return;
  }
  holdEl.style.display = "block";
  if (isSp(id) || id == 7) {
    cube.style.display = "none";
    spr.style.display = "block";
    spr.src = id == 7 ? ICON[7] : TILEURL[ITEM_TILE[id]];
    spr.className = HAND.has(id) ? "tool" : "itm";
  } else {
    spr.style.display = "none";
    cube.style.display = "block";
    const f = FT[id] || [BTILE[id], BTILE[id], BTILE[id]],
      tl = id == 23 ? [25, 24, 24, 24, 23, 23] : [f[1], f[1], f[1], f[1], f[0], f[2]];
    for (let k = 0; k < 6; k++) cube.children[k].style.backgroundImage = `url(${TILEURL[tl[k]]})`;
  }
}
function updateUI() {
  const r2 = recipe(
      GRID2.map((i) => slots[i]),
      2,
    ),
    r3 = recipe(
      GRID3.map((i) => slots[i]),
      3,
    );
  slots[40] = r2 ? r2[0] : 0;
  cnts[40] = r2 ? r2[1] : 0;
  slots[50] = r3 ? r3[0] : 0;
  cnts[50] = r3 ? r3[1] : 0;
  for (let i = 0; i < NS; i++) {
    const h = slots[i] ? `<img src="${ICON[slots[i]]}">${cnts[i] > 1 ? `<b>${cnts[i]}</b>` : ""}` : "";
    if (i < 9) {
      hcs[i].innerHTML = h;
      hcs[i].classList.toggle("on", i == selSlot);
    }
    ihs[i].innerHTML = h;
    ihs[i].classList.toggle("on", i < 9 && i == selSlot);
    ihs[i].classList.toggle("pk", i == carry);
  }
  showHeld();
}
function toggleInv(table) {
  // table=true opens the crafting table (3x3)
  if (inMenu || !ready) return;
  if ($("ov").style.display != "none" && !invOpen) return;
  invOpen = !invOpen;
  tableMode = invOpen && table === true;
  inv.classList.toggle("table", tableMode);
  inv.classList.toggle("furnace", invOpen && table === "furnace");
  inv.style.display = invOpen ? "flex" : "none";
  carry = -1;
  if (!invOpen) {
    closeFurnace();
    returnCraft();
  }
  updateUI();
  if (invOpen) {
    running = false;
    held.mine = held.place = false;
    inp.jump = false;
    if (!touch && document.pointerLockElement) document.exitPointerLock();
  } else if (touch) running = true;
  else renderer.domElement.requestPointerLock();
}
function buildUI() {
  bar.innerHTML = "";
  hcs.length = 0;
  for (let i = 0; i < 10; i++) {
    if (i == 0 && !touch) continue; // the 3-dots button only exists on touch
    const d = document.createElement("div");
    d.className = "hc";
    if (i == 0) d.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
    else hcs.push(d);
    d.onpointerdown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (i == 0) toggleInv();
      else pick(i);
    };
    bar.appendChild(d);
  }
  const IW = 300,
    IH = 160,
    mk = (x, y) => {
      const d = document.createElement("div");
      d.className = "is";
      d.style.cssText = `left:${(x / IW) * 100}%;top:${(y / IH) * 100}%;width:${(29 / IW) * 100}%;height:${(29 / IH) * 100}%`;
      box.appendChild(d);
      return d;
    };
  box.innerHTML = "";
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 9; c++) ihs[9 + r * 9 + c] = mk(13.5 + 30.75 * c, 23 + 30.5 * r);
  for (let c = 0; c < 9; c++) ihs[c] = mk(13.5 + 30.75 * c, 122);
  const panel = (el, title, cells, res, cls) => {
    el.innerHTML = "<span>" + title + "</span>";
    const g = document.createElement("div");
    g.className = cls;
    for (const i of cells) {
      const d = document.createElement("div");
      d.className = "cs";
      ihs[i] = d;
      g.appendChild(d);
    }
    el.appendChild(g);
    const ar = document.createElement("span");
    ar.textContent = "➜";
    el.appendChild(ar);
    const rs = document.createElement("div");
    rs.className = "cs";
    ihs[res] = rs;
    el.appendChild(rs);
  };
  panel(cpan, "Crafting", GRID2, 40, "cg");
  panel(cpan3, "Crafting Table", GRID3, 50, "cg3");
  cfur.innerHTML = "<span>Furnace</span>";
  const fc = document.createElement("div"),
    mkc = (i) => {
      const d = document.createElement("div");
      d.className = "cs";
      ihs[i] = d;
      return d;
    };
  fc.className = "fcol";
  const fl = document.createElement("span");
  fl.className = "flame";
  fl.style.backgroundImage = `url(${FLAMEURL})`;
  fc.append(mkc(51), fl, mkc(52));
  cfur.appendChild(fc);
  const fa = document.createElement("span");
  fa.className = "farrow";
  fa.style.backgroundImage = `url(${ARROWURL})`;
  cfur.appendChild(fa);
  cfur.appendChild(mkc(53));
  fl.innerHTML = "<i></i>";
  furFlame = fl.firstChild;
  furFlame.style.backgroundImage = `url(${FLAMEON})`;
  furFlame.style.clipPath = "inset(100% 0 0 0)";
  fa.innerHTML = "<i></i>";
  furArrow = fa.firstChild;
  furArrow.style.backgroundImage = `url(${ARROWON})`;
  furArrow.style.clipPath = "inset(0 100% 0 0)";
  pal.innerHTML = "";
  for (const id of PAL) {
    const d = document.createElement("div");
    d.className = "ps";
    d.innerHTML = `<img src="${ICON[id]}">`;
    d.onpointerdown = (e) => {
      e.preventDefault();
      givePal(id);
    };
    pal.appendChild(d);
  }
  for (let i = 0; i < NS; i++) {
    const d = ihs[i];
    let tm = 0,
      long = false;
    d.onpointerdown = (e) => {
      e.preventDefault();
      if (e.button == 2) return;
      long = false;
      clearTimeout(tm);
      tm = setTimeout(() => {
        long = true;
        altSlot(i);
      }, 450);
    };
    d.onpointerup = (e) => {
      clearTimeout(tm);
      if (e.button == 2 || long) return;
      clickSlot(i);
    };
    d.onpointerleave = d.onpointercancel = () => clearTimeout(tm);
    d.oncontextmenu = (e) => {
      e.preventDefault();
      clearTimeout(tm);
      long = true;
      if (performance.now() - altAt > 800) altSlot(i);
    };
  }
  inv.onpointerdown = (e) => {
    if (e.target === inv) {
      e.preventDefault();
      toggleInv();
    }
  };
  updateUI();
}
