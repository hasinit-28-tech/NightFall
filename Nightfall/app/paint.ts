import { type State, heroX, jumpHeight, strike } from "../lib/action";
type C = CanvasRenderingContext2D;
const sin = Math.sin,
  cos = Math.cos,
  pi = Math.PI;
const gold = "#ffd783",
  ink = "#100f1d",
  ice = "#cffcff";
function shape(c: C, path: string, fill: string, stroke = "", width = 1) {
  const p = new Path2D(path);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }
}
function line(c: C, col: string, w: number, ...points: number[]) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
}
function ellipse(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, pi * 2);
  c.fillStyle = fill;
  c.fill();
}
function glow(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function star(c: C, x: number, y: number, r: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(r / 10, r / 10);
  shape(c, "M0 -11L2 -2L10 0L2 2L0 11L-2 2L-10 0L-2 -2Z", color);
  c.restore();
}
function burst(c: C, x: number, y: number, time: number, color: string) {
  if (time <= 0) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha = Math.min(1, time * 2);
  glow(c, 0, 0, 100 * time, color + "aa");
  for (let i = 0; i < 18; i++) {
    c.rotate(2.4);
    const r = (1 - time) * (64 + i * 3);
    line(c, i % 2 ? color : "#fff8da", 2, r, 0, r + 5 + i, 0);
  }
  c.restore();
}
function shadow(c: C, x: number, y: number, w: number) {
  ellipse(c, x, y, w + 12, 10, "#03020c44");
  ellipse(c, x, y, w, 6, "#05040dae");
}
function key(c: C, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.rotate(0.54);
  glow(c, 0, 4, 35, "#ffb600ab");
  line(c, gold, 5, 0, 8, 0, 33, 10, 33);
  line(c, gold, 4, 0, 26, 7, 26);
  c.strokeStyle = gold;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 8, 0, pi * 2);
  c.stroke();
  star(c, -6, -6, 6, "#fff8c9");
  c.restore();
}
const colors = [
  "#d62849",
  "#b869f6",
  "#e59631",
  "#31c6a5",
  "#39cbff",
  "#69d9f0",
  "#fc7136",
];
function actor(
  c: C,
  x: number,
  y: number,
  s: State,
  role: number,
  thief = false,
) {
  const fight = s.level === 1,
    run = !fight && s.frame > 0 && !s.done;
  const air = thief ? 0 : s.air,
    slide = !thief && s.slide > 0;
  const phase = s.road / (thief ? 26 : 30) + (thief ? pi : 0);
  const bounce = run && !air && !slide ? Math.abs(sin(phase)) * 6 : 0;
  const hue = thief ? "#948eae" : colors[role];
  const hurt = !thief && s.hurt > 0;
  const attack = s.slash ? Math.sin(((24 - s.slash) / 24) * pi) : 0;
  const block = s.shield > 0;
  const stride = run ? sin(phase) : 0;
  const yOffset = jumpHeight(air) * 0.88;
  shadow(c, x, y, slide ? 55 : 38);
  c.save();
  c.translate(x, y - yOffset);
  if (thief) c.scale(0.93, 0.93);
  if (slide) {
    c.translate(-6, -7);
    c.rotate(-0.07);
  }
  if (!thief && s.dash > 0) {
    for (let i = 0; i < 6; i++) {
      let d = -76 - ((s.frame * 11 + i * 24) % 80);
      line(c, hue + "b8", 3, d, -14 - i * 15, d + 52, -14 - i * 15);
    }
  }
  if (hurt) glow(c, 0, -60, 95, "#ff352a8c");
  function leg(dir: number) {
    const rear = dir === -1;
    const lift = air
      ? rear
        ? 10
        : 36
      : run
        ? Math.max(0, -cos(phase) * dir) * 27
        : 0;
    const foot = slide
      ? rear
        ? 16
        : 61
      : air
        ? rear
          ? -36
          : 23
        : run
          ? dir * stride * 36
          : dir * 24;
    const kx = slide ? (rear ? 7 : 43) : foot * 0.5 + 8 + lift * 0.58;
    const ky = slide ? (rear ? -18 : -22) : -30 - lift * 0.8 - bounce;
    line(
      c,
      "#090912",
      16,
      0,
      slide ? -18 : -54 - bounce,
      kx,
      ky,
      foot,
      -7 - lift,
    );
    line(
      c,
      rear ? "#222233" : "#3c3749",
      9,
      0,
      slide ? -18 : -54 - bounce,
      kx,
      ky,
    );
    line(c, "#11121e", 13, kx, ky, foot, -7 - lift, foot + 10, -5 - lift);
    line(c, rear ? "#5d5260" : "#b79471", 2, kx - 4, ky + 3, kx + 6, ky + 3);
    line(c, "#9ea4b3", 1, foot + 6, -10 - lift, foot + 15, -7 - lift);
  }
  leg(-1);
  leg(1);
  c.translate(0, slide ? -17 : -55 - bounce);
  c.rotate(slide ? -1.04 : hurt ? -0.34 : (run ? 0.22 : 0.04) + attack * 0.24);
  // Folds in the cloak trail the shoulders, independent of the stride.
  const wave = sin(phase) * 6;
  c.save();
  if (slide) c.rotate(0.65);
  const cape = run || air || slide;
  shape(
    c,
    cape
      ? "M0 -47Q-35 -52 -63 " +
          (-24 + wave) +
          "Q-88 " +
          (-6 + wave) +
          " -108 -17L-87 0L-101 9Q-81 3 -62 13L-78 21Q-26 23 2 -15Z"
      : "M0 -48Q-32 -48 -42 0L-69 39L-47 33L-56 47Q-26 41 1 3Z",
    thief ? "#221930" : "#360f21",
    hue,
    1.6,
  );
  shape(
    c,
    cape
      ? "M-2 -44Q-27 -46 -54 -22L-87 0Q-59 -15 -40 -8L-68 9Q-26 6 -2 -34"
      : "M-3 -46Q-22 -36 -36 4L-49 31Q-25 18 -2 -29",
    hue + "b4",
  );
  c.restore();
  const backArm = run ? stride * 26 : -16;
  line(c, ink, 12, 0, -37, backArm, -16, backArm + 17, -27);
  shape(
    c,
    "M-12 -42L3 -47L17 -39L10 -5L24 20L-5 10L-31 21L-15 -12Z",
    "#151420",
    "#8b8291",
    1,
  );
  shape(c, "M-9 -36L14 -38L8 -15L-6 -10Z", "#303246");
  line(c, "#af7b45", 5, -14, -5, 11, -8);
  line(c, gold, 2, -7, -8, -8, -2, -1, -2, 0, -9);
  c.save();
  c.translate(1, -47);
  shape(
    c,
    "M-12 -18L8 -22L16 -11L20 -6L16 -5L14 3L1 3L-9 -1Z",
    thief ? "#11101b" : "#d89476",
    "#fae4ba",
    1,
  );
  shape(
    c,
    "M-16 -1L-24 -3L-18 -12L-27 -10L-18 -21Q-5 -39 15 -26L23 -15L8 -16L-1 -9L-4 -13L-8 -1Z",
    ink,
    thief ? "#9280ba" : "#b9cce3",
    1.4,
  );
  shape(c, "M-16 -18Q-3 -30 15 -22L3 -22L-12 -12Z", "#444155");
  if (thief)
    shape(
      c,
      "M-22 0Q-25 -28 -6 -32Q17 -32 22 -14L0 -10L-5 3Z",
      "#201832",
      "#b8a1cf",
      1.3,
    );
  line(c, thief ? "#ff363e" : "#fdf7ae", 2, 9, -9, 14, -10);
  if (thief) glow(c, 11, -9, 13, "#fa002dbe");
  shape(c, "M-17 -3L18 -5L13 6L-14 5Z", hue);
  c.restore();
  c.save();
  c.translate(-5, -35);
  if (fight) c.rotate(block ? -1.1 : attack * -0.36);
  const elbowX = run ? -stride * 28 : fight ? 10 : 0;
  const handX = fight ? 31 + attack * 14 : run ? elbowX + 19 : 21;
  const handY = fight ? 5 + attack * 3 : run ? 11 + stride * 10 : 16;
  line(c, "#0c0b14", 14, 0, 0, elbowX, 21, handX, handY);
  line(c, "#494454", 7, 0, 0, elbowX, 21, handX, handY);
  ellipse(c, 0, 1, 10, 8, "#5d5060");
  line(c, gold, 2, -7, -1, 0, -5, 8, -3);
  ellipse(c, handX, handY, 5, 6, "#e1a87c");
  if (thief) key(c, handX, handY + 6);
  if (fight && !block) {
    c.translate(handX, handY);
    c.rotate(-0.64 + attack * 1.31);
    line(c, "#8c552c", 5, 0, 8, 6, -11);
    shape(c, "M3 -14L58 -70L50 -48L11 -6Z", "#b4eafa", "#fbffff", 1.8);
    line(c, "#6385a8", 2, 8, -10, 48, -54);
    line(c, gold, 4, -2, -18, 17, 0);
  }
  c.restore();
  c.restore();
  if (fight && block) {
    glow(c, x + 33, y - 69, 87, "#35dcff7c");
    shape(
      c,
      "M" + (x + 32) + " " + (y - 139) + "q85 63 0 136q52 -75 0 -136",
      "#4bedff55",
      ice,
      3,
    );
  }
  if (fight && attack > 0.25) {
    c.save();
    c.translate(x + 24, y - 70);
    c.rotate(1.6 - attack * 1.85);
    shape(c, "M60 -83 Q162 -58 153 44Q145 -36 60 -83", "#fefcdb", "#fff7b4", 2);
    c.restore();
  }
}
function wolf(c: C, s: State, y: number) {
  const t = s.cycle;
  const jump = t > 66 && t < strike ? sin(((t - 66) / 40) * pi) * 53 : 0;
  const warn = t > 49 && t < strike,
    bitten = t > strike && t < 130;
  const x = s.enemyX;
  shadow(c, x, y, 100);
  c.save();
  c.translate(x, y - jump);
  if (s.stunned) c.rotate(0.14);
  const limb = (a: number, b: number, front: boolean) => {
    const v = jump ? sin(t * 0.3) * 14 : 0;
    const toe = a + (front ? -18 : 3) + v;
    line(
      c,
      "#0e1018",
      22,
      a,
      b,
      a + (front ? 3 : -17),
      -44,
      toe,
      -10,
      toe - 12,
      -6,
    );
    line(c, "#474e60", 8, a, b, a + (front ? 1 : -17), -46, toe, -14);
    line(c, "#c5c8cf", 2, toe - 2, -8, toe - 18, -5);
  };
  limb(32, -76, false);
  limb(-24, -75, true);
  c.save();
  c.translate(46, -76);
  c.rotate(0.18 * sin(t * 0.1));
  shape(
    c,
    "M0 -4 Q35 -45 80 -15L111 -30Q92 4 67 4L73 10Q39 6 20 24L30 24L-6 22Z",
    "#171724",
    "#758395",
    1.6,
  );
  c.restore();
  limb(53, -81, false);
  limb(-4, -89, true);
  const duck = warn && t < 73 ? 12 : 0;
  c.translate(0, duck + sin(t * 0.13) * 2);
  shape(
    c,
    "M-86 -99L-65 -129L-68 -142L-44 -130L-24 -145L-26 -131L6 -133L-3 -122L23 -114L16 -110Q58 -109 74 -69L68 -38L52 -54L47 -35L22 -62L16 -45L-3 -60L-23 -49L-24 -37L-48 -55L-49 -39L-69 -65L-76 -54Z",
    "#161721",
    "#a6b8c3",
    1.8,
  );
  shape(
    c,
    "M-53 -120L-28 -132L-36 -115L4 -115L-12 -106L27 -94L-1 -88L-19 -67L-16 -87L-41 -73Z",
    "#384052",
  );
  shape(c, "M-43 -115L-12 -106L-38 -106L-16 -96L-50 -89", "#717989");
  c.translate(-70, -101);
  c.rotate(warn ? 0.12 : bitten ? -0.23 : 0);
  shape(
    c,
    "M-19 -12L-11 -47L5 -29L30 -55L28 -24L50 -1L34 -3L42 18L17 10L5 34L-11 19L-45 20L-57 4L-35 0Z",
    "#1b1c2d",
    "#98acbe",
    1.7,
  );
  shape(c, "M-25 -7L19 -16L2 -2L22 2L-1 9L-14 27L-24 10L-46 12Z", "#596074");
  shape(c, "M-45 16L-6 10L-25 29L-49 22Z", "#100813");
  shape(
    c,
    "M-45 14L-40 24L-37 14L-30 17L-27 13L-23 21L-20 12L-11 12L-25 10Z",
    "#fff8da",
  );
  line(c, "#debbb6", 3, -45, 24, -24, 26, -14, 19);
  ellipse(c, -51, 6, 6, 5, "#090b14");
  glow(c, -16, -3, warn ? 47 : 22, "#ff3600bd");
  line(c, "#ffae37", 5, -22, -2, -11, -6);
  line(c, "#fffee3", 2, -21, -2, -13, -5);
  c.restore();
  if (warn) {
    glow(c, x - 60, y - jump - 165, 36, "#ff2444b9");
    line(c, "#ffdfa6", 7, x - 60, y - jump - 184, x - 60, y - jump - 166);
    ellipse(c, x - 60, y - jump - 155, 4, 4, gold);
  }
}
function bat(c: C, x: number, y: number, t: number) {
  c.save();
  c.translate(x, y);
  glow(c, 0, 0, 42, "#fb375a66");
  for (let d = -1; d <= 1; d += 2) {
    c.save();
    c.scale(d, 1);
    c.rotate(0.47 * sin(t * 0.21));
    shape(
      c,
      "M0 -3Q16 -24 42 -21Q30 -13 35 0Q22 -7 17 8Q8 3 2 15Z",
      "#190c23",
      "#ff9e9f",
      1.8,
    );
    line(c, "#893455", 1.5, 5, -1, 20, -13, 18, 6);
    c.restore();
  }
  shape(c, "M-8 -15L0 -7L8 -15L6 6L0 15L-6 6Z", ink);
  ellipse(c, -3, -2, 2, 2, "#ff6252");
  ellipse(c, 3, -2, 2, 2, "#ff6252");
  c.restore();
}
function box(c: C, x: number, y: number) {
  shadow(c, x, y, 30);
  c.save();
  c.translate(x, y);
  c.fillStyle = "#4c261c";
  c.fillRect(-25, -45, 50, 45);
  c.strokeStyle = "#e2a55d";
  c.lineWidth = 3;
  c.strokeRect(-25, -45, 50, 45);
  for (let i = -16; i <= 16; i += 8) line(c, "#864733", 4, i, -42, i, -3);
  line(c, "#f5bf78", 5, -22, -41, 21, -4);
  line(c, "#c78b50", 6, 21, -41, -21, -4);
  line(c, "#ffeb93", 2, -25, -46, 25, -46);
  glow(c, 0, -40, 42, "#ff85004d");
  c.restore();
}
export function draw(c: C, s: State, bg: HTMLImageElement, role: number) {
  const W = 768,
    H = 350,
    y = 310,
    scene = s.level;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.fillStyle = ["#1b3048", "#143134", "#5a1423"][scene];
  c.fillRect(0, 0, W, H);
  if (bg.complete && bg.naturalWidth) {
    const [top, bottom] = [
      [2, 414],
      [420, 787],
      [794, 1252],
    ][scene];
    const w = (1254 * H) / (bottom - top),
      offset = scene === 1 ? (w - W) / 2 : (s.road * 0.107 + 44) % (w * 2);
    for (let i = 0; i <= 2; i++) {
      c.save();
      c.translate(i * w - offset, 0);
      if (i % 2 === 1) {
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      c.drawImage(bg, 0, top, 1254, bottom - top, 0, 0, w + 1, H);
      c.restore();
    }
  }
  const fog = c.createLinearGradient(0, 0, 0, H);
  fog.addColorStop(0, "#05071853");
  fog.addColorStop(0.4, "#04091e02");
  fog.addColorStop(1, "#07041372");
  c.fillStyle = fog;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 35; i++) {
    const x = 820 - ((i * 717 + s.road * 0.46 + s.frame * 0.16) % 881),
      py = 311 - ((i * 37 + s.frame * 0.48) % 267);
    c.globalAlpha = 0.4 + sin(s.frame * 0.076 + i) * 0.31;
    ellipse(c, x, py, 1.9, 1.3, scene === 2 ? "#ff905e" : "#ffeda1");
  }
  c.globalAlpha = 1;
  for (let k = 0; k < 20; k++) {
    const x = k * 49 - ((s.road % 49) + 52);
    line(c, "#bca7a852", 1.5, x, 322, x + 21, 322);
    line(c, "#09091466", 3, x + 9, 337, x + 23, 337);
  }
  if (scene !== 1) {
    for (const obstacle of s.obstacles) {
      const x = heroX + (obstacle.x - s.road - heroX);
      if (x < -62 || x > 840) continue;
      if (obstacle.high) bat(c, x, y - 88 + sin(s.frame * 0.11) * 6, s.frame);
      else box(c, x, y);
    }
    if (!scene) {
      const x = s.gate - s.road + heroX;
      if (x < 830) {
        line(c, ink, 11, x + 21, y, x + 21, y - 186, x - 26, y - 186);
        line(c, gold, 3, x - 11, y - 186, x - 11, y - 145);
        glow(c, x - 10, y - 126, 71, "#ffbd338e");
        c.save();
        c.translate(x - 11, y - 120);
        shape(
          c,
          "M-23 9 Q-15 4 -16 -12 C-16 -36 16 -36 16 -12 Q15 2 23 9Z",
          "#e8a444",
          "#fff0b6",
          2,
        );
        ellipse(c, 0, 14, 6, 6, gold);
        c.restore();
      }
    } else actor(c, heroX + s.gap, y, s, 0, true);
  } else wolf(c, s, y);
  actor(c, heroX, y, s, role);
  if (s.flash > 0)
    burst(
      c,
      heroX + (s.stunned ? 149 : 74),
      y - 84,
      Math.min(1, s.flash / 22),
      s.stunned ? gold : ice,
    );
  if (s.hurt > 0) {
    burst(c, heroX, y - 62, s.hurt / 25, "#ff5757");
    c.strokeStyle =
      "#ff2d48" +
      Math.max(0, s.hurt * 7)
        .toString(16)
        .padStart(2, "0");
    c.lineWidth = 13;
    c.strokeRect(0, 0, W, H);
  }
  if (scene !== 1 && s.frame && !s.air && !s.done)
    for (let t = 0; t < 7; t++) {
      const u = ((t * 9 + s.frame) % 23) / 23;
      ellipse(c, heroX - 20 - u * 68, y - u * 16, 6 * u, 4 * u, "#ecd3c04a");
    }
}
