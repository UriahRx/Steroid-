// Shared model and moving-part geometry for the rotary pill splitter.
// Used by build.mjs (initial render) and inlined into the page (per-frame render).
// Units are millimetres: x, y on the floor, z up. `k` is the anatomy iso kit.

export const M = {
  N: 12, // pockets in the turntable
  PITCH: 30, // degrees per index
  PILL_R: 4, // 8 mm round tablet
  PILL_T: 3.5, // tablet thickness = turntable thickness
  CLEAR: 0.15, // pocket is 0.15 mm wider than the tablet
  POCKET_RC: 31, // pocket pitch-circle radius
  ROT_R: 42,
  ROT_Z: 6,
  BED_R: 48,
  CUT: -60, // angle of the cutting station (deg)
  BLADE_UP: 18, // blade edge height at rest
  BLADE_DOWN: 5, // blade edge at the bottom of the stroke (1 mm into the anvil slot)
  CLEAR_Z: 11.5, // blade must rise above this before the pawl starts to push
  BOSS: [66, 80],
  RAM_LEN: 84, // knob underside = blade edge + 84
  HUB_R: 9,
  RATCHET: [13, 10.6],
  ARM_R: 22,
  BOTTLE: { r: 24, h: 78 },
  PACKING: 0.6,
};
M.ROT_TOP = M.ROT_Z + M.PILL_T;
M.POCKET_R = M.PILL_R + M.CLEAR / 2;
M.PILL_TOP = M.ROT_TOP + 0.6;
M.MAX_OFFSET = M.CLEAR / 2;
// Halves differ by about 4d / (pi R) of the whole tablet when the cut is d off centre.
M.MAX_SPLIT = (4 * M.MAX_OFFSET) / (Math.PI * M.PILL_R);
M.BOTTLE_ML = (Math.PI * M.BOTTLE.r ** 2 * M.BOTTLE.h) / 1000;
M.PER_PILL_ML = (Math.PI * M.PILL_R ** 2 * M.PILL_T) / M.PACKING / 1000;
M.BOTTLE_PILLS = Math.floor(M.BOTTLE_ML / M.PER_PILL_ML);

export const RAD = Math.PI / 180;
export const polar = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * RAD), c[1] + r * Math.sin(deg * RAD)];

// A rounded rectangle centred at c, long side along `deg`.
export function barRing(k, c, deg, length, width, r = 1, steps = 4) {
  const ring = k.roundedPlan({ x: -length / 2, y: -width / 2, w: length, d: width, r }, steps);
  const ca = Math.cos(deg * RAD);
  const sa = Math.sin(deg * RAD);
  return ring.map(([x, y]) => [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]);
}

export const prism = (k, P, ring, z, h, bevel = 0) => k.extrude(ring, z, h, P, { convex: true, bevel });

// A vertical helix around (cx, cy), split into the halves behind and in front of the rod.
export function helix(k, P, cx, cy, r, z0, z1, turns) {
  const count = Math.round(turns * 20);
  const [vx, vy] = k.towardViewer(P);
  const back = [];
  const front = [];
  let run = [];
  let near = null;
  for (let i = 0; i <= count; i++) {
    const t = (i / count) * turns * Math.PI * 2;
    const flat = k.iso([cx + r * Math.cos(t), cy + r * Math.sin(t), z0 + ((z1 - z0) * i) / count], P);
    const facing = Math.cos(t) * vx + Math.sin(t) * vy > 0;
    if (near === null) near = facing;
    run.push(flat);
    if (facing !== near) {
      (near ? front : back).push(k.pathOf(run));
      run = [flat];
      near = facing;
    }
  }
  if (run.length > 1) (near ? front : back).push(k.pathOf(run));
  return { back: back.join(""), front: front.join("") };
}

// Blade edge height -> pawl arm swing (deg). Lost motion below CLEAR_Z: the arm waits until the blade is out.
export const swingOf = (bladeZ) => M.PITCH * Math.min(1, Math.max(0, (bladeZ - M.CLEAR_Z) / (M.BLADE_UP - M.CLEAR_Z)));

function pill(k, P, c, scoreDeg, lit) {
  const top = M.PILL_TOP;
  const body = k.solidSvg(k.cylinder(c[0], c[1], M.PILL_R, M.ROT_TOP, top - M.ROT_TOP, P, 28, 0.5), { tone: "hi", crease: "lo", lit });
  const a = polar(M.PILL_R - 0.5, scoreDeg, c);
  const b = polar(M.PILL_R - 0.5, scoreDeg + 180, c);
  return body + k.lineSvg(k.lineOnTop(a, b, top, P), { tone: lit ? "lit" : "lo" }) + k.dotsSvg([k.iso([...a, top], P), k.iso([...b, top], P)], { size: 0.35, tone: "lo" });
}

function halves(k, P, c, cutDeg, lit, sink = 0) {
  const out = [];
  for (const side of [1, -1]) {
    const n = (cutDeg + 90 * side) * RAD;
    const off = [c[0] + Math.cos(n) * 0.5, c[1] + Math.sin(n) * 0.5];
    const ring = [];
    for (let i = 0; i <= 14; i++) {
      const t = cutDeg + (side > 0 ? 0 : 180) + (180 * i) / 14;
      ring.push(polar(M.PILL_R - 0.25, t, off));
    }
    out.push(k.solidSvg(k.extrude(ring, M.ROT_TOP - sink, M.PILL_TOP - M.ROT_TOP, P, { convex: true, bevel: 0.4 }), { tone: "hi", crease: "lo", lit }));
  }
  // Paint the far half first.
  const depth = (side) => k.depthOf([...polar(1, cutDeg + 90 * side, c), 0], P);
  return depth(1) < depth(-1) ? out.join("") : out[1] + out[0];
}

// Pockets, tablets and halves on the turntable. `rot` is the turntable angle (deg).
export function pocketsSvg(k, P, S) {
  const out = [];
  const z = M.ROT_TOP;
  // Rim notches for the detent, one between every two pockets.
  const notches = [];
  const dots = [];
  for (let j = 0; j < M.N; j++) {
    const a = M.CUT + S.rot + M.PITCH * (j + 0.5);
    notches.push(k.lineOnTop(polar(M.ROT_R - 2.4, a), polar(M.ROT_R, a), z, P));
    dots.push(k.iso([...polar(M.ROT_R - 2.4, a), z], P));
  }
  out.push(k.lineSvg(notches.join(""), { tone: "lo" }), k.dotsSvg(dots, { size: 0.35, tone: "lo" }));
  S.pockets.forEach((pocket, j) => {
    const a = M.CUT + S.rot + M.PITCH * j;
    const c = polar(M.POCKET_RC, a);
    out.push(`<path class="iso-shade" data-shade="0" d="${k.ring(c[0], c[1], M.POCKET_R, z, P, 28)}"/>`);
    out.push(k.lineSvg(k.ring(c[0], c[1], M.POCKET_R + 0.7, z, P, 28), { tone: "faint" }));
    out.push(k.lineSvg(k.ring(c[0], c[1], M.POCKET_R, z, P, 28), { tone: "lo" }));
    const atBlade = Math.abs(((a - M.CUT + 540) % 360) - 180) < 4;
    if (pocket.state === "full") out.push(pill(k, P, c, pocket.score + S.rot, atBlade));
    if (pocket.state === "split") out.push(halves(k, P, c, a, atBlade));
    if (pocket.state === "drop") {
      const t = pocket.t;
      out.push(`<g clip-path="url(#drop-hole)" opacity="${(1 - t).toFixed(2)}">${halves(k, P, c, a, false, t * 5)}</g>`);
    }
  });
  return out.join("");
}

// Hub, ratchet wheel, pawl arm and cap.
export function hubSvg(k, P, S) {
  const out = [];
  const z0 = M.ROT_TOP;
  out.push(k.solidSvg(k.cylinder(0, 0, M.HUB_R, z0, 3, P, 40, 0.6), { tone: "mid" }));
  // A sawtooth wheel: each tooth rises over one pitch and drops straight back.
  const saw = [];
  for (let i = 0; i < M.N; i++) {
    const a = M.CUT + S.rot + M.PITCH * i;
    for (let s = 0; s <= 5; s++) saw.push(polar(M.RATCHET[1] + ((M.RATCHET[0] - M.RATCHET[1]) * s) / 5, a + (M.PITCH * s) / 5));
  }
  out.push(k.solidSvg(k.extrude(saw, z0 + 3, 3, P, { convex: false }), { tone: "mid", crease: "lo" }));
  out.push(k.lineSvg(k.ring(0, 0, 7.5, z0 + 6, P, 32), { tone: "faint" }));
  const swing = M.CUT - M.PITCH + S.swing;
  const arm = barRing(k, polar(M.ARM_R / 2 + 1, swing), swing, M.ARM_R + 4, 5, 2.4, 4);
  out.push(k.solidSvg(prism(k, P, arm, z0 + 6.4, 1.6, 0.4), { tone: "mid" }));
  const pawl = barRing(k, polar(M.RATCHET[0] - 0.5, swing - 6), swing - 96, 6, 2.6, 0.8, 3);
  out.push(k.solidSvg(prism(k, P, pawl, z0 + 8, 1.4, 0.3), { tone: "mid" }));
  out.push(k.dotsSvg([k.iso([...polar(M.RATCHET[0] - 0.5, swing - 6), z0 + 9.4], P), k.iso([...polar(M.ARM_R, swing), z0 + 8], P)], { size: 0.45 }));
  out.push(k.solidSvg(k.cylinder(0, 0, 5, z0 + 8, 2.6, P, 32, 0.4), { tone: "mid" }));
  out.push(k.lineSvg(k.knurl(0, 0, 5, z0 + 8, z0 + 10.6, 30, P), { tone: "lo" }));
  out.push(k.dotsSvg([k.iso([0, 0, z0 + 10.6], P)], { size: 0.5, tone: "hi" }));
  return out.join("");
}

// The ram: blade, holder, lower rod and the link to the pawl arm. Drawn below the press arm.
export function ramLowSvg(k, P, S) {
  const out = [];
  const c = polar(M.POCKET_RC, M.CUT);
  const b = S.blade;
  const bladeFrom = Math.max(b, M.PILL_TOP);
  const blade = barRing(k, c, M.CUT, 14, 0.8, 0.2, 1);
  out.push(k.solidSvg(prism(k, P, blade, bladeFrom, b + 9 - bladeFrom), { tone: "hi", crease: "lo" }));
  out.push(k.lineSvg(k.lineOnTop(polar(M.POCKET_RC - 7, M.CUT), polar(M.POCKET_RC + 7, M.CUT), bladeFrom, P), { tone: "hi" }));
  const holder = barRing(k, c, M.CUT, 18, 7, 1.4, 4);
  out.push(k.solidSvg(prism(k, P, holder, b + 9, 6, 0.6), { tone: "mid" }));
  out.push(k.dotsSvg([polar(M.POCKET_RC - 6, M.CUT), polar(M.POCKET_RC + 6, M.CUT)].map((p) => k.iso([...p, b + 15], P)), { size: 0.5 }));
  out.push(k.solidSvg(k.cylinder(c[0], c[1], 2.5, b + 15, M.BOSS[0] - b - 15, P, 20), { tone: "mid", crease: "none" }));
  const swing = M.CUT - M.PITCH + S.swing;
  const from = k.iso([...polar(M.ARM_R, swing), M.ROT_TOP + 8], P);
  const to = k.iso([...polar(M.POCKET_RC - 9, M.CUT), b + 12], P);
  out.push(k.wireSvg(from, to, { tone: "mid", size: 0.9 }));
  return out.join("");
}

// Upper rod, return spring and the palm knob, drawn above the boss.
export function ramHighSvg(k, P, S) {
  const out = [];
  const c = polar(M.POCKET_RC, M.CUT);
  const knob = S.blade + M.RAM_LEN;
  const coil = helix(k, P, c[0], c[1], 4.2, M.BOSS[1] + 0.6, knob - 0.6, 6);
  out.push(k.lineSvg(coil.back, { tone: "lo" }));
  out.push(k.solidSvg(k.cylinder(c[0], c[1], 2.5, M.BOSS[1], knob - M.BOSS[1], P, 20), { tone: "mid", crease: "none" }));
  out.push(k.lineSvg(coil.front, { tone: "mid" }));
  out.push(k.solidSvg(k.cylinder(c[0], c[1], 5, knob, 3, P, 28, 0.4), { tone: "mid" }));
  out.push(k.solidSvg(k.cylinder(c[0], c[1], 11, knob + 3, 6, P, 48, 1.2), { tone: "mid" }));
  out.push(k.lineSvg(k.knurl(c[0], c[1], 11, knob + 3, knob + 7.4, 56, P), { tone: "lo" }));
  out.push(k.lineSvg(k.sideArc(c[0], c[1], 11, knob + 7.4, P, 32), { tone: "faint" }));
  out.push(k.lineSvg(k.ring(c[0], c[1], 7.5, knob + 9, P, 40), { tone: "faint" }));
  out.push(k.dotsSvg([k.iso([c[0], c[1], knob + 9], P)], { size: 0.55, tone: "hi" }));
  return out.join("");
}
