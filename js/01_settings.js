/* Settings and helpers: DOM shortcut, touch detection, saved options (sensitivity, auto jump, instant break, render distance, creative, fog), time-of-day controls. */

const $ = (id) => document.getElementById(id);
const touch = matchMedia("(pointer:coarse)").matches || "ontouchstart" in window;
document.body.classList.toggle("touch", touch);
$("help").innerHTML = touch
  ? "Left stick moves (push it to the edge to sprint), drag the right side to look.<br>⛏ mines, ▣ places, tap a slot to switch block. Sprint in deep water to swim."
  : "WASD move, Shift sprint, Space jump, mouse look.<br>Left click mines, right click places, 1-9 or wheel switches block, E opens the inventory. Sprint in deep water to swim.";
let sens = 1,
  autoJ = true,
  instant = false,
  rdSet = 10,
  creative = false,
  flying = false,
  lastSp = 0,
  fogOn = true;
try {
  const s = JSON.parse(localStorage.getItem("vc") || "{}");
  if (s.sens) sens = s.sens;
  if (s.aj === false) autoJ = false;
  if (s.ib) instant = true;
  if (s.rd) rdSet = Math.max(4, Math.min(2048, s.rd | 0));
  if (s.cr) creative = true;
  if (s.fog === false) fogOn = false;
} catch (e) {}
$("sens").value = sens;
$("sv").textContent = sens.toFixed(1) + "×";
$("aj").checked = autoJ;
$("ib").checked = instant;
const rdFromS = (s) => Math.round(4 * Math.pow(512, s / 100)),
  sFromRd = (r) => Math.round((100 * Math.log(r / 4)) / Math.log(512)); // slider is logarithmic: 4 .. 2048 chunks
$("rd").value = sFromRd(rdSet);
$("rv").textContent = rdSet;
$("fogc").checked = fogOn;
function save() {
  try {
    localStorage.setItem(
      "vc",
      JSON.stringify({ sens, aj: autoJ, ib: instant, rd: rdSet, cr: creative, fog: fogOn }),
    );
  } catch (e) {}
}
$("sens").oninput = (e) => {
  sens = +e.target.value;
  $("sv").textContent = sens.toFixed(1) + "×";
  save();
};
$("aj").onchange = (e) => {
  autoJ = e.target.checked;
  save();
};
$("ib").onchange = (e) => {
  instant = e.target.checked;
  save();
};
function setCreative(v) {
  creative = !!v;
  flying = false;
  document.body.classList.toggle("creative", creative);
  document.body.classList.remove("flying");
  $("crt").checked = creative;
  $("creative").checked = creative;
  save();
}
$("crt").onchange = (e) => setCreative(e.target.checked);
function toggleFly() {
  if (!creative) return;
  flying = !flying;
  document.body.classList.toggle("flying", flying);
  P.vy = 0;
}
setCreative(creative);
$("rd").oninput = (e) => {
  rdSet = rdFromS(+e.target.value);
  $("rv").textContent = rdSet;
  RD = Math.min(rdSet, 32);
  buildOffs();
  pcx = 1e9;
  applyFar();
  save();
};
$("fogc").onchange = (e) => {
  fogOn = e.target.checked;
  save();
};
$("dbgc").onchange = (e) => toggleDbg(e.target.checked);
const fmt = (m) =>
  String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(Math.floor(m % 60)).padStart(2, "0");
function syncTime() {
  const m = Math.floor(tod * 1440) % 1440;
  $("tod").value = m;
  $("tv").textContent = fmt(m);
}
$("tod").oninput = (e) => {
  tod = +e.target.value / 1440;
  $("tv").textContent = fmt(+e.target.value);
};
document.querySelectorAll("#tbtn button").forEach(
  (b) =>
    (b.onclick = () => {
      tod = +b.dataset.t / 1440;
      syncTime();
    }),
);
