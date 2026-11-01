// Rotary batch pill splitter: an interactive isometric figure built with the anatomy kit.
// node pill-splitter/build.mjs [--light]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import { M, polar, barRing, prism, swingOf, pocketsSvg, hubSvg, ramLowSvg, ramHighSvg } from "./parts.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^export /gm, "");

const WIDTH = 600;
const HEIGHT = 440;

const PLATE = { x: -80, y: -76, w: 160, d: 146, r: 8 };
const PLATE_H = 12;
const FOOT_H = 5;
const CUT_C = polar(M.POCKET_RC, M.CUT);
// The press column stands behind the cutting station, outside the bed.
const COL = polar(64, M.CUT - 14);
const COL_TOP = 86;
const HOP_A = M.CUT + M.PITCH * 7.5; // hopper covers pockets 6..9
const HOP_C = polar(M.POCKET_RC, HOP_A);
const HOP_POST = polar(56, HOP_A);
const BOTTLE_Z = 52;
const DROP_A = M.CUT + M.PITCH;
const DROP_C = polar(M.POCKET_RC, DROP_A);

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [HOP_C[0], HOP_C[1], BOTTLE_Z + M.BOTTLE.h + 1], [HOP_C[0] - 24, HOP_C[1], BOTTLE_Z + M.BOTTLE.h], [CUT_C[0], CUT_C[1], M.BLADE_UP + M.RAM_LEN + 10], [COL[0], COL[1], COL_TOP + 2]],
  WIDTH,
  HEIGHT,
  { pad: 28, azimuth: 40, elevation: 36 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 18))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  // Drawer that catches the halves, in the +x face under the drop hole.
  const X1 = PLATE.x + PLATE.w;
  const front = k.solidSvg(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(PLATE, -PLATE_H + 2, P, 8), { tone: "faint" }) });
  out.push(front);
  const drawer = { x: X1 - 0.5, y: DROP_C[1] - 20, w: 2, d: 40, r: 0.8 };
  out.push(S(k.slabOf(drawer, -PLATE_H + 3, PLATE_H - 5, P, 3, 0.3), { tone: "mid" }));
  for (const y of [drawer.y + 12, drawer.y + 28]) out.push(S(k.slabOf({ x: X1 + 1.5, y: y - 1.2, w: 3, d: 2.4, r: 0.6 }, -7.2, 2.4, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf({ x: X1 + 4.5, y: drawer.y + 9, w: 1.8, d: 22, r: 0.9 }, -7.6, 3.2, P, 3), { tone: "hi", crease: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 9);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // Ruler strip along the front edge (mm).
  const ruler = { x: -48, y: PLATE.y + PLATE.d - 14, w: 110, d: 6, r: 1 };
  out.push(S(k.slabOf(ruler, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(ruler.x + 3, ruler.x + ruler.w - 3, 2, 5, ruler.y + 0.6, 0.6, [1.6, 3.2], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([ruler.x + 1.5, ruler.y + 3, 0.6]), at([ruler.x + ruler.w - 1.5, ruler.y + 3, 0.6])], { size: 0.45 }));
  // Label plate.
  const label = { x: -70, y: 34, w: 26, d: 16, r: 1.2 };
  out.push(S(k.slabOf(label, 0, 0.8, P, 4), { tone: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(label, 1.6), 0.8, P), { tone: "faint" }));
  for (const [y, len] of [[39, 16], [42.5, 11], [46, 13]]) out.push(L(k.lineOnTop([label.x + 4, y], [label.x + 4 + len, y], 0.8, P), { tone: "lo", free: true }));
  out.push(D([at([label.x + 2.4, label.y + 2.4, 0.8]), at([label.x + label.w - 2.4, label.y + label.d - 2.4, 0.8])], { size: 0.4 }));
  return out.join("");
}

function column() {
  const [x, y] = COL;
  const out = [];
  out.push(S(k.cylinder(x, y, 12, 0, 3, P, 40, 0.6), { tone: "mid" }));
  out.push(D([0, 90, 180, 270].map((a) => at([...polar(9, a + 45, COL), 3])), { size: 0.5 }));
  out.push(S(k.cylinder(x, y, 7, 3, COL_TOP - 3, P, 36), { tone: "mid", crease: "none" }));
  out.push(L([24, 46].map((z) => k.sideArc(x, y, 7, z, P, 24)).join(""), { tone: "faint" }));
  return out.join("");
}

function hopperPost() {
  const [x, y] = HOP_POST;
  return S(k.cylinder(x, y, 6, 0, 2.4, P, 28, 0.4), { tone: "mid" }) + S(k.cylinder(x, y, 3.6, 2.4, 30, P, 24), { tone: "mid", crease: "none" }) + S(k.cylinder(x, y, 4.4, 32.4, 1.6, P, 24), { tone: "mid" });
}

function bed() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.cylinder(0, 0, M.BED_R + 1, 0, 0.1, P, 64).fill}" style="filter:blur(3px)"/>`);
  out.push(S(k.cylinder(0, 0, M.BED_R, 0, M.ROT_Z, P, 72, 1), { tone: "mid", inner: L(k.sideArc(0, 0, M.BED_R, 2, P, 48), { tone: "faint" }) }));
  const bolts = [];
  for (let i = 0; i < 16; i++) bolts.push(at([...polar(45.6, i * 22.5 + 11.25), M.ROT_Z]));
  out.push(D(bolts, { size: 0.45 }));
  out.push(S(k.cylinder(0, 0, M.ROT_R, M.ROT_Z, M.PILL_T, P, 72, 0.6), { tone: "mid", inner: "" }));
  out.push(L(k.ring(0, 0, M.POCKET_RC + M.POCKET_R + 2.6, M.ROT_TOP, P, 72), { tone: "faint" }));
  out.push(L(k.ring(0, 0, M.POCKET_RC - M.POCKET_R - 2.6, M.ROT_TOP, P, 64), { tone: "faint" }));
  return out.join("");
}

function detent() {
  const a = M.CUT + M.PITCH * 3.5;
  const c = polar(45.2, a);
  const body = barRing(k, c, a, 6, 6, 1, 3);
  return S(prism(k, P, body, M.ROT_Z, 5, 0.4), { tone: "mid" }) + D([at([...polar(43, a), M.ROT_Z + 5]), at([...polar(47, a), M.ROT_Z + 5])], { size: 0.45 });
}

function hopper() {
  const out = [];
  // Bracket from the post into the hopper's outer wall.
  const mid = polar(48, HOP_A);
  out.push(S(prism(k, P, barRing(k, mid, HOP_A, 14, 6, 1, 3), 28, 6, 0.4), { tone: "mid" }));
  const plan = barRing(k, HOP_C, HOP_A + 90, 50, 20, 3, 6);
  out.push(S(prism(k, P, plan, M.ROT_TOP + 0.6, 26, 0.8), { tone: "mid", inner: L(k.ringSeam(plan, M.ROT_TOP + 6, P), { tone: "faint" }) }));
  const opening = barRing(k, HOP_C, HOP_A + 90, 44, 14, 2, 6);
  const top = M.ROT_TOP + 26.6;
  out.push(`<path class="iso-shade" data-shade="0" d="${k.onTop(opening, top, P, true)}"/>`);
  out.push(L(k.onTop(opening, top, P, true), { tone: "lo" }));
  // A few tablets resting at the bottom of the opening, beside the neck.
  for (const s of [-17, -13.5, 13.5, 17]) {
    const c = polar(s, HOP_A + 90, HOP_C);
    out.push(S(k.cylinder(c[0], c[1], 3.2, top - 0.6, 0.6, P, 20), { tone: "hi", crease: "lo" }));
  }
  // Rubber wiper on the exit end: one tablet per pocket gets past it.
  const end = polar(26.5, HOP_A + 90, HOP_C);
  out.push(S(prism(k, P, barRing(k, end, HOP_A, 18, 3, 0.8, 3), M.ROT_TOP + 0.2, 6, 0.3), { tone: "lo" }));
  out.push(D([-6, 6].map((s) => at([...polar(s, HOP_A, end), M.ROT_TOP + 6.2])), { size: 0.4 }));
  return out.join("");
}

function bottle() {
  const [x, y] = HOP_C;
  const z0 = M.ROT_TOP + 26.6;
  const out = [];
  out.push(S(k.cylinder(x, y, 10, z0, 4, P, 40, 0.4), { tone: "mid" }));
  out.push(L(k.knurl(x, y, 10, z0, z0 + 4, 48, P), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, 8, z0 + 4, 6, P, 36), { tone: "hi", crease: "lo" }));
  out.push(S(k.cylinder(x, y, 15, z0 + 10, 4, P, 48, 1.2), { tone: "hi", crease: "lo" }));
  out.push(S(k.cylinder(x, y, 21, z0 + 14, 3.4, P, 56, 1.2), { tone: "hi", crease: "lo" }));
  const bz = BOTTLE_Z;
  out.push(S(k.cylinder(x, y, M.BOTTLE.r, bz, M.BOTTLE.h, P, 72, 2), { tone: "hi", crease: "lo", inner: L([bz + 26, bz + 70].map((z) => k.sideArc(x, y, M.BOTTLE.r, z, P, 48)).join(""), { tone: "faint" }) }));
  for (const [z, len] of [[bz + 58, 0.62], [bz + 52, 0.42], [bz + 46, 0.52]]) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = 40 - 50 + (100 * len * i) / 16;
      pts.push(at([...polar(M.BOTTLE.r, t, HOP_C), z]));
    }
    out.push(L(k.pathOf(pts), { tone: "lo", free: true }));
  }
  out.push(L(k.ring(x, y, M.BOTTLE.r - 4, bz + M.BOTTLE.h, P, 64), { tone: "faint" }));
  return out.join("");
}

function pressArm() {
  const out = [];
  const dir = (Math.atan2(CUT_C[1] - COL[1], CUT_C[0] - COL[0]) * 180) / Math.PI;
  const len = Math.hypot(CUT_C[0] - COL[0], CUT_C[1] - COL[1]);
  out.push(S(k.cylinder(COL[0], COL[1], 10, 66, 16, P, 40, 0.8), { tone: "mid" }));
  out.push(S(prism(k, P, barRing(k, polar(len / 2, dir, COL), dir, len, 10, 2, 4), 69, 8, 0.6), { tone: "mid" }));
  out.push(D([0.3, 0.6].map((s) => at([...polar(len * s, dir, COL), 77])), { size: 0.5 }));
  // Clamp screw on the collar.
  const screw = polar(10, dir + 90, COL);
  out.push(S(k.cylinder(screw[0], screw[1], 2.6, 70, 6, P, 20), { tone: "mid" }));
  out.push(L(k.knurl(screw[0], screw[1], 2.6, 70, 76, 18, P), { tone: "lo" }));
  out.push(S(k.cylinder(COL[0], COL[1], 7, 82, COL_TOP - 82, P, 36), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(COL[0], COL[1], 8, COL_TOP, 2, P, 36, 0.6), { tone: "mid" }));
  // Guide boss over the cutting station.
  out.push(S(k.cylinder(CUT_C[0], CUT_C[1], 7, M.BOSS[0], M.BOSS[1] - M.BOSS[0], P, 40, 0.8), { tone: "mid", inner: L(k.sideArc(CUT_C[0], CUT_C[1], 7, 72, P, 24), { tone: "faint" }) }));
  out.push(L(k.ring(CUT_C[0], CUT_C[1], 3.1, M.BOSS[1], P, 24), { tone: "lo" }));
  return out.join("");
}

// ---- model state ----
const scores = [12, 71, 140, 33, 98, 160, 55, 120, 5, 84, 149, 27];
const pockets = scores.map((score, j) => ({ state: j === 0 || j >= 6 ? "full" : "empty", score, t: 0 }));
const S0 = { rot: 0, blade: M.BLADE_UP, swing: swingOf(M.BLADE_UP), pockets };

const dropClip = `<clipPath id="drop-hole"><path d="${k.ring(DROP_C[0], DROP_C[1], M.POCKET_R, M.ROT_TOP, P, 28)}"/></clipPath>`;

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: "一台轉盤式藥錠切半機。倒置的藥瓶把藥錠灌進料斗，12 穴轉盤每穴只容一粒；壓下手掌按鈕，刀切開刀下那一粒；放手回程時，刀先抬離轉盤，棘爪才推轉盤轉 30 度，切好的兩個半粒轉到下一格，從底座的孔掉進抽屜，下一粒同時轉到刀下。",
  body: [
    `<defs>${dropClip}</defs>`,
    base(),
    column(),
    hopperPost(),
    bed(),
    `<g data-part="pockets">${pocketsSvg(k, P, S0)}</g>`,
    detent(),
    hopper(),
    bottle(),
    `<g data-part="hub">${hubSvg(k, P, S0)}</g>`,
    `<g data-part="ram-low">${ramLowSvg(k, P, S0)}</g>`,
    pressArm(),
    `<g data-part="ram-high">${ramHighSvg(k, P, S0)}</g>`,
  ],
});

const pct = (v) => (v * 100).toFixed(1);
const live = `
const k = { iso, extrude, cylinder, solidSvg, lineSvg, dotsSvg, ring, lineOnTop, roundedPlan, depthOf, pathOf, knurl, sideArc, wireSvg, towardViewer, onTop };
${strip("parts.mjs")}
const P = ${JSON.stringify(P)};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const parts = Object.fromEntries(["pockets", "hub", "ram-low", "ram-high"].map((n) => [n, svg.querySelector('[data-part="' + n + '"]')]));
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const S = ${JSON.stringify(S0)};
let cuts = 0, fed = 0, held = false, committed = false, vel = 0, frame = 0, last = 0, visible = false;
let touring = !still.matches, tourClock = 0, idleTimer = 0, snapping = false;
const stationOf = (j) => ((Math.round((S.rot + M.PITCH * j) / M.PITCH) % M.N) + M.N) % M.N;
const aligned = () => Math.abs(S.rot / M.PITCH - Math.round(S.rot / M.PITCH)) < 0.02;
function settleStations() {
  S.pockets.forEach((p, j) => {
    const s = stationOf(j);
    if (s === 1 && p.state === "split") { p.state = "drop"; p.t = 0; }
    if (s >= 6 && s <= 9 && p.state === "empty") { p.state = "full"; p.score = (p.score + 67) % 180; fed++; }
  });
}
function phase() {
  if (S.blade <= M.ROT_TOP) return "切割";
  if (S.blade < M.CLEAR_Z) return committed ? "下壓" : "空行程";
  if (S.blade < M.BLADE_UP - 0.05) return committed ? "下壓" : "轉位 " + S.swing.toFixed(0) + "°";
  return "待命";
}
function draw() {
  parts.pockets.innerHTML = pocketsSvg(k, P, S);
  parts.hub.innerHTML = hubSvg(k, P, S);
  parts["ram-low"].innerHTML = ramLowSvg(k, P, S);
  parts["ram-high"].innerHTML = ramHighSvg(k, P, S);
  const left = Math.max(0, ${M.BOTTLE_PILLS} - fed);
  const text = phase() + " · 已切 " + cuts + " 粒 → " + cuts * 2 + " 半粒 · 瓶內 " + left;
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  if (touring) {
    tourClock += dt;
    const t = tourClock % 1.7;
    if (t < dt && !committed) committed = true;
  }
  const down = committed;
  const target = down ? M.BLADE_DOWN : M.BLADE_UP;
  if (still.matches) { S.blade = target; vel = 0; }
  else if (down) { S.blade += (target - S.blade) * (1 - Math.exp(-dt / 0.07)); }
  else { const kk = 260, c = 2 * Math.sqrt(kk); for (let i = 0; i < 4; i++) { vel += ((target - S.blade) * kk - vel * c) * dt / 4; S.blade += vel * dt / 4; } }
  if (Math.abs(S.blade - target) < 0.02) { S.blade = target; vel = 0; }
  if (down && S.blade <= M.BLADE_DOWN + 0.05) {
    S.blade = M.BLADE_DOWN;
    const j = S.pockets.findIndex((_, i) => stationOf(i) === 0);
    if (aligned() && S.pockets[j].state === "full") { S.pockets[j].state = "split"; cuts++; }
    if (!held) committed = false;
  }
  const swing = swingOf(S.blade);
  if (swing > S.swing) S.rot += swing - S.swing;
  S.swing = swing;
  if (S.blade === M.BLADE_UP && !aligned()) { S.rot = Math.round(S.rot / M.PITCH) * M.PITCH; }
  if (S.blade === M.BLADE_UP) settleStations();
  let busy = false;
  S.pockets.forEach((p) => { if (p.state === "drop") { p.t += dt / 0.35; busy = true; if (p.t >= 1 || still.matches) { p.state = "empty"; p.t = 0; } } });
  draw();
  const settled = !touring && !committed && S.blade === M.BLADE_UP && !busy;
  frame = visible && !settled ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const press = () => { touring = false; held = true; committed = true; clearTimeout(idleTimer); run(); };
const release = () => { held = false; clearTimeout(idleTimer); idleTimer = setTimeout(() => { touring = !still.matches; tourClock = 0; run(); }, 4000); run(); };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
stage.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); });
addEventListener("pointerup", () => { if (held) release(); });
stage.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); } });
stage.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); release(); } });
window.__splitter = { S, get cuts() { return cuts; }, press, release, stopTour() { touring = false; } };
draw();
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "轉盤式批量切半機",
  hint: "按住壓刀，放手回程",
  readout: "待命 · 已切 0 粒 → 0 半粒 · 瓶內 " + M.BOTTLE_PILLS,
  keys: [
    { mark: "lit", label: "刀下那一粒：每壓一下切一粒" },
    { mark: "raised", label: `${M.N} 穴轉盤：每次回程轉 ${M.PITCH}°` },
  ],
  caption:
    `8 mm 圓錠，轉盤厚 ${M.PILL_T} mm 等於藥錠厚度，所以每穴只放得下一粒；藥穴比藥錠大 ${M.CLEAR} mm，刀線最多偏離圓心 ${M.MAX_OFFSET} mm，兩個半粒各自偏離平均不超過 ${pct(M.MAX_SPLIT)}%。` +
    `刀沿直徑切，刻痕朝哪個方向都一樣等分。回程時刀先抬到轉盤上方 2 mm（空行程），棘爪才推轉盤，所以轉盤不會在刀還插著時轉動；位置由轉盤邊的定位珠鎖定。` +
    `倒置藥瓶 ${M.BOTTLE_ML.toFixed(0)} mL，約可裝 ${M.BOTTLE_PILLS} 粒（以堆積率 ${M.PACKING} 估算）。圖中一按會走完整一個行程；真機要加全行程棘爪防止半壓，圖中省略。`,
  body: `<div class="iso-stage" tabindex="0" role="button" aria-label="切半機：按住或按空白鍵壓刀，放手回程">${svg}</div>`,
});

const out = theme === "light" ? "pill-splitter-light.html" : "pill-splitter.html";
writeFileSync(join(HERE, out), k.pageHtml({ title: "轉盤式批量切半機", theme, body, script: strip("kit/iso-kit.mjs") + live }).replace('<html lang="en">', '<html lang="zh-Hant">'));
console.log("wrote", out, "| max split", pct(M.MAX_SPLIT) + "%", "| bottle", M.BOTTLE_ML.toFixed(1), "mL ≈", M.BOTTLE_PILLS, "pills");
