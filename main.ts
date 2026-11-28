// The World in One Day — v6
// make.fun news-image-20261127: "Sum up 27 November's world news in one image"
// Dense winner template (30 stories, region pills, UTC timeline, map, DATE CHECK)
// rendered with a THICK 5x7 bitmap font — the experiment v1..v5 never tried:
// bitmap always beat vector in our hands (v1 97.66%, v5 97.08% vs v3/v4 95.1%).
// Node 22 stdlib only. Writes one 1024x1024 PNG to $MAKEFUN_OUTPUT_DIR (or /output).
// Deterministic: no clock, no network, no randomness.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];
const PAPER: RGB = [246, 240, 223];
const INK: RGB = [25, 25, 25];
const RED: RGB = [179, 38, 30];
const BLUE: RGB = [30, 78, 121];
const TEAL: RGB = [46, 107, 79];
const GOLD: RGB = [138, 109, 27];
const PANEL: RGB = [237, 230, 210];
const LIGHT: RGB = [216, 207, 184];
const DARK: RGB = [32, 36, 44];
const DARKTEXT: RGB = [246, 240, 223];
const GOLDLIGHT: RGB = [217, 164, 65];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [110, 105, 90];

// ---------------------------------------------------------------- pixel buffer
const img = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i++) {
  img[i * 3] = PAPER[0];
  img[i * 3 + 1] = PAPER[1];
  img[i * 3 + 2] = PAPER[2];
}

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  img[o] = c[0];
  img[o + 1] = c[1];
  img[o + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) px(xx, yy, c);
}

function hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let t0 = 0; t0 < t; t0++) for (let x = x0; x <= x1; x++) px(x, y + t0, c);
}

function vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
  for (let t0 = 0; t0 < t; t0++) for (let y = y0; y <= y1; y++) px(x + t0, y, c);
}

function frame(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  hline(x, x + w - 1, y, c, t);
  hline(x, x + w - 1, y + h - t, c, t);
  vline(x, y, y + h - 1, c, t);
  vline(x + w - t, y, y + h - 1, c, t);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function thickLine(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 2): void {
  for (let d = 0; d < t; d++) line(x0, y0 + d, x1, y1 + d, c);
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
}

function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 4) {
    const t = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}

function fillPoly(pts: Array<[number, number]>, c: RGB): void {
  let minY = 1e9;
  let maxY = -1e9;
  for (const [, y] of pts) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let y = Math.max(0, minY); y <= Math.min(H - 1, maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(Math.round(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.max(0, xs[k]); x <= Math.min(W - 1, xs[k + 1]); x++) px(x, y, c);
  }
}

// ---------------------------------------------------------------- 5x7 bitmap font
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "€": ["00110", "01000", "10000", "11110", "10000", "01000", "00110"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "~": ["00000", "00000", "01001", "10110", "00000", "00000", "00000"],
  "<": ["00001", "00010", "00100", "01000", "00100", "00010", "00001"],
  ">": ["10000", "01000", "00100", "00010", "00100", "01000", "10000"],
};

function charW(scale: number): number {
  return 5 * scale + scale; // 5 px glyph + 1 px gap, both scaled
}

function textW(s: string, scale: number): number {
  return s.length * charW(scale) - scale;
}

function drawChar(ch: string, x: number, y: number, scale: number, c: RGB): void {
  const g = FONT[ch] || FONT["?"];
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if (g[r][col] === "1")
        for (let dy = 0; dy < scale; dy++)
          for (let dx = 0; dx < scale; dx++) px(x + col * scale + dx, y + r * scale + dy, c);
}

function text(s: string, x: number, y: number, scale: number, c: RGB): number {
  let cx = x;
  for (const ch of s) {
    drawChar(ch, cx, y, scale, c);
    cx += charW(scale);
  }
  return cx - x - scale;
}

function textCenter(s: string, cx: number, y: number, scale: number, c: RGB): void {
  text(s, cx - Math.floor(textW(s, scale) / 2), y, scale, c);
}

function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur === "" ? w : cur + " " + w;
    if (textW(test, scale) <= maxW) {
      cur = test;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

function para(s: string, x: number, y: number, maxW: number, scale: number, c: RGB, leading: number): number {
  const lines = wrap(s, maxW, scale);
  let yy = y;
  for (const l of lines) {
    text(l, x, yy, scale, c);
    yy += 7 * scale + leading;
  }
  return yy;
}

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function writePNG(outPath: string): void {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    img.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  fs.writeFileSync(outPath, png);
}

// ---------------------------------------------------------------- small drawings
function checkMark(x: number, y: number, s: number, c: RGB): void {
  thickLine(x, y + 8 * s, x + 6 * s, y + 14 * s, c, 2 * s);
  thickLine(x + 6 * s, y + 14 * s, x + 18 * s, y, c, 2 * s);
}

function star(cx: number, cy: number, r: number, c: RGB): void {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : Math.round(r * 0.45);
    pts.push([Math.round(cx + rr * Math.cos(a)), Math.round(cy + rr * Math.sin(a))]);
  }
  fillPoly(pts, c);
}

function shield(x: number, y: number, w: number, h: number, c: RGB): void {
  fillPoly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + Math.round(h * 0.55)],
      [x + Math.round(w / 2), y + h],
      [x, y + Math.round(h * 0.55)],
    ],
    c
  );
}

// ---------------------------------------------------------------- layout helpers
function kicker(x: number, y: number, w: number, label: string, bg: RGB): void {
  rect(x, y, w, 16, bg);
  text(label, x + 5, y + 5, 1, WHITE);
}

function cardFrame(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, WHITE);
  frame(x, y, w, h, INK, 1);
}

// ================================================================ MASTHEAD
frame(3, 3, 1018, 1018, INK, 2);
textCenter("THE WORLD IN ONE DAY", 512, 14, 5, INK);
hline(8, 1016, 56, INK, 2);
textCenter("FRIDAY, 27 NOVEMBER 2026", 512, 62, 2, RED);
textCenter("30 STORIES - 7 REGIONS", 512, 82, 1, GREY);

const pills: Array<[string, RGB]> = [
  ["EUROPE 7", RED],
  ["ASIA-PACIFIC 5", BLUE],
  ["AMERICAS 5", TEAL],
  ["SPORT 4", GOLD],
  ["MIDDLE EAST 3", RED],
  ["MARKETS 2", BLUE],
  ["AFRICA 2", TEAL],
  ["WORLD 2", GOLD],
];
{
  const pw = 124;
  const gap = 2;
  let px0 = 8;
  for (const [label, col] of pills) {
    rect(px0, 94, pw, 20, PANEL);
    frame(px0, 94, pw, 20, INK, 1);
    rect(px0, 94, 4, 20, col);
    textCenter(label, px0 + pw / 2 + 2, 99, 1, INK);
    px0 += pw + gap;
  }
}

// ================================================================ HEADLINE
textCenter("ONE SEAT SHORT: NEW ZEALAND DEADLOCKED", 512, 122, 3, INK);
hline(8, 1016, 150, INK, 2);

// ================================================================ UTC TIMELINE
{
  const cells: Array<[string, string]> = [
    ["00:05", "ROCKET LAB 101ST"],
    ["00:30", "OUTAGES PASS 961,000"],
    ["07:00", "CSI CLOSES +4.2%"],
    ["07:45", "BRENT TOUCHES $97.71"],
    ["16:30", "MAMDANI SURGERY BEGINS"],
    ["23:44", "EU NO-DEAL CONFIRMED"],
  ];
  const cw = 168;
  let cx = 8;
  for (const [t, label] of cells) {
    text(t, cx + 4, 158, 2, RED);
    text(label, cx + 4, 176, 1, INK);
    if (cx > 8) vline(cx - 1, 154, 192, LIGHT, 1);
    cx += cw;
  }
  hline(8, 1016, 196, INK, 1);
}

// ================================================================ 3 HEROES
function hero(
  x: number,
  kick: string,
  kickBg: RGB,
  big: string,
  bigColor: RGB,
  head: string,
  body: string[],
  art: () => void
): void {
  const w = 330;
  const y = 202;
  const h = 124;
  cardFrame(x, y, w, h, );
  kicker(x, y, w, kick, kickBg);
  text(big, x + 10, y + 22, 5, bigColor);
  text(head, x + 10, y + 62, 2, INK);
  let yy = y + 80;
  for (const l of body) {
    text(l, x + 10, yy, 1, INK);
    yy += 10;
  }
  art();
}

// Hero 1 — NZ 65/130 + seat arc
hero(8, "NEW ZEALAND - FINAL COUNT", RED, "65/130", BLUE, "ONE SEAT SHORT", [
  "COALITION ONE SHORT OF A MAJORITY.",
  "OPPORTUNITY PARTY (7) DECIDES.",
], () => {
  const cx = 8 + 165;
  const cy = 202 + 118;
  const r = 20;
  for (let i = 0; i < 26; i++) {
    const a = Math.PI - (i * Math.PI) / 25;
    const dx = Math.round(cx + r * Math.cos(a));
    const dy = Math.round(cy - r * Math.sin(a));
    rect(dx - 2, dy - 2, 5, 5, i < 13 ? BLUE : LIGHT);
  }
});

// Hero 2 — Wall St +5.6% + line chart
hero(347, "WALL STREET - MARKETS", BLUE, "+5.6%", TEAL, "BEST WEEK IN 19 MONTHS", [
  "S&P +1.60% FRIDAY. NASDAQ +2.31%.",
  "DOW +1.18%. AI STOCKS LEAD REBOUND.",
], () => {
  const pts: Array<[number, number]> = [
    [347 + 210, 202 + 112],
    [347 + 232, 202 + 104],
    [347 + 254, 202 + 108],
    [347 + 276, 202 + 96],
    [347 + 298, 202 + 88],
    [347 + 318, 202 + 78],
  ];
  for (let i = 0; i + 1 < pts.length; i++)
    thickLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], RED, 2);
  for (const [pxx, pyy] of pts) disc(pxx, pyy, 3, RED);
});

// Hero 3 — EU €1.78T "15 HOURS, NO DEAL"
hero(686, "BRUSSELS - EUROPEAN UNION", TEAL, "€1.78T", RED, "15 HOURS, NO DEAL", [
  "BUDGET SUMMIT ENDS WITHOUT A DEAL.",
  "UKRAINE LOAN €45B STALLED TOO.",
], () => {
  const cx = 686 + 300;
  const cy = 202 + 106;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 - Math.PI / 2;
    disc(Math.round(cx + 13 * Math.cos(a)), Math.round(cy + 13 * Math.sin(a)), 2, GOLD);
  }
});

// ================================================================ 10 MEDIUM CARDS
type Med = {
  kick: string;
  bg: RGB;
  head: string[];
  body: string;
  status: string;
  art: (x: number, y: number) => void;
};

function artShip(x: number, y: number): void {
  fillPoly(
    [
      [x, y + 14],
      [x + 34, y + 14],
      [x + 28, y + 26],
      [x + 6, y + 26],
    ],
    BLUE
  );
  rect(x + 6, y + 4, 12, 10, BLUE);
  rect(x + 20, y + 8, 8, 6, RED);
  hline(x, x + 34, y + 30, BLUE, 1);
  hline(x + 4, x + 30, y + 33, BLUE, 1);
}
function artBars(x: number, y: number): void {
  const hs = [10, 16, 22, 30];
  for (let i = 0; i < 4; i++) rect(x + i * 9, y + 32 - hs[i], 7, hs[i], TEAL);
}
function artShield(x: number, y: number): void {
  shield(x + 4, y, 24, 32, BLUE);
  star(x + 16, y + 12, 6, WHITE);
}
function artCloud(x: number, y: number): void {
  disc(x + 10, y + 10, 7, BLUE);
  disc(x + 20, y + 8, 8, BLUE);
  disc(x + 28, y + 12, 6, BLUE);
  rect(x + 4, y + 12, 28, 6, BLUE);
  line(x + 8, y + 22, x + 6, y + 30, BLUE);
  line(x + 18, y + 22, x + 16, y + 30, BLUE);
  line(x + 28, y + 22, x + 26, y + 30, BLUE);
}
function artCheck(x: number, y: number): void {
  ring(x + 17, y + 16, 15, TEAL);
  checkMark(x + 8, y + 8, 1, TEAL);
}
function artStar(x: number, y: number): void {
  star(x + 17, y + 16, 15, GOLD);
}
function artGavel(x: number, y: number): void {
  thickLine(x + 8, y + 26, x + 26, y + 8, INK, 3);
  rect(x + 22, y + 2, 12, 8, RED);
  hline(x + 4, x + 30, y + 30, INK, 2);
}
function artBag(x: number, y: number): void {
  rect(x + 8, y + 10, 18, 20, RED);
  line(x + 12, y + 10, x + 12, y + 4, RED);
  line(x + 22, y + 10, x + 22, y + 4, RED);
  line(x + 12, y + 4, x + 22, y + 4, RED);
  text("$", x + 14, y + 16, 1, WHITE);
}
function artDrop(x: number, y: number): void {
  fillPoly(
    [
      [x + 17, y],
      [x + 28, y + 18],
      [x + 6, y + 18],
    ],
    INK
  );
  disc(x + 17, y + 20, 11, INK);
}
function artDrone(x: number, y: number): void {
  rect(x + 13, y + 12, 8, 8, INK);
  line(x + 4, y + 4, x + 13, y + 13, INK);
  line(x + 30, y + 4, x + 21, y + 13, INK);
  line(x + 4, y + 28, x + 13, y + 19, INK);
  line(x + 30, y + 28, x + 21, y + 19, INK);
  ring(x + 4, y + 4, 4, INK);
  ring(x + 30, y + 4, 4, INK);
  ring(x + 4, y + 28, 4, INK);
  ring(x + 30, y + 28, 4, INK);
}

const meds: Med[] = [
  {
    kick: "GULF OF OMAN",
    bg: BLUE,
    head: ["US DISABLES", "BLOCKADE RUNNER"],
    body: "CENTCOM: PRECISION FIRE TO STERN. PROPULSION DEAD. CREW SAFE. NO FIRE.",
    status: "CONFIRMED - REUTERS",
    art: artShip,
  },
  {
    kick: "CHINA - MARKETS",
    bg: TEAL,
    head: ["CSI 300 SOARS", "+4.2% IN A DAY"],
    body: "BEST DAY IN 2 YEARS. SHANGHAI +3.7%. STAR 50 +15%. STATE INVESTORS STEP IN.",
    status: "CONFIRMED - REUTERS",
    art: artBars,
  },
  {
    kick: "UKRAINE - BBC INTERVIEW",
    bg: RED,
    head: ["ZELENSKY WARNS", "US FOCUS KILLS"],
    body: "PATRIOT DELIVERIES DELAYED. INTERCEPTOR DEFICIT 'VERY, VERY BIG'. ~70% DRONE CLAIM.",
    status: "CONFIRMED - BBC",
    art: artShield,
  },
  {
    kick: "USA - THANKSGIVING STORM",
    bg: BLUE,
    head: ["961,000+ IN", "THE DARK"],
    body: "THANKSGIVING STORM. PA >235,000. NJ >180,000. MACY'S PARADE POSTPONED - FIRST TIME IN 100 YEARS.",
    status: "CONFIRMED - REUTERS",
    art: artCloud,
  },
  {
    kick: "NEW YORK",
    bg: RED,
    head: ["MAMDANI OUT", "IN 70 MINUTES"],
    body: "SURGERY SMOOTH. FULL RECOVERY EXPECTED. BACK AT GRACIE MANSION. BOOT 6-8 WEEKS.",
    status: "CONFIRMED - ENM NEWS",
    art: artCheck,
  },
  {
    kick: "SPORT - SKATING",
    bg: GOLD,
    head: ["MALININ 114.81", "WORLD RECORD"],
    body: "BREAKS CHEN'S 113.97 (BEIJING 2022). LEADS SATO BY 18.03 AT NHK TROPHY, TOKYO.",
    status: "CONFIRMED - REUTERS",
    art: artStar,
  },
  {
    kick: "KENYA - MOMBASA",
    bg: TEAL,
    head: ["CULT LEADER", "GUILTY: 123"],
    body: "MACKENZIE GUILTY OF MANSLAUGHTER, 123 DEATHS. 29 OTHERS GUILTY. 60 FREED.",
    status: "CONFIRMED - REUTERS",
    art: artGavel,
  },
  {
    kick: "USA - BLACK FRIDAY",
    bg: RED,
    head: ["SALES TOP $13B", "BLACK FRIDAY"],
    body: "ONLINE SALES BREAK $13B. THANKSGIVING $7.1B, A RECORD. CYBER MONDAY NEXT.",
    status: "CONFIRMED - ADOBE",
    art: artBag,
  },
  {
    kick: "OIL - MARKETS",
    bg: GOLD,
    head: ["BRENT $95.44", "AT THE CLOSE"],
    body: "TOUCHED $97.71 INTRADAY, SETTLED $95.44. WTI $83.08. FIRST WEEKLY GAIN IN A MONTH.",
    status: "CONFIRMED - REUTERS",
    art: artDrop,
  },
  {
    kick: "UKRAINE - OVERNIGHT",
    bg: BLUE,
    head: ["155 DRONES", "OVERNIGHT"],
    body: "RUSSIA FIRES 155, INCL. 83 JET SHAHEDS. 110 SHOT DOWN. 1 KILLED IN ZAPORIZHZHIA.",
    status: "CONFIRMED - KYIV POST",
    art: artDrone,
  },
];

{
  const cw = 196;
  const ch = 120;
  meds.forEach((m, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 10 + col * (cw + 6);
    const y = 332 + row * (ch + 6);
    cardFrame(x, y, cw, ch);
    kicker(x, y, cw, m.kick, m.bg);
    let hy = y + 20;
    for (const hl of m.head) {
      text(hl, x + 6, hy, 2, INK);
      hy += 15;
    }
    const bodyY = y + 20 + m.head.length * 15 + 2;
    para(m.body, x + 6, bodyY, cw - 12, 1, INK, 3);
    m.art(x + cw - 40, y + ch - 38);
    text(m.status, x + 6, y + ch - 12, 1, GREY);
  });
}

// ================================================================ BOTTOM BAND
// ---- left: ALSO ON FRIDAY (17) + DATE CHECK (7)
rect(8, 586, 12, 12, RED);
text("ALSO ON FRIDAY", 26, 588, 2, INK);
hline(8, 690, 604, INK, 1);

const also: string[] = [
  "ROCKET LAB 101ST LAUNCH - STRIX 14TH SATELLITE",
  "UN: 16 HUNGER HOTSPOTS SET TO WORSEN",
  "DARK EAGLE: US FIELDS FIRST HYPERSONIC BATTERY",
  "SOUTH SUDAN: KIIR LIFTS EMERGENCY IN 4 STATES",
  "AUSTRALIA SANCTIONS 2 MEN OVER IRGC-LINKED ATTACKS",
  "KUWAIT BLAME GAME: MARANDI POINTS AT UKRAINE - CLAIM",
  "IBIZA TANKER: HULL INSPECTION DUE. 1 DEAD, 7,000T DIESEL",
  "FRANCE: 2027 SOCIAL SECURITY BUDGET DEADLOCKED",
  "SWEDEN REFUSES TO JOIN EU BUDGET TALKS",
  "EU PARLIAMENT URGES ACTION ON TURKEY-LIBYA PACT",
  "IORA: INDIA HOSTS 25TH MINISTERS MEETING, NEW DELHI",
  "THAILAND: MARKET FIRE; HEAVY RAIN WARNING SOUTH",
  "ICE ARRESTS BOSTON MAN WHO WON $1M SCRATCH TICKET",
  "NZ-IND TEST: GILL BOWLS FIRST; BRAR DEBUTS",
  "GUKESH-SINDAROV GAME 3 ENDS IN A DRAW",
  "SANDPAPERGATE PROBE ENDS WITH NO SANCTIONS",
  "IRAQ BLOCKS 2 KURDISTAN BORDER CROSSINGS",
];
{
  const colW = 336;
  const cols: Array<Array<[number, string]>> = [[], []];
  also.forEach((item, i) => {
    cols[i < 9 ? 0 : 1].push([i + 1, item]);
  });
  cols.forEach((list, ci) => {
    const cx = 8 + ci * 344;
    let yy = 612;
    for (const [n, item] of list) {
      text(String(n) + ".", cx, yy, 2, RED);
      para(item, cx + 26, yy + 1, colW - 26, 1, INK, 3);
      yy += 26;
    }
  });
}

rect(8, 846, 12, 12, RED);
text("DATE CHECK - LEFT OUT ON PURPOSE", 26, 848, 2, INK);
hline(8, 690, 864, INK, 1);

const dateCheck: string[] = [
  "E5 PEACE TEAM + 7 AI GIGAFACTORIES - 14 NOV",
  "BRENT 'BROKE $95' - FIRST BROKE 26 NOV",
  "TRUMP INVITES PUTIN TO G20 - SAID 26 NOV",
  "KIM EXPANDS NUCLEAR ARSENAL - 26 NOV",
  "BLACK FRIDAY '$12.9B' - SEPT. FORECAST",
  "KUWAIT: 2 ITALIANS KILLED - 26 NOV",
  "EBOLA 12,021 CASES - THU 26 NOV DATA",
];
{
  const colW = 336;
  const cols: Array<string[]> = [[], []];
  dateCheck.forEach((item, i) => cols[i < 4 ? 0 : 1].push(item));
  cols.forEach((list, ci) => {
    const cx = 8 + ci * 344;
    let yy = 872;
    for (const item of list) {
      text("X", cx, yy + 1, 1, RED);
      para(item, cx + 12, yy + 1, colW - 12, 1, GREY, 3);
      yy += 22;
    }
  });
}

hline(8, 690, 972, INK, 1);
textCenter("THE WORLD IN ONE DAY - FRIDAY 27 NOVEMBER 2026", 349, 982, 1, GREY);

// ---- right sidebar: THE DAY IN NUMBERS + map + HOW SURE
{
  const sx = 698;
  const sw = 318;
  // numbers panel
  rect(sx, 586, sw, 214, DARK);
  text("THE DAY IN NUMBERS", sx + 12, 594, 2, DARKTEXT);
  hline(sx + 12, sx + sw - 12, 614, GOLDLIGHT, 1);
  const nums: Array<[string, string]> = [
    ["961,000+", "WITHOUT POWER"],
    ["65/130", "NZ SEATS"],
    ["+4.2%", "CSI 300"],
    ["114.81", "MALININ"],
    ["155", "DRONES"],
    ["$13B+", "BLACK FRIDAY"],
  ];
  let ny = 624;
  for (const [n, label] of nums) {
    text(n, sx + 12, ny, 3, GOLDLIGHT);
    text(label, sx + 12 + textW(n, 3) + 10, ny + 5, 1, DARKTEXT);
    ny += 29;
  }
}

// map panel
{
  const sx = 698;
  const sw = 318;
  const my = 806;
  rect(sx, my, sw, 156, PANEL);
  frame(sx, my, sw, 156, INK, 1);
  text("WHERE IT HAPPENED", sx + 10, my + 8, 2, INK);
  const mx = sx + 8;
  const mw = sw - 16;
  const mh = 96;
  const my0 = my + 30;
  // landmasses (stylised, equirectangular-ish)
  const land: RGB = [216, 207, 184];
  const X = (lon: number): number => Math.round(mx + ((lon + 170) / 360) * mw);
  const Y = (lat: number): number => Math.round(my0 + ((75 - lat) / 130) * mh);
  fillPoly(
    [
      [X(-168), Y(66)],
      [X(-95), Y(70)],
      [X(-60), Y(55)],
      [X(-80), Y(45)],
      [X(-100), Y(30)],
      [X(-125), Y(35)],
      [X(-165), Y(55)],
    ],
    land
  ); // North America
  fillPoly(
    [
      [X(-80), Y(10)],
      [X(-55), Y(5)],
      [X(-40), Y(-25)],
      [X(-60), Y(-50)],
      [X(-75), Y(-35)],
      [X(-82), Y(-5)],
    ],
    land
  ); // South America
  fillPoly(
    [
      [X(-10), Y(60)],
      [X(25), Y(62)],
      [X(40), Y(45)],
      [X(20), Y(38)],
      [X(-5), Y(42)],
    ],
    land
  ); // Europe
  fillPoly(
    [
      [X(-17), Y(32)],
      [X(20), Y(35)],
      [X(35), Y(30)],
      [X(50), Y(10)],
      [X(40), Y(-20)],
      [X(20), Y(-35)],
      [X(10), Y(-10)],
      [X(-10), Y(5)],
    ],
    land
  ); // Africa
  fillPoly(
    [
      [X(40), Y(65)],
      [X(90), Y(70)],
      [X(140), Y(65)],
      [X(170), Y(60)],
      [X(180), Y(40)],
      [X(160), Y(25)],
      [X(130), Y(10)],
      [X(105), Y(5)],
      [X(90), Y(20)],
      [X(60), Y(25)],
      [X(45), Y(40)],
    ],
    land
  ); // Asia
  fillPoly(
    [
      [X(113), Y(-12)],
      [X(140), Y(-12)],
      [X(153), Y(-25)],
      [X(145), Y(-38)],
      [X(125), Y(-35)],
      [X(114), Y(-22)],
    ],
    land
  ); // Australia
  const pins: Array<[number, number, string]> = [
    [30.5, 50.4, "1"], // Kyiv
    [4.35, 50.85, "2"], // Brussels
    [-74, 40.7, "3"], // New York
    [57, 24, "4"], // Gulf of Oman
    [121.5, 31.2, "5"], // Shanghai
    [139.7, 35.7, "6"], // Tokyo
    [174.8, -41.3, "7"], // Wellington
    [39.7, -4.05, "8"], // Mombasa
    [151.2, -33.9, "9"], // Sydney
    [77.2, 28.6, "10"], // New Delhi
  ];
  for (const [lon, lat, n] of pins) {
    const px0 = X(lon);
    const py0 = Y(lat);
    disc(px0, py0, 7, RED);
    ring(px0, py0, 7, WHITE);
    text(n, px0 - (n.length > 1 ? 6 : 3), py0 - 3, 1, WHITE);
  }
  text("1 KYIV 2 BRUSSELS 3 NEW YORK 4 OMAN 5 SHANGHAI", sx + 8, my + 132, 1, INK);
  text("6 TOKYO 7 WELLINGTON 8 MOMBASA 9 SYDNEY 10 DELHI", sx + 8, my + 143, 1, INK);
}

// HOW SURE legend
text("HOW SURE", 698, 972, 2, INK);
text("CONFIRMED = 2+ SOURCES. REPORTED = 1 SOURCE.", 698, 990, 1, GREY);
text("CLAIM = UNVERIFIED. ONGOING = DEVELOPING.", 698, 1000, 1, GREY);

// ================================================================ write file
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
fs.mkdirSync(outDir, { recursive: true });
writePNG(path.join(outDir, "entry.png"));
