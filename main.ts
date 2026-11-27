// The World in One Day — Friday 27 November 2026 (v1)
// A one-page newspaper image summing up the world news of 27 November 2026.
// Drawn from scratch: pixel buffer + hand-made 5x7 bitmap font + manual PNG encoder.
// Node 22, standard library only. No network, no clock, no randomness.
// Facts come only from research/brief.md (morning coverage, cutoff 02:20 UTC).

import * as fs from "node:fs";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- colors
type RGB = [number, number, number];
const PAPER: RGB = [246, 239, 223];
const INK: RGB = [24, 24, 24];
const RED: RGB = [176, 32, 32];
const BLUE: RGB = [32, 64, 120];
const GREEN: RGB = [28, 110, 66];
const GOLD: RGB = [196, 148, 32];
const NAVY: RGB = [26, 38, 66];
const SLATE: RGB = [35, 42, 56];
const LIGHT: RGB = [248, 244, 230];
const GREY: RGB = [120, 116, 104];
const DARKGREY: RGB = [58, 63, 74];
const WHITE: RGB = [250, 250, 246];
const UKRBLUE: RGB = [43, 94, 167];
const UKRYELLOW: RGB = [242, 194, 0];
const MOON: RGB = [242, 208, 96];
const RAIN: RGB = [154, 165, 181];

// ---------------------------------------------------------------- font
// 5x7 bitmap font. Each glyph is 7 rows of 5 bits, written as "0"/"1" strings.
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
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01000", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00000", "00100", "00000", "01100", "00100", "00100", "01110"],
  j: ["00100", "00000", "01100", "00100", "00100", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "11110", "10001", "10001", "11110", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["00100", "00100", "01110", "00100", "00100", "00100", "00010"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "*": ["00000", "00100", "10101", "01110", "10101", "00100", "00000"],
};

// ---------------------------------------------------------------- canvas
const buf = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  buf[i * 3] = PAPER[0];
  buf[i * 3 + 1] = PAPER[1];
  buf[i * 3 + 2] = PAPER[2];
}
let clipX0 = 0;
let clipY0 = 0;
let clipX1 = W;
let clipY1 = H;

function setClip(x: number, y: number, w: number, h: number): void {
  clipX0 = Math.max(0, x);
  clipY0 = Math.max(0, y);
  clipX1 = Math.min(W, x + w);
  clipY1 = Math.min(H, y + h);
}
function clearClip(): void {
  clipX0 = 0;
  clipY0 = 0;
  clipX1 = W;
  clipY1 = H;
}
function px(x: number, y: number, c: RGB): void {
  if (x < clipX0 || x >= clipX1 || y < clipY0 || y >= clipY1) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) px(xx, yy, c);
  }
}
function hline(x0: number, x1: number, y: number, c: RGB): void {
  for (let x = x0; x <= x1; x++) px(x, y, c);
}
function vline(x: number, y0: number, y1: number, c: RGB): void {
  for (let y = y0; y <= y1; y++) px(x, y, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  const r = Math.floor(w / 2);
  for (;;) {
    for (let yy = y - r; yy <= y + r; yy++) {
      for (let xx = x - r; xx <= x + r; xx++) px(xx, yy, c);
    }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) {
    const dy = y - cy;
    const half = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    for (let x = cx - half; x <= cx + half; x++) px(x, y, c);
  }
}
function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = cy - ry; y <= cy + ry; y++) {
    const dy = (y - cy) / ry;
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - dy * dy)));
    for (let x = cx - half; x <= cx + half; x++) px(x, y, c);
  }
}

// ---------------------------------------------------------------- text
function glyphAdvance(scale: number): number {
  return 5 * scale + Math.max(1, Math.floor(scale / 2));
}
function textWidth(s: string, scale: number): number {
  return s.length * glyphAdvance(scale);
}
function drawGlyph(ch: string, x: number, y: number, scale: number, c: RGB): void {
  const g = FONT[ch];
  if (!g) return;
  for (let r = 0; r < 7; r++) {
    const row = g[r];
    for (let col = 0; col < 5; col++) {
      if (row[col] === "1") {
        for (let yy = 0; yy < scale; yy++) {
          for (let xx = 0; xx < scale; xx++) {
            px(x + col * scale + xx, y + r * scale + yy, c);
          }
        }
      }
    }
  }
}
function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    drawGlyph(ch, cx, y, scale, c);
    cx += glyphAdvance(scale);
  }
}
function drawTextCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

let truncations = 0;
const truncNotes: string[] = [];

function wrapText(s: string, maxW: number, scale: number): string[] {
  const adv = glyphAdvance(scale);
  const maxChars = Math.max(1, Math.floor(maxW / adv));
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  // hard-split any line still too long (should not happen with our copy)
  const out: string[] = [];
  for (const ln of lines) {
    if (ln.length <= maxChars) {
      out.push(ln);
    } else {
      for (let i = 0; i < ln.length; i += maxChars) out.push(ln.slice(i, i + maxChars));
    }
  }
  return out;
}

// Draw wrapped text into a box. Returns the y just below the last line.
// Counts a truncation when the text needs more lines than maxLines.
function drawWrapped(
  s: string,
  x: number,
  y: number,
  maxW: number,
  scale: number,
  lineH: number,
  maxLines: number,
  c: RGB,
  label: string,
): number {
  const lines = wrapText(s, maxW, scale);
  if (lines.length > maxLines) {
    truncations++;
    truncNotes.push(label + ": " + lines.length + " lines, max " + maxLines);
  }
  const n = Math.min(lines.length, maxLines);
  for (let i = 0; i < n; i++) {
    drawText(lines[i], x, y + i * lineH, scale, c);
  }
  return y + n * lineH;
}

// ---------------------------------------------------------------- PNG
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    Buffer.from(buf.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- content
const MX = 24;
const HERO_W = 312;
const HERO_GUT = 20;
function heroX(i: number): number {
  return MX + i * (HERO_W + HERO_GUT);
}
const COL_W = 232;
const COL_GUT = 16;
function colX(i: number): number {
  return MX + i * (COL_W + COL_GUT);
}

type Hero = {
  region: string;
  regionColor: RGB;
  status: string;
  statusColor: RGB;
  headline: string;
  deck: string;
};
const HEROES: Hero[] = [
  {
    region: "UKRAINE",
    regionColor: BLUE,
    status: "CONFIRMED",
    statusColor: GREEN,
    headline: "Zelensky: US focus costs Ukraine lives",
    deck: "Zelensky: Patriot delays cost lives; interceptor gap 'very, very big'.",
  },
  {
    region: "UNITED STATES",
    regionColor: RED,
    status: "CONFIRMED",
    statusColor: GREEN,
    headline: "Storm leaves 961,000+ in the dark",
    deck: "961,000+ without power; Macy's parade delayed, a first in 100 years.",
  },
  {
    region: "MARKETS",
    regionColor: BLUE,
    status: "CONFIRMED",
    statusColor: GREEN,
    headline: "Asia stocks up; oil holds above $95",
    deck: "MSCI Asia +0.6%; Tokyo inflation +2.9%, a 16-month high; Brent $95.31.",
  },
];

type Mid = { region: string; regionColor: RGB; status: string; statusColor: RGB; headline: string; deck: string };
const MIDS: Mid[] = [
  {
    region: "KUWAIT",
    regionColor: RED,
    status: "CLAIMED",
    statusColor: RED,
    headline: "Kuwait blame game; Iran denies role",
    deck: "Marandi blames Ukraine; Tehran denies role.",
  },
  {
    region: "EUROPE",
    regionColor: BLUE,
    status: "CONFIRMED",
    statusColor: GREEN,
    headline: "EU opens first AI summit in Dublin",
    deck: "No deal on 1.78T budget, 45bn Ukraine loan.",
  },
  {
    region: "SPAIN",
    regionColor: BLUE,
    status: "CONFIRMED",
    statusColor: GREEN,
    headline: "Ibiza tanker: hull check; 1 dead",
    deck: "7,000t diesel aboard; 6 hurt, 17 saved, no spill.",
  },
  {
    region: "UKRAINE",
    regionColor: BLUE,
    status: "CONFIRMED",
    statusColor: GREEN,
    headline: "Zelensky warns of grid strike threat",
    deck: "Energy sites hit; Kryvyi Rih in blackout.",
  },
  {
    region: "NEW YORK",
    regionColor: RED,
    status: "CONFIRMED",
    statusColor: GREEN,
    headline: "Mayor Mamdani has Achilles surgery",
    deck: "Boot for 6-8 weeks; will miss Saturday parade.",
  },
  {
    region: "IRAQ",
    regionColor: RED,
    status: "CONFIRMED",
    statusColor: GREEN,
    headline: "Iraq blocks Kurdistan crossings",
    deck: "Crossings shut; details unconfirmed.",
  },
];

type BriefItem = { headline: string; fact: string };
const BRIEFS: BriefItem[] = [
  { headline: "Rocket Lab launches 101st flight", fact: "14th StriX radar satellite lifts off from New Zealand." },
  { headline: "Sandpapergate probe ends, no sanctions", fact: "Cricket Australia closes inquiry with no action." },
  { headline: "2nd Test: Gill wins toss, bowls first", fact: "Brar debuts for India; Siraj benched in New Zealand." },
  { headline: "Gukesh-Sindarov Game 3 ends in draw", fact: "World title match stays level after third game." },
  { headline: "ICE arrests Boston $1m lottery winner", fact: "Man picked up after winning $1m on scratch ticket." },
  { headline: "Judge blocks FCC review of ABC", fact: "Early licence review halted by court order." },
  { headline: "Mississippi crash victims from Florida", fact: "Plane crash victims identified as one family." },
  { headline: "Social security budget stalls", fact: "2027 budget stalls in parliament." },
];

const MICROS: string[] = [
  "EU pressed over Turkey-Libya sea pact",
  "Algeria blames France in consulate row",
  "Dutch push to halt Meta Ray-Bans",
  "Sweden refuses to join EU budget talks",
  "Diana charity files for insolvency",
  "India hosts 25th IORA meeting in Delhi",
  "Russian jets enter S. Korea ADIZ",
  "China launches Earth-watch satellites",
  "54 asteroids pass Earth; none threaten",
  "Crater seen on DART-struck asteroid",
  "Escapade snaps Earth en route to Mars",
  "NASA pauses Mars science after faults",
  "Giant planet may lurk beyond Neptune",
  "Hubble's star sea near Milky Way core",
  "Chandrayaan-5 rover prototype unveiled",
  "Bangkok market fire; heavy rain alert",
];

// ---------------------------------------------------------------- scenes
function chip(x: number, y: number, label: string, bg: RGB): number {
  const s = 2;
  const w = textWidth(label, s) + 12;
  rect(x, y, w, 20, bg);
  drawText(label, x + 6, y + 3, s, WHITE);
  return w;
}

function sceneHero1(x: number, y: number): void {
  setClip(x, y, HERO_W, 100);
  rect(x, y, HERO_W, 100, NAVY);
  // stars
  const stars: [number, number][] = [
    [18, 12], [52, 30], [96, 10], [150, 22], [196, 8], [232, 26], [282, 14], [120, 40], [210, 44],
  ];
  for (const [sx, sy] of stars) rect(x + sx, y + sy, 2, 2, WHITE);
  // moon
  fillCircle(x + 258, y + 26, 13, MOON);
  // drone
  rect(x + 176, y + 34, 16, 4, [16, 20, 28]);
  line(x + 172, y + 30, x + 196, y + 30, GREY);
  line(x + 172, y + 42, x + 196, y + 42, GREY);
  // Patriot launcher: base + four angled tubes
  rect(x + 28, y + 72, 96, 16, DARKGREY);
  rect(x + 20, y + 84, 112, 6, [30, 32, 38]);
  thickLine(x + 40, y + 72, x + 66, y + 26, 5, [138, 143, 152]);
  thickLine(x + 58, y + 72, x + 84, y + 26, 5, [138, 143, 152]);
  thickLine(x + 76, y + 72, x + 102, y + 26, 5, [138, 143, 152]);
  thickLine(x + 94, y + 72, x + 120, y + 26, 5, [138, 143, 152]);
  // Ukraine flag band at the bottom
  rect(x, y + 88, HERO_W, 6, UKRBLUE);
  rect(x, y + 94, HERO_W, 6, UKRYELLOW);
  drawText("PATRIOT", x + 8, y + 8, 1, WHITE);
  clearClip();
}

function sceneHero2(x: number, y: number): void {
  setClip(x, y, HERO_W, 100);
  rect(x, y, HERO_W, 100, SLATE);
  // clouds
  fillCircle(x + 60, y + 18, 22, [23, 29, 41]);
  fillCircle(x + 100, y + 10, 26, [23, 29, 41]);
  fillCircle(x + 150, y + 20, 20, [23, 29, 41]);
  // rain: deterministic diagonals
  for (let i = 0; i < 42; i++) {
    const rx = (i * 53) % HERO_W;
    const ry = (i * 37) % 100;
    line(x + rx, y + ry, x + rx - 6, y + ry + 10, RAIN);
  }
  // parade balloon
  fillEllipse(x + 156, y + 48, 56, 27, [232, 226, 210]);
  rect(x + 104, y + 42, 8, 12, RED);
  rect(x + 200, y + 42, 8, 12, RED);
  line(x + 140, y + 74, x + 148, y + 88, [232, 226, 210]);
  line(x + 172, y + 74, x + 164, y + 88, [232, 226, 210]);
  rect(x + 140, y + 88, 24, 10, [122, 84, 52]);
  // lightning bolt
  thickLine(x + 272, y + 8, x + 258, y + 30, 3, MOON);
  thickLine(x + 258, y + 30, x + 268, y + 30, 3, MOON);
  thickLine(x + 268, y + 30, x + 250, y + 56, 3, MOON);
  // houses in the dark, a few lit windows
  rect(x, y + 92, 70, 8, [16, 20, 28]);
  rect(x + 84, y + 90, 60, 10, [16, 20, 28]);
  rect(x + 240, y + 92, 72, 8, [16, 20, 28]);
  rect(x + 12, y + 94, 4, 4, MOON);
  rect(x + 96, y + 92, 4, 4, MOON);
  rect(x + 252, y + 94, 4, 4, MOON);
  drawText("THANKSGIVING", x + 8, y + 6, 1, WHITE);
  clearClip();
}

function sceneHero3(x: number, y: number): void {
  setClip(x, y, HERO_W, 100);
  rect(x, y, HERO_W, 100, LIGHT);
  rect(x, y, HERO_W, 100, INK); // frame drawn as border below via inner fill
  rect(x + 1, y + 1, HERO_W - 2, 98, LIGHT);
  // labels
  drawText("MSCI +0.6%", x + 10, y + 8, 2, GREEN);
  drawText("BRENT $95.31", x + 168, y + 8, 2, RED);
  // grid
  for (let gy = y + 30; gy <= y + 86; gy += 14) hline(x + 10, x + HERO_W - 10, gy, [216, 210, 192]);
  for (let gx = x + 30; gx <= x + HERO_W - 10; gx += 40) vline(gx, y + 30, y + 86, [216, 210, 192]);
  // axes
  vline(x + 28, y + 28, y + 88, INK);
  hline(x + 28, x + HERO_W - 8, y + 88, INK);
  // Brent level (red dashed)
  for (let dx = x + 30; dx < x + HERO_W - 10; dx += 10) hline(dx, dx + 5, y + 52, RED);
  // Asia stocks line (green, rising)
  thickLine(x + 34, y + 80, x + 92, y + 64, 3, GREEN);
  thickLine(x + 92, y + 64, x + 150, y + 68, 3, GREEN);
  thickLine(x + 150, y + 68, x + 212, y + 42, 3, GREEN);
  thickLine(x + 212, y + 42, x + 284, y + 30, 3, GREEN);
  drawText("TOKYO CPI +2.9%", x + 10, y + 90, 1, INK);
  clearClip();
}

// ---------------------------------------------------------------- layout
function divider(y: number): void {
  hline(MX, W - MX - 1, y, INK);
  hline(MX, W - MX - 1, y + 2, INK);
}

function drawHero(i: number): void {
  const h = HEROES[i];
  const x = heroX(i);
  if (i === 0) sceneHero1(x, 124);
  if (i === 1) sceneHero2(x, 124);
  if (i === 2) sceneHero3(x, 124);
  let cx = x;
  cx += chip(cx, 230, h.region, h.regionColor) + 8;
  chip(cx, 230, h.status, h.statusColor);
  drawWrapped(h.headline, x, 256, HERO_W, 4, 32, 3, INK, "hero" + (i + 1) + " headline");
  drawWrapped(h.deck, x, 356, HERO_W, 2, 17, 3, INK, "hero" + (i + 1) + " deck");
}

function drawMid(i: number): void {
  const m = MIDS[i];
  const col = i % 3;
  const row = Math.floor(i / 3);
  const x = heroX(col);
  const y = row === 0 ? 423 : 543;
  let cx = x;
  cx += chip(cx, y, m.region, m.regionColor) + 8;
  chip(cx, y, m.status, m.statusColor);
  const hy = y + 26;
  const dy = drawWrapped(m.headline, x, hy, HERO_W, 3, 24, 2, INK, "mid" + (i + 1) + " headline");
  drawWrapped(m.deck, x, dy + 4, HERO_W, 2, 17, 2, INK, "mid" + (i + 1) + " deck");
}

function drawBrief(i: number): void {
  const b = BRIEFS[i];
  const col = i % 4;
  const row = Math.floor(i / 4);
  const x = colX(col);
  const y = row === 0 ? 687 : 747;
  const dy = drawWrapped(b.headline, x, y, COL_W, 2, 17, 2, INK, "brief" + (i + 1) + " headline");
  drawWrapped(b.fact, x, dy + 3, COL_W, 1, 9, 2, INK, "brief" + (i + 1) + " fact");
}

function drawMicro(i: number): void {
  const col = i % 4;
  const row = Math.floor(i / 4);
  const x = colX(col);
  const y = 835 + row * 19;
  drawWrapped(MICROS[i], x, y, COL_W, 1, 9, 1, INK, "micro" + (i + 1));
}

function drawHonesty(y0: number): void {
  const x0 = MX;
  const w = W - 2 * MX;
  const half = Math.floor(w / 2);
  rect(x0, y0, w, 80, INK);
  rect(x0 + 1, y0 + 1, w - 2, 78, PAPER);
  vline(x0 + half, y0 + 1, y0 + 78, INK);
  // left: claimed
  rect(x0 + 6, y0 + 6, textWidth("CLAIMED - NOT YET CONFIRMED", 2) + 12, 20, RED);
  drawText("CLAIMED - NOT YET CONFIRMED", x0 + 12, y0 + 9, 2, WHITE);
  drawWrapped(
    "Zelensky: ~70% of Russia's fastest drones downed.",
    x0 + 6,
    y0 + 30,
    half - 12,
    2,
    17,
    2,
    INK,
    "claimed 1",
  );
  drawWrapped("Marandi blames Ukraine for Kuwait strike.", x0 + 6, y0 + 64, half - 12, 2, 17, 1, INK, "claimed 2");
  // right: confirmed
  const rx = x0 + half + 6;
  rect(rx, y0 + 6, textWidth("CONFIRMED - AS REPORTED", 2) + 12, 20, GREEN);
  drawText("CONFIRMED - AS REPORTED", rx + 6, y0 + 9, 2, WHITE);
  drawWrapped(
    "961,000+ without power; parade put off to Saturday.",
    rx,
    y0 + 30,
    half - 12,
    2,
    17,
    2,
    INK,
    "confirmed 1",
  );
  drawWrapped("Brent $95.31; Tokyo inflation +2.9%.", rx, y0 + 64, half - 12, 2, 17, 1, INK, "confirmed 2");
}

function draw(): number {
  // masthead
  drawTextCentered("THE WORLD IN ONE DAY", W / 2, 10, 7, INK);
  drawTextCentered("Friday 27 November 2026", W / 2, 64, 4, RED);
  drawTextCentered(
    "33 stories | Europe | Americas | Middle East | Asia | Science",
    W / 2,
    96,
    2,
    INK,
  );
  divider(116);

  // heroes
  for (let i = 0; i < 3; i++) drawHero(i);
  divider(415);

  // mids
  for (let i = 0; i < 6; i++) drawMid(i);
  divider(663);

  // in brief
  drawText("IN BRIEF", MX, 669, 2, INK);
  for (let i = 0; i < 8; i++) drawBrief(i);
  divider(811);

  // also today
  drawText("ALSO TODAY", MX, 817, 2, INK);
  for (let i = 0; i < 16; i++) drawMicro(i);

  // honesty box
  drawHonesty(919);

  // footer
  drawText(
    "Sources: BBC, Reuters, AP, Fox News, Consilium, Bloomberg, People, Rocket Lab, NASA NeoWs, finwire.io, dailyfoxnews.com.",
    MX,
    1003,
    1,
    INK,
  );
  drawText(
    "Events first reported 27 Nov 2026 unless dated. Drawn by program.",
    MX,
    1012,
    1,
    INK,
  );
  return 1021;
}

// ---------------------------------------------------------------- main
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
const endY = draw();
const png = encodePNG();
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outDir + "/entry.png", png);
if (endY > H) {
  console.log("OVERFLOW: end y=" + endY + " > " + H);
  process.exit(1);
}
if (truncations > 0) {
  console.log("TRUNCATIONS: " + truncations);
  for (const n of truncNotes) console.log("  - " + n);
  process.exit(1);
}
console.log("OK entry.png " + png.length + " bytes 1024x1024 no truncations");
