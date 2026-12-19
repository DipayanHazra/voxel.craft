/* Debug screen (F3): XYZ, chunk, facing, light, time, performance and engine statistics. */

const BNAME = {
  1: "Grass Block",
  2: "Dirt",
  3: "Stone",
  4: "Log",
  5: "Leaves",
  6: "Sand",
  7: "Water",
  8: "Plant",
  9: "Cobblestone",
  10: "Planks",
  11: "Coal Ore",
  12: "Iron Ore",
  13: "Diamond Ore",
  20: "Crafting Table",
  23: "Furnace",
  37: "Glass",
};
let dbgOn = false,
  dbgT = 0,
  fpsAvg = 60,
  lastHit = null,
  gpuName = "";
function toggleDbg(on) {
  dbgOn = on === undefined ? !dbgOn : on;
  $("dbg").style.display = dbgOn ? "flex" : "none";
  $("dbgc").checked = dbgOn;
  dbgT = 0;
}
function updateDebug(dt) {
  fpsAvg += (1 / Math.max(dt, 0.001) - fpsAvg) * 0.08;
  if (!dbgOn) return;
  dbgT -= dt;
  if (dbgT > 0) return;
  dbgT = 0.25;
  const f3 = (v) => v.toFixed(3),
    bx = Math.floor(P.x),
    by = Math.floor(P.y),
    bz = Math.floor(P.z),
    cx = bx >> 4,
    cz = bz >> 4;
  const head = ((((-P.yaw * 180) / Math.PI) % 360) + 360) % 360,
    dirs = ["north (-Z)", "east (+X)", "south (+Z)", "west (-X)"],
    dn = dirs[Math.round(head / 90) % 4];
  const day = SM(Math.sin((tod - 0.25) * Math.PI * 2), -0.12, 0.18);
  let meshed = 0;
  for (const c of chunks.values()) if (c.meshed) meshed++;
  const hb = hBase(P.x, P.z),
    surf = hb < SEA ? "ocean" : hb <= SEA + 3 ? "beach / coast" : hb > 46 ? "mountain" : "land";
  let at = "-";
  if (lastHit) {
    const b = get(lastHit.x, lastHit.y, lastHit.z);
    at =
      (BNAME[b] || "id " + b) +
      "  " +
      lastHit.x +
      " " +
      lastHit.y +
      " " +
      lastHit.z +
      (b == 7 ? "  (level " + lvl(lastHit.x, lastHit.y, lastHit.z) + ")" : "");
  }
  const st = [
    P.ground ? "on ground" : "in air",
    flying ? "flying" : "",
    get(bx, Math.floor(P.y + 0.2), bz) == 7 ? "in water" : "",
    sprintOn ? "sprinting" : "",
    creative ? "creative" : "survival",
  ]
    .filter(Boolean)
    .join(", ");
  const inf = renderer.info,
    mem = performance.memory;
  if (!gpuName) {
    gpuName = "?";
    try {
      const gl = renderer.getContext(),
        ex = gl.getExtension("WEBGL_debug_renderer_info");
      if (ex) gpuName = gl.getParameter(ex.UNMASKED_RENDERER_WEBGL);
    } catch (e) {}
  }
  const L = [
    "Voxel Craft  (seed " + S0 + ")",
    fpsAvg.toFixed(0) + " fps  (" + (1000 / fpsAvg).toFixed(1) + " ms)",
    "",
    "XYZ: " + f3(P.x) + " / " + f3(P.y) + " / " + f3(P.z),
    "Block: " + bx + " " + by + " " + bz,
    "Chunk: " + cx + " " + cz + "   in chunk: " + (bx & 15) + " " + by + " " + (bz & 15),
    "Facing: " + dn + "  heading " + head.toFixed(1) + "  pitch " + ((-P.pitch * 180) / Math.PI).toFixed(1),
    "Velocity: " +
      f3(P.vx) +
      " " +
      f3(P.vy) +
      " " +
      f3(P.vz) +
      "  (" +
      Math.hypot(P.vx, P.vz).toFixed(2) +
      " blocks/s)",
    "State: " + st,
    "Sky light: " + skyLight(P.x, P.y + 1.2, P.z).toFixed(2) + "   daylight " + day.toFixed(2),
    "Time: " + fmt(Math.floor(tod * 1440)) + "  (day " + tod.toFixed(3) + ")",
    "Terrain: " + surf + "  base height " + hb.toFixed(1) + "  sea level " + SEA,
    "Looking at: " + at,
    "Holding: " +
      (slots[selSlot]
        ? (BNAME[slots[selSlot]] || "item " + slots[selSlot]) + " x" + cnts[selSlot]
        : "nothing"),
  ];
  const Rr = [
    "Render distance: " + rdSet + " chunks  (detail " + RD + ")",
    "Fog: " + (fogOn ? "on" : "off") + "   distant terrain: " + lods.filter(Boolean).length + " levels",
    "Chunks: " + chunks.size + " loaded, " + meshed + " meshed, " + dirty.size + " queued",
    "Entities: " + drops.length + " items, " + falls.length + " falling, " + parts.length + " particles",
    "Simulation: water " + wq.size + ", sand " + sq.size + ", leaf decay " + decayQ.length,
    inf ? "Draw calls: " + inf.render.calls + "   triangles: " + inf.render.triangles : "",
    inf ? "Geometries: " + inf.memory.geometries + "   textures: " + inf.memory.textures : "",
    mem
      ? "JS heap: " +
        (mem.usedJSHeapSize / 1048576).toFixed(0) +
        " / " +
        (mem.jsHeapSizeLimit / 1048576).toFixed(0) +
        " MB"
      : "",
    "",
    "Display: " + innerWidth + "x" + innerHeight + " @ " + (devicePixelRatio || 1) + "x",
    "CPU threads: " + ((typeof navigator !== "undefined" && navigator.hardwareConcurrency) || "?"),
    "GPU: " + gpuName,
    "Input: " + (touch ? "touch" : "keyboard + mouse"),
  ];
  const row = (s) => "<div><span>" + (s === "" ? "&nbsp;" : s) + "</span></div>";
  $("dbg").innerHTML =
    "<div>" +
    L.map(row).join("") +
    '</div><div class="r">' +
    Rr.filter((s, i) => s !== "" || i == 7)
      .map(row)
      .join("") +
    "</div>";
}
