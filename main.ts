// news-image-20261127 v2 — "The World in One Day" (full-day edition)
// Node 22, stdlib only. Draws a 1024x1024 newspaper-style image summing up
// Friday 27 November 2026, from the research briefs in research/brief.md
// and research/brief-v2.md. Deterministic: no clock, no network, no random.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const PAPER = [246, 241, 231];
const INK = [20, 20, 20];
const RED = [168, 35, 26];
const BLUE = [29, 78, 137];
const GOLD = [138, 109, 27];
const TEAL = [20, 86, 77];
const GREY = [110, 104, 92];
const LIGHT = [233, 226, 210];
const WHITE = [255, 255, 255];
const DARKBLUE = [18, 38, 66];

// ---------- canvas ----------
const px = new Uint8Array(W * H * 3);
function fill(c: number[]) {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2];
  }
}
function setPx(x: number, y: number, c: number[]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: number[]) {
  x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y));
  w = Math.floor(w); h = Math.floor(h);
  for (let yy = y; yy < y + h && yy < H; yy++)
    for (let xx = x; xx < x + w && xx < W; xx++) setPx(xx, yy, c);
}
function frame(x: number, y: number, w: number, h: number, c: number[], t = 2) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function hline(x: number, y: number, w: number, c: number[], t = 1) {
  rect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: number[], t = 1) {
  rect(x, y, t, h, c);
}
function circle(cx: number, cy: number, r: number, c: number[]) {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) setPx(cx + x, cy + y, c);
}
function ring(cx: number, cy: number, r: number, t: number, c: number[]) {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= r && d >= r - t) setPx(cx + x, cy + y, c);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[], t = 1) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    rect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]) {
  const minX = Math.max(0, Math.min(x0, x1, x2)), maxX = Math.min(W - 1, Math.max(x0, x1, x2));
  const minY = Math.max(0, Math.min(y0, y1, y2)), maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) setPx(x, y, c);
    }
}

// ---------- 5x7 bitmap font (uppercase + digits + punctuation) ----------
// Each glyph: 7 rows, 5 bits each (bit 4 = leftmost pixel).
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "-": [0, 0, 0, 0x1f, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "/": [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "€": [0x06, 0x09, 0x1e, 0x08, 0x1e, 0x09, 0x06],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "•": [0, 0x04, 0x0e, 0x0e, 0x04, 0, 0],
  "×": [0, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0],
  ">": [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  "<": [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  "~": [0, 0, 0x0a, 0x15, 0, 0, 0],
  "#": [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
};

function norm(s: string): string {
  return s
    .toUpperCase()
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[^A-Z0-9 .,;:!?\-'"()/%$€+=&•×><~#]/g, "");
}
function textW(s: string, scale: number): number {
  const t = norm(s);
  return t.length * 6 * scale - scale; // 5px glyph + 1px gap
}
function drawText(s: string, x: number, y: number, scale: number, c: number[]) {
  const t = norm(s);
  let cx = x;
  for (const ch of t) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r] & (1 << (4 - col)))
          rect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}
function drawTextC(s: string, cx: number, y: number, scale: number, c: number[]) {
  drawText(s, Math.round(cx - textW(s, scale) / 2), y, scale, c);
}
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = norm(s).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textW(test, scale) <= maxW) cur = test;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(s: string, x: number, y: number, maxW: number, scale: number, c: number[], lh?: number): number {
  const lines = wrap(s, maxW, scale);
  const step = lh ?? Math.round(9 * scale);
  lines.forEach((ln, i) => drawText(ln, x, y + i * step, scale, c));
  return y + lines.length * step;
}

// ---------- PNG encoder (stdlib zlib) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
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
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- small illustration helpers ----------
function star(cx: number, cy: number, r: number, c: number[]) {
  // 5-point star via 10 triangles
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push([cx + Math.round(rr * Math.cos(a)), cy + Math.round(rr * Math.sin(a))]);
  }
  for (let i = 0; i < 10; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % 10];
    tri(cx, cy, x1, y1, x2, y2, c);
  }
}
function checkMark(x: number, y: number, s: number, c: number[]) {
  line(x, y + Math.round(s * 0.45), x + Math.round(s * 0.35), y + s, c, Math.max(3, Math.round(s / 7)));
  line(x + Math.round(s * 0.35), y + s, x + s, y, c, Math.max(3, Math.round(s / 7)));
}
function stamp(text: string, cx: number, cy: number, scale: number, c: number[]) {
  const w = textW(text, scale) + 16 * scale;
  const h = 11 * scale;
  const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  frame(x, y, w, h, c, Math.max(2, scale));
  drawTextC(text, cx, y + 2 * scale, scale, c);
}
function kicker(text: string, x: number, y: number, c: number[]) {
  rect(x, y, textW(text, 2) + 12, 20, c);
  drawText(text, x + 6, y + 3, 2, WHITE);
}
function panel(x: number, y: number, w: number, h: number, bg: number[]) {
  rect(x, y, w, h, bg);
  frame(x, y, w, h, INK, 2);
}

// ---------- layout: full-day edition, five heroes ----------
const MX = 20; // margin

function draw() {
  fill(PAPER);

  // ----- masthead -----
  drawTextC("THE WORLD IN ONE DAY", W / 2, 26, 6, INK);
  hline(MX, 78, W - 2 * MX, INK, 2);
  drawTextC("FRIDAY, 27 NOVEMBER 2026", W / 2, 90, 3, RED);
  rect(MX, 118, W - 2 * MX, 4, INK);

  // ----- hero row 1: H1 Zelensky | H2 storm -----
  // H1
  panel(MX, 136, 482, 284, WHITE);
  kicker("UKRAINE - BBC INTERVIEW", 36, 150, RED);
  // small shield (Patriot) top-right of the panel
  rect(446, 148, 34, 30, BLUE);
  tri(446, 178, 480, 178, 463, 196, BLUE);
  star(463, 163, 8, WHITE);
  drawPara("US FOCUS ON MIDDLE EAST IS COSTING UKRAINIAN LIVES", 36, 180, 450, 3, INK, 27);
  drawPara(
    "ZELENSKY: PATRIOT DELIVERIES DELAYED AS THE US LOOKS TO THE MIDDLE EAST. INTERCEPTOR DEFICIT 'VERY, VERY BIG'.",
    36, 270, 450, 2, INK, 18,
  );
  drawPara("'VERY STRANGE' - ON THE TRUMP-PUTIN FRIENDSHIP", 36, 332, 450, 2, RED, 18);
  drawPara("~70% OF RUSSIA'S FASTEST DRONES DESTROYED - CLAIMED", 36, 376, 450, 2, GREY, 18);

  // H2
  panel(522, 136, 482, 284, WHITE);
  kicker("THANKSGIVING STORM - USA", 538, 150, BLUE);
  // dark storm cloud, top-right
  circle(946, 196, 20, DARKBLUE);
  circle(972, 186, 24, DARKBLUE);
  circle(992, 200, 15, DARKBLUE);
  rect(928, 196, 72, 14, DARKBLUE);
  line(946, 214, 940, 232, BLUE, 3);
  line(966, 214, 960, 232, BLUE, 3);
  line(986, 214, 980, 232, BLUE, 3);
  drawText("961,000+", 538, 178, 8, DARKBLUE);
  drawText("WITHOUT POWER", 538, 242, 3, INK);
  drawPara("MACY'S PARADE POSTPONED - FIRST TIME IN 100 YEARS", 538, 272, 450, 3, INK, 27);
  drawPara(
    "PA >235,000 - NJ >180,000 - MD ~156,000. 400+ FLIGHTS CANCELLED. PARADE MOVES TO SAT 28 NOV, 08:30 EST.",
    538, 332, 450, 2, INK, 18,
  );

  // ----- hero row 2: U1 EU | U2 Mamdani | U3 Brent -----
  // U1
  panel(MX, 432, 312, 220, WHITE);
  kicker("EUROPE - BRUSSELS", 32, 446, TEAL);
  drawText("15 HOURS, NO DEAL", 32, 476, 2, RED);
  drawPara("EU SUMMIT ENDS WITH NO DEAL", 32, 504, 288, 3, INK, 27);
  drawPara(
    "€1.78T BUDGET, €45B LOAN PUSHED TO DECEMBER. ONLY ADVANCE: DE COS TO LEAD ECB.",
    32, 566, 288, 2, INK, 18,
  );
  // U2
  panel(356, 432, 312, 220, WHITE);
  kicker("NEW YORK", 368, 446, RED);
  drawText("70 MIN", 368, 478, 6, TEAL);
  checkMark(608, 486, 26, TEAL);
  drawPara("MAMDANI OUT OF SURGERY", 368, 530, 288, 3, INK, 27);
  drawPara(
    "RECOVERING AT GRACIE MANSION. FULL RECOVERY EXPECTED. BOOT 6-8 WEEKS.",
    368, 592, 288, 2, INK, 18,
  );
  // U3
  panel(692, 432, 312, 220, WHITE);
  kicker("MARKETS - OIL", 704, 446, GOLD);
  drawText("$97.71", 704, 476, 7, INK);
  drawText("BRENT, FRIDAY", 704, 532, 2, GREY);
  drawPara("OIL JUMPS, $100 IN REACH", 704, 556, 288, 3, INK, 27);
  drawPara("MORNING $95.31. FIRST WEEKLY GAIN IN 4 WEEKS.", 704, 616, 288, 2, INK, 18);

  // ----- mid row: N1 drones | N2 NZ | N3 Ebola | N4 hunger -----
  const midY = 664, midH = 142;
  // N1
  panel(MX, midY, 232, midH, WHITE);
  kicker("UKRAINE", 32, midY + 12, RED);
  drawText("155", 32, midY + 38, 5, RED);
  drawText("DRONES", 32 + textW("155", 5) + 12, midY + 48, 2, INK);
  drawPara("110 SHOT DOWN. 27 SITES HIT; 1 KILLED IN ZAPORIZHZHIA.", 32, midY + 74, 208, 2, INK, 17);
  // N2
  panel(272, midY, 232, midH, WHITE);
  kicker("NEW ZEALAND", 284, midY + 12, TEAL);
  drawText("65/130", 284, midY + 38, 4, INK);
  drawPara("ONE SEAT SHORT. OPPORTUNITY PARTY (7) DECIDES.", 284, midY + 74, 208, 2, INK, 17);
  // N3
  panel(524, midY, 232, midH, WHITE);
  kicker("CONGO", 536, midY + 12, RED);
  drawText("12,021", 536, midY + 38, 4, INK);
  drawPara("EBOLA CASES PASS 12,000. 5,904 DEATHS IN CONGO.", 536, midY + 74, 208, 2, INK, 17);
  // N4
  panel(776, midY, 232, midH, WHITE);
  kicker("THE UN", 788, midY + 12, BLUE);
  drawText("16", 788, midY + 38, 5, BLUE);
  drawText("HOTSPOTS", 788 + textW("16", 5) + 12, midY + 48, 2, INK);
  drawPara("UN HUNGER HOTSPOTS. FOOD INSECURITY SET TO WORSEN.", 788, midY + 74, 208, 2, INK, 17);

  // ----- bottom strip: also today -----
  rect(MX, 820, 10, 10, RED);
  drawText("ALSO TODAY", 38, 818, 2, INK);
  hline(MX, 840, W - 2 * MX, INK, 1);
  const itemsL = [
    "KUWAIT: IRAN DENIES THE STRIKE; MARANDI BLAMES UKRAINE (CLAIMED).",
    "IBIZA TANKER: HULL INSPECTION DUE FRIDAY. 1 DEAD, 6 HURT, 17 SAVED.",
    "ROCKET LAB: 101ST LAUNCH - 14TH STRIX SATELLITE UP FROM NEW ZEALAND.",
  ];
  const itemsR = [
    "DARK EAGLE: US FIELDS ITS FIRST LONG-RANGE HYPERSONIC BATTERY.",
    "SOUTH SUDAN: KIIR LIFTS EMERGENCY IN 4 STATES BEFORE 11 FEB 2027 VOTE.",
    "SPACE: 54 ASTEROIDS PASS NEAR EARTH TODAY; NONE ON A COLLISION COURSE.",
  ];
  itemsL.forEach((it, i) => {
    const y = 852 + i * 38;
    rect(MX, y + 3, 8, 8, RED);
    drawPara(it, MX + 16, y, 444, 2, INK, 16);
  });
  itemsR.forEach((it, i) => {
    const y = 852 + i * 38;
    rect(522, y + 3, 8, 8, RED);
    drawPara(it, 538, y, 444, 2, INK, 16);
  });

  // ----- footer -----
  hline(MX, 970, W - 2 * MX, INK, 2);
  drawTextC("THE WORLD IN ONE DAY - FRIDAY 27 NOVEMBER 2026 - ALL STORIES FROM 27 NOVEMBER 2026", W / 2, 980, 2, GREY);
}

function main() {
  draw();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/entry.png`, encodePNG());
}

main();
