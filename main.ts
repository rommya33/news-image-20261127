// The World in One Day — v9
// make.fun news-image-20261127: sum up Friday 27 November 2026 in one image.
// 41 stories, 6 regions. Focused skeleton + thick 5x7 bitmap font.
// Heroes: Hormuz / Pacific Archer (+ giant CLAIM banner), NZ 65/130, Wall St +5.6%.
// Node 22 stdlib only. Deterministic: no network, no clock, no randomness.
// Writes one 1024x1024 PNG to $MAKEFUN_OUTPUT_DIR or /output/entry.png.
import * as fs from 'node:fs';
import * as zlib from 'node:zlib';
import * as path from 'node:path';

// ---------------------------------------------------------------------------
// 5x7 bitmap font (classic public-domain 5x7 font; one byte per column,
// bit 0 = top row). Only the glyphs we use: ASCII 32..95, uppercase input.
// ---------------------------------------------------------------------------
const FONT: { [ch: string]: number[] } = {
  ' ': [0x00, 0x00, 0x00, 0x00, 0x00],
  '!': [0x00, 0x00, 0x5f, 0x00, 0x00],
  '"': [0x00, 0x07, 0x00, 0x07, 0x00],
  '#': [0x14, 0x7f, 0x14, 0x7f, 0x14],
  '$': [0x24, 0x2a, 0x7f, 0x2a, 0x12],
  '%': [0x23, 0x13, 0x08, 0x64, 0x62],
  '&': [0x36, 0x49, 0x55, 0x22, 0x50],
  "'": [0x00, 0x05, 0x03, 0x00, 0x00],
  '(': [0x00, 0x1c, 0x22, 0x41, 0x00],
  ')': [0x00, 0x41, 0x22, 0x1c, 0x00],
  '*': [0x14, 0x08, 0x3e, 0x08, 0x14],
  '+': [0x08, 0x08, 0x3e, 0x08, 0x08],
  ',': [0x00, 0x50, 0x30, 0x00, 0x00],
  '-': [0x08, 0x08, 0x08, 0x08, 0x08],
  '.': [0x00, 0x60, 0x60, 0x00, 0x00],
  '/': [0x20, 0x10, 0x08, 0x04, 0x02],
  '0': [0x3e, 0x51, 0x49, 0x45, 0x3e],
  '1': [0x00, 0x42, 0x7f, 0x40, 0x00],
  '2': [0x42, 0x61, 0x51, 0x49, 0x46],
  '3': [0x21, 0x41, 0x45, 0x4b, 0x31],
  '4': [0x18, 0x14, 0x12, 0x7f, 0x10],
  '5': [0x27, 0x45, 0x45, 0x45, 0x39],
  '6': [0x3c, 0x4a, 0x49, 0x49, 0x30],
  '7': [0x01, 0x71, 0x09, 0x05, 0x03],
  '8': [0x36, 0x49, 0x49, 0x49, 0x36],
  '9': [0x06, 0x49, 0x49, 0x29, 0x1e],
  ':': [0x00, 0x36, 0x36, 0x00, 0x00],
  ';': [0x00, 0x56, 0x36, 0x00, 0x00],
  '<': [0x08, 0x14, 0x22, 0x41, 0x00],
  '=': [0x14, 0x14, 0x14, 0x14, 0x14],
  '>': [0x00, 0x41, 0x22, 0x14, 0x08],
  '?': [0x02, 0x01, 0x51, 0x09, 0x06],
  '@': [0x32, 0x49, 0x79, 0x41, 0x3e],
  'A': [0x7e, 0x11, 0x11, 0x11, 0x7e],
  'B': [0x7f, 0x49, 0x49, 0x49, 0x36],
  'C': [0x3e, 0x41, 0x41, 0x41, 0x22],
  'D': [0x7f, 0x41, 0x41, 0x22, 0x1c],
  'E': [0x7f, 0x49, 0x49, 0x49, 0x41],
  'F': [0x7f, 0x09, 0x09, 0x09, 0x01],
  'G': [0x3e, 0x41, 0x49, 0x49, 0x7a],
  'H': [0x7f, 0x08, 0x08, 0x08, 0x7f],
  'I': [0x00, 0x41, 0x7f, 0x41, 0x00],
  'J': [0x20, 0x40, 0x41, 0x3f, 0x01],
  'K': [0x7f, 0x08, 0x14, 0x22, 0x41],
  'L': [0x7f, 0x40, 0x40, 0x40, 0x40],
  'M': [0x7f, 0x02, 0x0c, 0x02, 0x7f],
  'N': [0x7f, 0x04, 0x08, 0x10, 0x7f],
  'O': [0x3e, 0x41, 0x41, 0x41, 0x3e],
  'P': [0x7f, 0x09, 0x09, 0x09, 0x06],
  'Q': [0x3e, 0x41, 0x51, 0x61, 0x5e],
  'R': [0x7f, 0x09, 0x19, 0x29, 0x46],
  'S': [0x46, 0x49, 0x49, 0x49, 0x31],
  'T': [0x01, 0x01, 0x7f, 0x01, 0x01],
  'U': [0x3f, 0x40, 0x40, 0x40, 0x3f],
  'V': [0x1f, 0x20, 0x40, 0x20, 0x1f],
  'W': [0x3f, 0x40, 0x38, 0x40, 0x3f],
  'X': [0x63, 0x14, 0x08, 0x14, 0x63],
  'Y': [0x07, 0x08, 0x70, 0x08, 0x07],
  'Z': [0x61, 0x51, 0x49, 0x45, 0x43],
  '[': [0x00, 0x7f, 0x41, 0x41, 0x00],
  '\\': [0x02, 0x04, 0x08, 0x10, 0x20],
  ']': [0x00, 0x41, 0x41, 0x7f, 0x00],
  '^': [0x04, 0x02, 0x01, 0x02, 0x04],
  '_': [0x40, 0x40, 0x40, 0x40, 0x40],
};

// ---------------------------------------------------------------------------
// Image buffer + drawing primitives (RGB, 1024x1024)
// ---------------------------------------------------------------------------
const W = 1024;
const H = 1024;
const img = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const PAPER: RGB = [247, 242, 227];
const INK: RGB = [26, 26, 26];
const WHITE: RGB = [255, 255, 255];
const RED: RGB = [185, 28, 28];
const RED_DARK: RGB = [140, 20, 20];
const BLUE: RGB = [30, 77, 140];
const BLUE_DARK: RGB = [24, 52, 96];
const GREEN: RGB = [31, 107, 58];
const GREEN_DARK: RGB = [22, 80, 42];
const GREY: RGB = [58, 58, 58];
const GREY_LT: RGB = [120, 120, 120];
const GOLD: RGB = [232, 184, 0];
const SKY: RGB = [191, 217, 232];
const SEA: RGB = [31, 95, 139];
const SEA_DARK: RGB = [20, 70, 105];
const TEAL: RGB = [15, 118, 110];
const ORANGE: RGB = [194, 65, 12];
const BROWN: RGB = [146, 64, 14];
const PURPLE: RGB = [107, 33, 168];
const YELLOW: RGB = [250, 204, 21];
const CREAM_DK: RGB = [232, 224, 200];

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) px(xx, yy, c);
  }
}

function hline(x: number, y: number, w: number, c: RGB): void {
  for (let xx = x; xx < x + w; xx++) px(xx, y, c);
}

function vline(x: number, y: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) px(x, yy, c);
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
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}

function thickLine(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  for (let d = 0; d < t; d++) line(x0 + d, y0, x1 + d, y1, c);
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = -r; yy <= r; yy++) {
    for (let xx = -r; xx <= r; xx++) {
      if (xx * xx + yy * yy <= r * r) px(cx + xx, cy + yy, c);
    }
  }
}

function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

function poly(points: number[][], c: RGB): void {
  // filled polygon via scanline fill
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        const t = (y - a[1]) / (b[1] - a[1]);
        xs.push(a[0] + t * (b[0] - a[0]));
      }
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) px(x, y, c);
    }
  }
}

function star(cx: number, cy: number, r: number, c: RGB): void {
  // 5-point star
  const pts: number[][] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 2) + (i * Math.PI) / 5;
    pts.push([cx + rad * Math.cos(a), cy - rad * Math.sin(a)]);
  }
  poly(pts, c);
}

// --- bitmap text ---
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawChar(ch: string, x: number, y: number, scale: number, c: RGB): void {
  const g = FONT[ch] || FONT['?'];
  for (let col = 0; col < 5; col++) {
    const bits = g[col];
    for (let row = 0; row < 7; row++) {
      if (bits & (1 << row)) {
        rect(x + col * scale, y + row * scale, scale, scale, c);
      }
    }
  }
}

function text(s: string, x: number, y: number, scale: number, c: RGB): number {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    drawChar(ch, cx, y, scale, c);
    cx += 6 * scale;
  }
  return cx - x;
}

function textCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  const w = textWidth(s.toUpperCase(), scale);
  text(s, cx - Math.floor(w / 2), y, scale, c);
}

function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.toUpperCase().split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur === '' ? w : cur + ' ' + w;
    if (textWidth(test, scale) <= maxW) {
      cur = test;
    } else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

function drawWrapped(s: string, x: number, y: number, maxW: number, scale: number, c: RGB, lh: number): number {
  const lines = wrap(s, maxW, scale);
  let yy = y;
  for (const ln of lines) {
    text(ln, x, yy, scale, c);
    yy += lh;
  }
  return yy;
}

function card(x: number, y: number, w: number, h: number, border: RGB): void {
  rect(x, y, w, h, WHITE);
  hline(x, y, w, border);
  hline(x, y + h - 1, w, border);
  vline(x, y, h, border);
  vline(x + w - 1, y, h, border);
}

function headerBar(x: number, y: number, w: number, c: RGB, label: string, scale: number): void {
  rect(x, y, w, 24, c);
  textCentered(label, x + Math.floor(w / 2), y + 5, scale, WHITE);
}

function statusChip(x: number, y: number, label: string, c: RGB): void {
  const w = textWidth(label, 1) + 10;
  rect(x, y, w, 12, c);
  text(label, x + 5, y + 3, 1, WHITE);
}

// ---------------------------------------------------------------------------
// Story data (region tags drive the pill counts)
// ---------------------------------------------------------------------------
type Region = 'EUROPE' | 'AMERICAS' | 'ASIA-PACIFIC' | 'MIDDLE EAST' | 'AFRICA' | 'WORLD';
const REGION_COLOR: { [k in Region]: RGB } = {
  'EUROPE': BLUE,
  'AMERICAS': RED,
  'ASIA-PACIFIC': TEAL,
  'MIDDLE EAST': ORANGE,
  'AFRICA': BROWN,
  'WORLD': PURPLE,
};

interface AlsoItem { t: string; r: Region; }
const ALSO: AlsoItem[] = [
  { t: 'MAMDANI: SURGERY DONE IN 70 MIN, HOME NOW.', r: 'AMERICAS' },
  { t: '155 DRONES: RUSSIA FIRES 155; 110 SHOT DOWN.', r: 'EUROPE' },
  { t: 'KENYA: CULT LEADER GUILTY OF 123 DEATHS.', r: 'AFRICA' },
  { t: 'BLACK FRIDAY: ONLINE SALES CROSS $13B.', r: 'AMERICAS' },
  { t: 'DWP OFFLINE: UK WELFARE SITES DOWN IN CYBER HIT.', r: 'EUROPE' },
  { t: 'ZIRCON SUB: PUTIN COMMISSIONS THE PERM.', r: 'EUROPE' },
  { t: 'BOGOR: SEARCH ENDS FOR 14 TRAPPED MINERS.', r: 'ASIA-PACIFIC' },
  { t: 'OPENAI VS APPLE: OPENAI COUNTERSUES OVER SECRETS.', r: 'AMERICAS' },
  { t: 'OCTOPUS HACKED: 30,000 USERS AND MERCHANTS HIT.', r: 'ASIA-PACIFIC' },
  { t: 'BRAZIL: JOBLESS RATE 5.1%, A RECORD LOW.', r: 'AMERICAS' },
  { t: 'CANADA: TOP COURT UPHOLDS QUEBEC\'S BILL 21.', r: 'AMERICAS' },
  { t: 'GERMANY: BUNDESTAG PASSES 556BN EURO BUDGET.', r: 'EUROPE' },
  { t: 'UGANDA: AFRICA\'S FIRST MRNA EBOLA VACCINE TRIAL.', r: 'AFRICA' },
  { t: 'MEXICO: FORMAL COMPLAINT OVER DEA TIP LINE.', r: 'AMERICAS' },
  { t: 'KYIV: OFFERS A BLACK SEA CEASEFIRE FOR GRAIN.', r: 'EUROPE' },
  { t: 'GAZA: STRIKE KILLS 2 MSF STAFF AT A CLINIC.', r: 'MIDDLE EAST' },
  { t: 'INDIA: PARLIAMENT TO GROW 50%, TO 850 SEATS.', r: 'ASIA-PACIFIC' },
  { t: 'AFLW: NORTH MELBOURNE BEAT MELBOURNE 44-18.', r: 'ASIA-PACIFIC' },
  { t: 'NORSE ATLANTIC FILES FOR BANKRUPTCY.', r: 'EUROPE' },
  { t: 'CLOUD ONE: HACKERS BREACHED USAF CLOUD PLATFORM.', r: 'AMERICAS' },
  { t: 'UN: 16 HUNGER HOTSPOTS SET TO WORSEN.', r: 'WORLD' },
  { t: 'AUSTRALIA SANCTIONS 2 MEN OVER IRGC ATTACKS.', r: 'ASIA-PACIFIC' },
  { t: 'KUWAIT: IRAN ADVISER BLAMES UKRAINE (CLAIMED).', r: 'MIDDLE EAST' },
  { t: 'IBIZA: HULL INSPECTION DUE FRIDAY FOR MED EMRE.', r: 'EUROPE' },
  { t: 'NZ-IND 2ND TEST: GILL WINS TOSS, BRAR DEBUTS.', r: 'ASIA-PACIFIC' },
  { t: 'ENGLAND BEAT AUSTRALIA BY 7 WICKETS, 3RD T20I.', r: 'EUROPE' },
  { t: 'INDIA THRASH MALAYSIA 6-2, WOMEN\'S HOCKEY SEMI.', r: 'ASIA-PACIFIC' },
  { t: 'ANTONELLI TOPS FIRST PRACTICE AT QATAR GP.', r: 'EUROPE' },
  { t: 'SINGAPORE: NVIDIA AI SERVER HALT NOT CONFIRMED.', r: 'ASIA-PACIFIC' },
  { t: 'ASE: NO CANCELLATIONS; PACKAGING TOPS $4BN.', r: 'ASIA-PACIFIC' },
];

// Story count: 3 heroes (Hormuz = 2 stories) + 2 big mids + 5 mids + 30 ALSO = 41
const REGION_COUNT: { [k in Region]: number } = {
  'EUROPE': 11, 'AMERICAS': 10, 'ASIA-PACIFIC': 12, 'MIDDLE EAST': 5, 'AFRICA': 2, 'WORLD': 1,
};
const TOTAL_STORIES = 41;

// ---------------------------------------------------------------------------
// Illustrations
// ---------------------------------------------------------------------------
function drawTankerScene(x: number, y: number, w: number, h: number): void {
  // sky
  rect(x, y, w, Math.floor(h * 0.42), SKY);
  // sun with rays
  const sx = x + w - 34;
  const sy = y + 18;
  circle(sx, sy, 12, GOLD);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    line(Math.round(sx + 15 * Math.cos(a)), Math.round(sy + 15 * Math.sin(a)),
      Math.round(sx + 20 * Math.cos(a)), Math.round(sy + 20 * Math.sin(a)), GOLD);
  }
  // clouds
  circle(x + 52, y + 14, 9, WHITE);
  circle(x + 62, y + 12, 11, WHITE);
  circle(x + 72, y + 15, 8, WHITE);
  circle(x + 200, y + 22, 7, WHITE);
  circle(x + 208, y + 20, 9, WHITE);
  // plane with contrail
  const px0 = x + 24;
  const py0 = y + 34;
  line(px0 - 26, py0 + 4, px0, py0, WHITE);
  line(px0 - 26, py0 + 6, px0, py0 + 2, WHITE);
  poly([[px0, py0 - 4], [px0 + 22, py0 + 2], [px0 + 4, py0 + 4]], INK);
  poly([[px0 + 2, py0 - 8], [px0 + 10, py0 + 1], [px0 + 2, py0 + 1]], INK);
  poly([[px0 + 16, py0 + 2], [px0 + 22, py0 + 2], [px0 + 18, py0 + 7]], INK);
  // birds
  line(x + 150, y + 16, x + 154, y + 12, INK);
  line(x + 154, y + 12, x + 158, y + 16, INK);
  line(x + 168, y + 24, x + 172, y + 20, INK);
  line(x + 172, y + 20, x + 176, y + 24, INK);
  // sea
  const seaY = y + Math.floor(h * 0.42);
  rect(x, seaY, w, h - Math.floor(h * 0.42), SEA);
  rect(x, seaY, w, h - Math.floor(h * 0.42), SEA_DARK);
  for (let wy = seaY + 6; wy < y + h - 4; wy += 12) {
    for (let wx = x + 4; wx < x + w - 8; wx += 26) {
      hline(wx, wy, 14, [120, 180, 210]);
    }
  }
  // mine with spikes (left of tanker)
  const mx = x + 26;
  const my = seaY + 26;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    line(Math.round(mx + 7 * Math.cos(a)), Math.round(my + 7 * Math.sin(a)),
      Math.round(mx + 13 * Math.cos(a)), Math.round(my + 13 * Math.sin(a)), INK);
  }
  circle(mx, my, 8, INK);
  circle(mx - 2, my - 2, 2, [90, 90, 90]);
  // tanker hull
  const hx = x + 62;
  const hy = seaY + 8;
  const hw = w - 84;
  poly([[hx, hy + 6], [hx + hw - 26, hy + 6], [hx + hw, hy + 22], [hx + 8, hy + 22]], INK);
  rect(hx + 6, hy + 22, hw - 14, 5, RED);
  // containers
  const contColors: RGB[] = [[214, 69, 65], [232, 126, 32], [15, 118, 110], [31, 107, 58], [232, 184, 0]];
  let cxp = hx + 12;
  for (let i = 0; i < 5; i++) {
    const cw = 26;
    rect(cxp, hy - 14, cw, 20, contColors[i % contColors.length]);
    vline(cxp + 6, hy - 14, 20, [0, 0, 0]);
    vline(cxp + 13, hy - 14, 20, [0, 0, 0]);
    vline(cxp + 20, hy - 14, 20, [0, 0, 0]);
    cxp += cw + 3;
  }
  // bridge tower + funnel
  rect(hx + hw - 52, hy - 34, 22, 40, WHITE);
  for (let wy = hy - 30; wy < hy - 6; wy += 8) rect(hx + hw - 50, wy, 18, 4, BLUE_DARK);
  rect(hx + hw - 26, hy - 28, 12, 34, RED);
  rect(hx + hw - 28, hy - 32, 16, 4, INK);
  // flag on stern
  line(hx + 4, hy + 6, hx + 4, hy - 12, INK);
  poly([[hx + 4, hy - 12], [hx + 16, hy - 9], [hx + 4, hy - 6]], RED);
}

function drawSeatChart(x: number, y: number, w: number, h: number): void {
  // parliament hemicycle: 130 dots, blue 65 left, red 65 right
  const cx = x + Math.floor(w / 2);
  const cy = y + h - 8;
  const arcs = [
    { r: 34, n: 20 },
    { r: 52, n: 30 },
    { r: 70, n: 38 },
    { r: 88, n: 42 },
  ];
  let idx = 0;
  for (const arc of arcs) {
    for (let i = 0; i < arc.n; i++) {
      const a = Math.PI - (i / (arc.n - 1)) * Math.PI; // left (PI) to right (0)
      const dx = Math.round(cx + arc.r * Math.cos(a));
      const dy = Math.round(cy - arc.r * Math.sin(a) * 0.82);
      const col = idx < 65 ? BLUE : RED;
      circle(dx, dy, 4, col);
      idx++;
    }
  }
  // centre podium
  rect(cx - 16, cy - 26, 32, 22, INK);
  rect(cx - 13, cy - 23, 26, 4, GOLD);
}

function drawCandles(x: number, y: number, w: number, h: number): void {
  // grid
  for (let gy = y + 8; gy < y + h; gy += 18) {
    for (let gx = x; gx < x + w; gx += 6) hline(gx, gy, 3, [210, 210, 200]);
  }
  const candles = [
    { o: 62, c: 58, up: false }, { o: 58, c: 64, up: true }, { o: 64, c: 60, up: false },
    { o: 60, c: 70, up: true }, { o: 70, c: 66, up: false }, { o: 66, c: 76, up: true },
    { o: 76, c: 72, up: false }, { o: 72, c: 84, up: true }, { o: 84, c: 80, up: false },
    { o: 80, c: 94, up: true },
  ];
  const n = candles.length;
  const cw = Math.floor((w - 16) / n);
  const top = y + 6;
  const bot = y + h - 8;
  for (let i = 0; i < n; i++) {
    const c = candles[i];
    const cx0 = x + 8 + i * cw + 2;
    const bw = cw - 5;
    const yo = top + Math.floor((100 - c.o) * (bot - top) / 100);
    const yc = top + Math.floor((100 - c.c) * (bot - top) / 100);
    const hi = Math.min(yo, yc) - 6;
    const lo = Math.max(yo, yc) + 6;
    vline(cx0 + Math.floor(bw / 2), hi, lo - hi, INK);
    rect(cx0, Math.min(yo, yc), bw, Math.max(4, Math.abs(yc - yo)), c.up ? GREEN : RED);
  }
  // up arrow
  line(x + w - 14, y + 22, x + w - 6, y + 12, GREEN);
  line(x + w - 6, y + 12, x + w - 6, y + 22, GREEN);
  line(x + w - 6, y + 12, x + w - 16, y + 12, GREEN);
}

function drawShield(x: number, y: number, w: number, h: number): void {
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2) - 4;
  // shield: blue top half, yellow bottom half
  poly([[cx - 34, cy - 44], [cx + 34, cy - 44], [cx + 34, cy + 6], [cx, cy + 48], [cx - 34, cy + 6]], BLUE);
  poly([[cx - 34, cy + 2], [cx + 34, cy + 2], [cx + 34, cy + 6], [cx, cy + 48], [cx - 34, cy + 6]], GOLD);
  // outline
  line(cx - 34, cy - 44, cx + 34, cy - 44, INK);
  line(cx + 34, cy - 44, cx + 34, cy + 6, INK);
  line(cx + 34, cy + 6, cx, cy + 48, INK);
  line(cx, cy + 48, cx - 34, cy + 6, INK);
  line(cx - 34, cy + 6, cx - 34, cy - 44, INK);
  // trident (white)
  thickLine(cx, cy - 30, cx, cy + 26, 3, WHITE);
  thickLine(cx - 16, cy - 30, cx - 16, cy - 2, 3, WHITE);
  thickLine(cx + 16, cy - 30, cx + 16, cy - 2, 3, WHITE);
  line(cx - 16, cy - 2, cx, cy + 14, WHITE);
  line(cx + 16, cy - 2, cx, cy + 14, WHITE);
  circle(cx - 16, cy - 32, 3, WHITE);
  circle(cx, cy - 32, 3, WHITE);
  circle(cx + 16, cy - 32, 3, WHITE);
  // small stars around
  star(x + 12, y + 14, 4, GOLD);
  star(x + w - 12, y + 20, 4, GOLD);
  star(x + w - 16, y + h - 16, 4, GOLD);
}

function drawStorm(x: number, y: number, w: number, h: number): void {
  // rain background lines
  for (let i = 0; i < 12; i++) {
    const rx = x + 8 + i * 12;
    line(rx, y + 58, rx - 5, y + 74, [120, 180, 210]);
  }
  // power pole (leaning)
  const px0 = x + w - 34;
  line(px0, y + 40, px0 - 6, y + h - 6, BROWN);
  line(px0 - 12, y + 48, px0 + 12, y + 44, BROWN);
  line(px0 - 10, y + 58, px0 + 10, y + 55, BROWN);
  // sagging wire
  line(x + 10, y + 46, px0 - 12, y + 48, INK);
  line(px0 + 12, y + 44, x + w - 6, y + 52, INK);
  // house silhouette
  poly([[x + 8, y + h - 22], [x + 8, y + h - 44], [x + 30, y + h - 56], [x + 52, y + h - 44], [x + 52, y + h - 22]], INK);
  rect(x + 24, y + h - 32, 12, 10, GOLD);
  // cloud
  circle(x + 52, y + 26, 20, GREY);
  circle(x + 76, y + 20, 24, GREY);
  circle(x + 100, y + 28, 18, GREY);
  rect(x + 34, y + 26, 82, 16, GREY);
  // lightning bolt
  poly([[x + 66, y + 40], [x + 80, y + 40], [x + 72, y + 58], [x + 84, y + 58], [x + 62, y + 88], [x + 70, y + 62], [x + 60, y + 62]], YELLOW);
}

function drawEUStars(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, BLUE);
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 - Math.PI / 2;
    star(Math.round(cx + 20 * Math.cos(a)), Math.round(cy + 20 * Math.sin(a)), 4, GOLD);
  }
  circle(cx, cy, 5, GOLD);
}

function drawBarrel(x: number, y: number, w: number, h: number): void {
  const bx = x + Math.floor(w / 2) - 16;
  const by = y + 6;
  // barrel body
  rect(bx, by, 32, 44, INK);
  rect(bx + 2, by + 2, 28, 40, [45, 45, 45]);
  hline(bx, by + 10, 32, [90, 90, 90]);
  hline(bx, by + 32, 32, [90, 90, 90]);
  rect(bx + 6, by + 14, 6, 14, [90, 90, 90]);
  // red down arrow
  poly([[x + w - 34, y + 8], [x + w - 18, y + 8], [x + w - 26, y + 26]], RED);
  rect(x + w - 30, y + 24, 8, 22, RED);
  // small flame
  poly([[x + 8, y + h - 8], [x + 14, y + h - 22], [x + 20, y + h - 8]], ORANGE);
  poly([[x + 11, y + h - 8], [x + 14, y + h - 16], [x + 17, y + h - 8]], YELLOW);
}

function drawCSILine(x: number, y: number, w: number, h: number): void {
  // grid
  for (let gy = y + 8; gy < y + h; gy += 12) {
    for (let gx = x; gx < x + w; gx += 6) hline(gx, gy, 3, [210, 210, 200]);
  }
  // axes
  vline(x + 6, y + 4, h - 10, INK);
  hline(x + 6, y + h - 6, w - 12, INK);
  // rising line with steps
  const pts: number[][] = [
    [x + 10, y + h - 14], [x + 30, y + h - 20], [x + 48, y + h - 16],
    [x + 66, y + h - 28], [x + 84, y + h - 24], [x + 104, y + h - 40],
    [x + 124, y + h - 34], [x + 146, y + h - 52], [x + 168, y + h - 46],
    [x + 184, y + h - 62],
  ];
  for (let i = 0; i + 1 < pts.length; i++) {
    thickLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 3, GREEN);
  }
  for (const p of pts) circle(p[0], p[1], 3, GREEN_DARK);
  // arrowhead
  poly([[x + 184, y + h - 62], [x + 172, y + h - 60], [x + 182, y + h - 48]], GREEN);
  // small bars at bottom
  for (let i = 0; i < 6; i++) {
    rect(x + 14 + i * 28, y + h - 6 - (4 + i * 3), 12, 4 + i * 3, [120, 200, 140]);
  }
}

function drawSkater(x: number, y: number, w: number, h: number): void {
  // ice
  rect(x, y + h - 12, w, 12, [200, 225, 240]);
  hline(x, y + h - 12, w, [150, 190, 215]);
  // skater figure (stick figure with blade)
  const cx = x + Math.floor(w / 2);
  const cy = y + 22;
  circle(cx, cy, 7, INK); // head
  circle(cx + 2, cy - 2, 2, WHITE); // hair highlight
  line(cx, cy + 7, cx - 4, cy + 26, INK); // torso
  line(cx - 4, cy + 26, cx - 22, cy + 44, INK); // back leg
  line(cx - 4, cy + 26, cx + 16, cy + 38, INK); // front leg extended
  line(cx + 16, cy + 38, cx + 30, cy + 40, INK); // blade line
  hline(cx + 26, cy + 42, 14, [120, 120, 120]); // skate blade
  hline(cx - 26, cy + 46, 12, [120, 120, 120]);
  line(cx - 2, cy + 12, cx - 20, cy + 4, INK); // back arm
  line(cx - 2, cy + 12, cx + 16, cy + 2, INK); // front arm
  // motion lines
  line(x + 14, y + 30, x + 26, y + 30, [150, 190, 215]);
  line(x + 10, y + 38, x + 24, y + 38, [150, 190, 215]);
  // gold star (record)
  star(x + w - 16, y + 12, 6, GOLD);
  circle(x + w - 16, y + 12, 2, RED);
}

function drawRocket(x: number, y: number, w: number, h: number): void {
  // stars
  star(x + 12, y + 10, 4, GOLD);
  star(x + w - 14, y + 16, 4, GOLD);
  star(x + w - 22, y + h - 12, 3, GOLD);
  star(x + 16, y + h - 18, 3, GOLD);
  // flame
  poly([[x + Math.floor(w / 2) - 8, y + h - 22], [x + Math.floor(w / 2) + 8, y + h - 22], [x + Math.floor(w / 2), y + h - 4]], ORANGE);
  poly([[x + Math.floor(w / 2) - 4, y + h - 22], [x + Math.floor(w / 2) + 4, y + h - 22], [x + Math.floor(w / 2), y + h - 10]], YELLOW);
  // fins
  poly([[x + Math.floor(w / 2) - 12, y + h - 34], [x + Math.floor(w / 2) - 24, y + h - 18], [x + Math.floor(w / 2) - 12, y + h - 20]], RED);
  poly([[x + Math.floor(w / 2) + 12, y + h - 34], [x + Math.floor(w / 2) + 24, y + h - 18], [x + Math.floor(w / 2) + 12, y + h - 20]], RED);
  // body
  const bx = x + Math.floor(w / 2) - 12;
  rect(bx, y + 8, 24, 42, WHITE);
  hline(bx, y + 8, 24, INK);
  hline(bx, y + 50, 24, INK);
  vline(bx, y + 8, 42, INK);
  vline(bx + 24, y + 8, 42, INK);
  // nose cone
  poly([[bx, y + 8], [bx + 24, y + 8], [bx + 12, y - 6]], RED);
  // window
  circle(bx + 12, y + 24, 5, SKY);
  ring(bx + 12, y + 24, 5, INK);
  // stripes
  rect(bx, y + 36, 24, 4, BLUE);
  // "101" badge
  circle(x + w - 22, y + h - 26, 10, RED);
  text('101', x + w - 34, y + h - 29, 1, WHITE);
}

// ---------------------------------------------------------------------------
// Page background (cream + subtle dot texture for richness)
// ---------------------------------------------------------------------------
for (let i = 0; i < W * H; i++) {
  img[i * 3] = PAPER[0]; img[i * 3 + 1] = PAPER[1]; img[i * 3 + 2] = PAPER[2];
}
for (let yy = 4; yy < H; yy += 9) {
  for (let xx = 4; xx < W; xx += 9) {
    px(xx, yy, CREAM_DK);
  }
}

// ---------------------------------------------------------------------------
// Masthead
// ---------------------------------------------------------------------------
textCentered('THE WORLD IN ONE DAY', 512, 10, 4, INK);
rect(12, 44, 1000, 3, RED);
text('FRIDAY, 27 NOVEMBER 2026', 12, 54, 2, INK);
const rightTag = TOTAL_STORIES + ' STORIES - 6 REGIONS';
text(rightTag, 1012 - textWidth(rightTag, 2), 54, 2, RED);

// Region pills (computed from REGION_COUNT)
{
  const order: Region[] = ['EUROPE', 'AMERICAS', 'ASIA-PACIFIC', 'MIDDLE EAST', 'AFRICA', 'WORLD'];
  let totalW = 0;
  const widths: number[] = [];
  for (const r of order) {
    const label = r + ' ' + REGION_COUNT[r];
    const wdt = textWidth(label, 1) + 18;
    widths.push(wdt);
    totalW += wdt;
  }
  totalW += 8 * (order.length - 1);
  let px0 = 512 - Math.floor(totalW / 2);
  const py = 76;
  for (let i = 0; i < order.length; i++) {
    const r = order[i];
    const label = r + ' ' + REGION_COUNT[r];
    rect(px0, py, widths[i], 20, REGION_COLOR[r]);
    text(label, px0 + 9, py + 7, 1, WHITE);
    px0 += widths[i] + 8;
  }
}

// Headline
textCentered('HORMUZ: ONE SHIP DISABLED, ONE CLAIM UNVERIFIED', 512, 106, 2, INK);
hline(12, 128, 1000, INK);

// ---------------------------------------------------------------------------
// Heroes (3 cards, y 134..404)
// ---------------------------------------------------------------------------
const HERO_Y = 134;
const HERO_H = 270;
const HERO_W = 326;
const HERO_X = [12, 348, 684];

// Hero 1 — Hormuz
{
  const x = HERO_X[0];
  card(x, HERO_Y, HERO_W, HERO_H, INK);
  headerBar(x, HERO_Y, HERO_W, RED, 'HORMUZ ON EDGE', 2);
  drawTankerScene(x + 4, HERO_Y + 28, HERO_W - 8, 118);
  textCentered('PACIFIC ARCHER DISABLED', x + Math.floor(HERO_W / 2), HERO_Y + 152, 2, INK);
  textCentered('US: SHIP DISABLED IN GULF OF OMAN', x + Math.floor(HERO_W / 2), HERO_Y + 172, 1, INK);
  textCentered('IRGC CLAIM: A TANKER HIT ITS MINES', x + Math.floor(HERO_W / 2), HERO_Y + 184, 1, RED_DARK);
  drawWrapped('IRGC SAYS A TANKER EXPLODED AFTER HITTING NAVAL MINES FRIDAY MORNING. NO SHIP NAMED.',
    x + 10, HERO_Y + 198, HERO_W - 20, 1, INK, 11);
  rect(x + 8, HERO_Y + 232, HERO_W - 16, 20, RED);
  textCentered('CLAIM - NOT VERIFIED', x + Math.floor(HERO_W / 2), HERO_Y + 237, 2, WHITE);
  statusChip(x + 10, HERO_Y + 256, 'CLAIM', RED);
  text('FARS - ANADOLU', x + 62, HERO_Y + 259, 1, GREY);
}

// Hero 2 — NZ
{
  const x = HERO_X[1];
  card(x, HERO_Y, HERO_W, HERO_H, INK);
  headerBar(x, HERO_Y, HERO_W, BLUE, 'ONE SEAT SHORT', 2);
  drawSeatChart(x + 4, HERO_Y + 30, HERO_W - 8, 128);
  textCentered('NZ DEADLOCKED 65-130', x + Math.floor(HERO_W / 2), HERO_Y + 164, 2, INK);
  drawWrapped('COALITION ONE SEAT SHORT OF A MAJORITY. THE OPPORTUNITY PARTY, WITH 7 SEATS, IS NOW THE DECIDER. TALKS TO FORM A GOVERNMENT BEGIN.',
    x + 10, HERO_Y + 186, HERO_W - 20, 1, INK, 11);
  textCentered('BLUE 65 - RED 65', x + Math.floor(HERO_W / 2), HERO_Y + 224, 1, BLUE);
  statusChip(x + 10, HERO_Y + 244, 'OFFICIAL', BLUE);
  text('ELECTORAL COMMISSION', x + 74, HERO_Y + 247, 1, GREY);
}

// Hero 3 — Wall St
{
  const x = HERO_X[2];
  card(x, HERO_Y, HERO_W, HERO_H, INK);
  headerBar(x, HERO_Y, HERO_W, GREEN, "WALL ST'S BEST WEEK", 2);
  drawCandles(x + 4, HERO_Y + 30, HERO_W - 8, 128);
  textCentered('S&P +5.6% IN A WEEK', x + Math.floor(HERO_W / 2), HERO_Y + 164, 2, INK);
  drawWrapped('S&P +1.60% FRI - NASDAQ +2.31%. BEST WEEK SINCE APRIL 2025. AI AND CHIP STOCKS LEAD THE REBOUND AFTER LAST WEEK\'S SELL-OFF.',
    x + 10, HERO_Y + 186, HERO_W - 20, 1, INK, 11);
  textCentered('DOW +1.18% - BEST SINCE OCT 2022', x + Math.floor(HERO_W / 2), HERO_Y + 224, 1, GREEN_DARK);
  statusChip(x + 10, HERO_Y + 244, 'CONFIRMED', GREEN);
  text('AP - REUTERS', x + 84, HERO_Y + 247, 1, GREY);
}

// ---------------------------------------------------------------------------
// Big mids (2 cards, y 412..566)
// ---------------------------------------------------------------------------
const BM_Y = 412;
const BM_H = 154;
const BM_W = 495;
const BM_X = [12, 517];

// Zelensky
{
  const x = BM_X[0];
  card(x, BM_Y, BM_W, BM_H, INK);
  headerBar(x, BM_Y, BM_W, BLUE_DARK, 'PATRIOT DELAYED', 2);
  drawShield(x + 8, BM_Y + 30, 130, 116);
  drawWrapped('ZELENSKY TELLS THE BBC THE US IS FOCUSED ON THE MIDDLE EAST WHILE PATRIOT DELIVERIES LAG. THE INTERCEPTOR DEFICIT IS "VERY, VERY BIG". HE CLAIMS ABOUT 70% OF RUSSIA\'S FASTEST DRONES ARE DESTROYED.',
    x + 150, BM_Y + 34, BM_W - 164, 1, INK, 12);
  statusChip(x + 150, BM_Y + 128, 'CLAIMED', [146, 90, 0]);
  text('BBC', x + 214, BM_Y + 131, 1, GREY);
}

// Storm
{
  const x = BM_X[1];
  card(x, BM_Y, BM_W, BM_H, INK);
  headerBar(x, BM_Y, BM_W, GREY, '961,000+ IN THE DARK', 2);
  drawStorm(x + 8, BM_Y + 30, 130, 116);
  drawWrapped('THANKSGIVING STORM KNOCKS OUT POWER FOR 961,000+ IN THE US NORTHEAST. NEW JERSEY EMERGENCY. 400+ FLIGHTS CANCELLED. MACY\'S PARADE MOVES TO SATURDAY - THE FIRST WEATHER POSTPONEMENT IN 100 YEARS.',
    x + 150, BM_Y + 34, BM_W - 164, 1, INK, 12);
  statusChip(x + 150, BM_Y + 128, 'CONFIRMED', GREEN);
  text('AP - POWEROUTAGE.US', x + 228, BM_Y + 131, 1, GREY);
}

// ---------------------------------------------------------------------------
// Mids (5 cards, y 574..728)
// ---------------------------------------------------------------------------
const MID_Y = 574;
const MID_H = 154;
const MID_W = 192;
const MID_X = [12, 214, 416, 618, 820];

function midCard(x: number, titleLines: string[], body: string, chip: string, chipColor: RGB, source: string, drawIllo: (ix: number, iy: number, iw: number, ih: number) => void): void {
  card(x, MID_Y, MID_W, MID_H, INK);
  drawIllo(x + 4, MID_Y + 4, MID_W - 8, 54);
  let ty = MID_Y + 64;
  for (const ln of titleLines) {
    textCentered(ln, x + Math.floor(MID_W / 2), ty, 2, INK);
    ty += 15;
  }
  drawWrapped(body, x + 8, ty + 2, MID_W - 16, 1, INK, 11);
  statusChip(x + 8, MID_Y + MID_H - 16, chip, chipColor);
  text(source, x + 8 + textWidth(chip, 1) + 18, MID_Y + MID_H - 13, 1, GREY);
}

// EU
midCard(MID_X[0], ['15 HOURS,', 'NO DEAL'],
  'EU BUDGET SUMMIT ENDS WITHOUT A DEAL IN BRUSSELS. EURO 1.78T FOR 2028-34. ONLY ADVANCE: DE COS TO LEAD THE ECB.',
  'CONFIRMED', GREEN, 'REUTERS',
  (ix, iy, iw, ih) => drawEUStars(ix, iy, iw, ih));

// Brent
midCard(MID_X[1], ['OIL: $95.44', 'CLOSE'],
  'BRENT TOUCHED $97.71 IN THE MORNING, CLOSED $95.44. WTI $83.08. FIRST WEEKLY GAIN IN A MONTH.',
  'CONFIRMED', GREEN, 'REUTERS',
  (ix, iy, iw, ih) => drawBarrel(ix, iy, iw, ih));

// CSI
midCard(MID_X[2], ['CHINA STOCKS', '+4.2%'],
  'CSI 300 JUMPS 4.2%. BEST DAY SINCE OCT 2024. CHIPS +19%. BEIJING BACKS STATE INVESTORS.',
  'CONFIRMED', GREEN, 'REUTERS',
  (ix, iy, iw, ih) => drawCSILine(ix, iy, iw, ih));

// Malinin
midCard(MID_X[3], ['MALININ 114.81'],
  'ILIA MALININ BREAKS CHEN\'S 113.97 IN THE NHK TROPHY SHORT PROGRAM IN TOKYO. LEADS SATO BY 18.03.',
  'CONFIRMED', GREEN, 'REUTERS - AP',
  (ix, iy, iw, ih) => drawSkater(ix, iy, iw, ih));

// Rocket Lab
midCard(MID_X[4], ['ROCKET LAB:', '101ST LAUNCH'],
  'ELECTRON LAUNCHES 14TH STRIX RADAR SATELLITE FROM NEW ZEALAND. 101ST FLIGHT, 20TH IN 2026.',
  'CONFIRMED', GREEN, 'ROCKET LAB',
  (ix, iy, iw, ih) => drawRocket(ix, iy, iw, ih));

// ---------------------------------------------------------------------------
// ALSO TODAY (3 columns x 10 rows, y 736..896)
// ---------------------------------------------------------------------------
const AT_Y = 736;
text('ALSO TODAY', 12, AT_Y, 2, INK);
hline(12, AT_Y + 18, 1000, RED);
{
  const colX = [12, 348, 684];
  const colW = 326;
  for (let i = 0; i < ALSO.length; i++) {
    const col = Math.floor(i / 10);
    const row = i % 10;
    const it = ALSO[i];
    const y = AT_Y + 26 + row * 16;
    rect(colX[col], y + 1, 7, 7, REGION_COLOR[it.r]);
    text(it.t, colX[col] + 12, y, 1, INK);
  }
}

// ---------------------------------------------------------------------------
// DATE CHECK + HOW SURE + footer
// ---------------------------------------------------------------------------
const DC_Y = 922;
hline(12, DC_Y, 1000, INK);
text('DATE CHECK - NOT FRIDAY:', 12, DC_Y + 8, 1, RED);
drawWrapped('KUWAIT DRONE STRIKE (THU) - IBIZA TANKER (25-26 NOV) - DEPARDIEU RULING (THU) - HONG KONG FIRE ANNIVERSARY (THU) - TRUMP-G20 + KIM (THU) - AI GIGAFACTORIES (14 NOV) - EBOLA DATA (THU) - SYNAGOGUE PLOT ARRESTS (THU) - MALI 300 RUSSIANS (24 NOV) - SPACEX $18BN GIFT (WED-THU) - REAL MADRID-PSV (WED) - DAVIS CUP QF (THU)',
  12, DC_Y + 20, 1000, 1, INK, 11);
text('HOW SURE:', 12, DC_Y + 46, 1, RED);
text('CONFIRMED = 2+ SOURCES - OFFICIAL = GOVERNMENT OR PRIMARY SOURCE - REPORTED = NOT YET CONFIRMED - CLAIM = UNVERIFIED, TREAT WITH CARE.',
  82, DC_Y + 46, 1, INK);
hline(12, DC_Y + 60, 1000, INK);
textCentered('ALL STORIES FRIDAY 27 NOV 2026 (UTC) UNLESS MARKED - SOURCES: REUTERS - AP - BBC - AFP - CENTCOM - GOV.UK - IBGE - AND MORE',
  512, DC_Y + 68, 1, GREY);

// ---------------------------------------------------------------------------
// PNG encode (filter 0, zlib level 9) + write
// ---------------------------------------------------------------------------
const crcTable: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter: None
  raw.set(img.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type RGB
ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const idat = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', idat),
  chunk('IEND', Buffer.alloc(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'entry.png'), png);
