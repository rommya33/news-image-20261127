// news-image-20261127 v4 — "The World in One Day" (focus edition)
// Node 22, stdlib only. Draws a 1024x1024 newspaper-style image summing up
// Friday 27 November 2026, from research/brief.md, brief-v2.md, brief-v3.md.
// Focus framework (3 big heroes, 5 mid cards, tight ALSO TODAY strip) with
// smooth vector-stroke type, per-card status labels + sources, and a DATE
// CHECK footer. Deterministic: no clock, no network, no random.
// Rendered at 3x and box-downsampled for antialiased edges.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const SS = 3;
const W3 = W * SS;
const H3 = H * SS;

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

// ---------- hi-res canvas (3x) ----------
const hi = new Uint8Array(W3 * H3 * 3);
function fill(c: number[]) {
  for (let i = 0; i < W3 * H3; i++) {
    hi[i * 3] = c[0]; hi[i * 3 + 1] = c[1]; hi[i * 3 + 2] = c[2];
  }
}
function rect(x: number, y: number, w: number, h: number, c: number[]) {
  const x0 = Math.max(0, Math.floor(x * SS));
  const y0 = Math.max(0, Math.floor(y * SS));
  const x1 = Math.min(W3, Math.floor((x + w) * SS));
  const y1 = Math.min(H3, Math.floor((y + h) * SS));
  for (let yy = y0; yy < y1; yy++) {
    let base = (yy * W3 + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      hi[base] = c[0]; hi[base + 1] = c[1]; hi[base + 2] = c[2];
      base += 3;
    }
  }
}
function frame(x: number, y: number, w: number, h: number, c: number[], t = 2) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function hline(x: number, y: number, w: number, c: number[], t = 1) {
  rect(x, y, w, t, c);
}
function circle(cx: number, cy: number, r: number, c: number[]) {
  const x0 = Math.max(0, Math.floor((cx - r) * SS));
  const y0 = Math.max(0, Math.floor((cy - r) * SS));
  const x1 = Math.min(W3, Math.ceil((cx + r) * SS));
  const y1 = Math.min(H3, Math.ceil((cy + r) * SS));
  const ccx = cx * SS, ccy = cy * SS, rr = r * SS;
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) {
      const dx = xx + 0.5 - ccx, dy = yy + 0.5 - ccy;
      if (dx * dx + dy * dy <= rr * rr) {
        const i = (yy * W3 + xx) * 3;
        hi[i] = c[0]; hi[i + 1] = c[1]; hi[i + 2] = c[2];
      }
    }
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[], t = 1) {
  const X0 = Math.round(x0 * SS), Y0 = Math.round(y0 * SS);
  const X1 = Math.round(x1 * SS), Y1 = Math.round(y1 * SS);
  const t3 = Math.max(1, Math.round(t * SS));
  const half = Math.floor(t3 / 2);
  const dx = Math.abs(X1 - X0), dy = -Math.abs(Y1 - Y0);
  const sx = X0 < X1 ? 1 : -1, sy = Y0 < Y1 ? 1 : -1;
  let err = dx + dy, x = X0, y = Y0;
  for (;;) {
    const hx0 = Math.max(0, x - half), hy0 = Math.max(0, y - half);
    const hx1 = Math.min(W3, hx0 + t3), hy1 = Math.min(H3, hy0 + t3);
    for (let yy = hy0; yy < hy1; yy++) {
      let base = (yy * W3 + hx0) * 3;
      for (let xx = hx0; xx < hx1; xx++) {
        hi[base] = c[0]; hi[base + 1] = c[1]; hi[base + 2] = c[2];
        base += 3;
      }
    }
    if (x === X1 && y === Y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]) {
  const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2) * SS));
  const maxX = Math.min(W3 - 1, Math.ceil(Math.max(x0, x1, x2) * SS));
  const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2) * SS));
  const maxY = Math.min(H3 - 1, Math.ceil(Math.max(y0, y1, y2) * SS));
  const X0 = x0 * SS, Y0 = y0 * SS, X1 = x1 * SS, Y1 = y1 * SS, X2 = x2 * SS, Y2 = y2 * SS;
  const d = (Y1 - Y2) * (X0 - X2) + (X2 - X1) * (Y0 - Y2);
  if (d === 0) return;
  for (let yy = minY; yy <= maxY; yy++)
    for (let xx = minX; xx <= maxX; xx++) {
      const a = ((Y1 - Y2) * (xx - X2) + (X2 - X1) * (yy - Y2)) / d;
      const b = ((Y2 - Y0) * (xx - X2) + (X0 - X2) * (yy - Y2)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) {
        const i = (yy * W3 + xx) * 3;
        hi[i] = c[0]; hi[i + 1] = c[1]; hi[i + 2] = c[2];
      }
    }
}

// ---------- vector stroke font (5x7 grid, polylines) ----------
// Each glyph: list of strokes; each stroke: "x,y x,y ..." with x in 0..4, y in 0..6.
const FONT: Record<string, string[]> = {
  A: ["0,6 2,0 4,6", "1,3 3,3"],
  B: ["0,0 0,6", "0,0 3,0 4,1 4,2 3,3 0,3", "0,3 3,3 4,4 4,5 3,6 0,6"],
  C: ["4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5"],
  D: ["0,0 0,6", "0,0 3,0 4,1 4,5 3,6 0,6"],
  E: ["4,0 0,0 0,6 4,6", "0,3 3,3"],
  F: ["0,0 0,6", "0,0 4,0", "0,3 3,3"],
  G: ["4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3 2,3"],
  H: ["0,0 0,6", "4,0 4,6", "0,3 4,3"],
  I: ["0,0 4,0", "2,0 2,6", "0,6 4,6"],
  J: ["0,0 4,0", "2,0 2,5 1,6 0,4"],
  K: ["0,0 0,6", "4,0 0,3 4,6"],
  L: ["0,0 0,6 4,6"],
  M: ["0,6 0,0 2,3 4,0 4,6"],
  N: ["0,6 0,0 4,6 4,0"],
  O: ["1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0"],
  P: ["0,0 0,6", "0,0 3,0 4,1 4,2 3,3 0,3"],
  Q: ["1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0", "2,4 4,6"],
  R: ["0,0 0,6", "0,0 3,0 4,1 4,2 3,3 0,3", "2,3 4,6"],
  S: ["4,1 3,0 1,0 0,1 0,2 1,3 3,3 4,4 4,5 3,6 1,6 0,5"],
  T: ["0,0 4,0", "2,0 2,6"],
  U: ["0,0 0,5 1,6 3,6 4,5 4,0"],
  V: ["0,0 2,6 4,0"],
  W: ["0,0 1,6 2,3 3,6 4,0"],
  X: ["0,0 4,6", "4,0 0,6"],
  Y: ["0,0 2,3 4,0", "2,3 2,6"],
  Z: ["0,0 4,0 0,6 4,6"],
  "0": ["1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0", "1,2 3,4"],
  "1": ["1,1 2,0 2,6", "0,6 4,6"],
  "2": ["0,1 1,0 3,0 4,1 4,2 0,6 4,6"],
  "3": ["0,1 1,0 3,0 4,1 4,2 3,3 4,4 4,5 3,6 1,6 0,5"],
  "4": ["0,0 0,4 4,4", "3,0 3,6"],
  "5": ["4,0 0,0 0,3 3,3 4,4 4,5 3,6 1,6 0,5"],
  "6": ["3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,4 3,3 1,3 0,4"],
  "7": ["0,0 4,0 2,6"],
  "8": ["1,0 3,0 4,1 3,2 1,2 0,1 1,0", "1,3 3,3 4,4 4,5 3,6 1,6 0,5 0,4 1,3"],
  "9": ["1,3 3,3 4,4 4,5 3,6 1,6 0,5 0,2 1,0 3,0 4,1 4,3"],
  " ": [],
  ".": ["2,5 2,6"],
  ",": ["2,4 2,5 1,6"],
  ":": ["2,1 2,2", "2,4 2,5"],
  ";": ["2,1 2,2", "2,4 2,5 1,6"],
  "!": ["2,0 2,4", "2,5 2,6"],
  "?": ["1,1 2,0 3,0 4,1 4,2 3,3 2,3", "2,5 2,6"],
  "-": ["0,3 4,3"],
  "'": ["2,0 1,2"],
  '"': ["1,0 1,2", "3,0 3,2"],
  "(": ["3,0 2,1 1,3 2,5 3,6"],
  ")": ["1,0 2,1 3,3 2,5 1,6"],
  "/": ["4,0 0,6"],
  "%": ["1,0 1,1", "3,5 3,6", "4,0 0,6"],
  $: ["2,0 2,6", "0,2 1,1 3,1 4,2 3,3 1,3 0,4 0,5 1,6 3,6 4,5"],
  "€": ["4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5", "0,2 2,2", "0,4 2,4"],
  "+": ["2,1 2,5", "0,3 4,3"],
  "=": ["0,2 4,2", "0,4 4,4"],
  "&": ["4,0 0,6", "0,1 1,0 3,0 4,1 3,2 1,3 0,4 0,5 1,6 3,6"],
  "•": ["2,2 2,4"],
  "×": ["0,1 4,5", "4,1 0,5"],
  ">": ["1,0 3,3 1,6"],
  "<": ["3,0 1,3 3,6"],
  "~": ["0,3 1,2 2,3 3,4 4,3"],
  "#": ["1,0 1,6", "3,0 3,6", "0,2 4,2", "0,4 4,4"],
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
  return t.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: number[]) {
  const t = norm(s);
  const lw = scale * 0.3; // logical stroke width
  let cx = x;
  for (const ch of t) {
    const glyph = FONT[ch] ?? FONT["?"];
    for (const stroke of glyph) {
      const pts = stroke.split(" ").map((p) => {
        const [gx, gy] = p.split(",").map(Number);
        return [cx + gx * scale, y + gy * scale] as [number, number];
      });
      for (let i = 0; i + 1 < pts.length; i++)
        line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, lw);
      if (pts.length === 1)
        rect(pts[0][0] - lw / 2, pts[0][1] - lw / 2, lw, lw, c);
    }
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
  // box-downsample 3x -> 1x
  const out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const i = ((y * SS + sy) * W3 + (x * SS + sx)) * 3;
          r += hi[i]; g += hi[i + 1]; b += hi[i + 2];
        }
      const o = (y * W + x) * 3;
      out[o] = Math.round(r / 9); out[o + 1] = Math.round(g / 9); out[o + 2] = Math.round(b / 9);
    }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(out.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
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
function kicker(text: string, x: number, y: number, c: number[]) {
  rect(x, y, textW(text, 2) + 12, 20, c);
  drawText(text, x + 6, y + 3, 2, WHITE);
}
function panel(x: number, y: number, w: number, h: number, bg: number[]) {
  rect(x, y, w, h, bg);
  frame(x, y, w, h, INK, 2);
}
function seatBar(x: number, y: number, w: number, h: number) {
  const filled = Math.round(w * 65 / 130);
  rect(x, y, filled, h, TEAL);
  rect(x + filled, y, w - filled, h, LIGHT);
  const tx = x + Math.round(w * 66 / 130);
  rect(tx - 1, y - 2, 2, h + 4, RED);
  frame(x, y, w, h, INK, 1);
}

// ---------- layout: focus edition, 3 heroes ----------
const MX = 20;

function draw() {
  fill(PAPER);

  // ----- masthead -----
  drawTextC("THE WORLD IN ONE DAY", W / 2, 16, 6, INK);
  drawTextC("FRIDAY, 27 NOVEMBER 2026", W / 2, 66, 3, RED);
  hline(MX, 92, W - 2 * MX, INK, 2);
  drawTextC(
    "EUROPE 3•AMERICAS 5•ASIA 1•MIDEAST 1•AFRICA 2•PACIFIC 2•SPACE 1•SPORT 1",
    W / 2, 98, 2, INK,
  );
  hline(MX, 120, W - 2 * MX, INK, 2);

  // ----- hero row: 3 heroes, y 132-424 -----
  // H1 — Zelensky
  panel(MX, 132, 322, 292, WHITE);
  kicker("UKRAINE - BBC", 32, 146, RED);
  rect(296, 146, 28, 22, BLUE);
  tri(296, 168, 324, 168, 310, 182, BLUE);
  star(310, 157, 7, WHITE);
  drawPara("US FOCUS ON MIDDLE EAST IS COSTING UKRAINIAN LIVES", 32, 176, 298, 3, INK, 27);
  drawPara("PATRIOT DELIVERIES DELAYED. 70% OF FASTEST DRONES DOWN - CLAIMED.", 32, 292, 298, 2, INK, 18);
  drawPara("'VERY STRANGE' - ON THE TRUMP-PUTIN FRIENDSHIP", 32, 354, 298, 2, RED, 18);
  drawText("CONFIRMED - SOURCE: BBC", 32, 398, 2, GREY);

  // H2 — storm
  panel(352, 132, 322, 292, WHITE);
  kicker("THANKSGIVING STORM - USA", 364, 146, BLUE);
  drawText("961,000+", 364, 172, 5, DARKBLUE);
  circle(628, 192, 10, DARKBLUE);
  circle(644, 184, 13, DARKBLUE);
  circle(660, 194, 8, DARKBLUE);
  rect(620, 192, 44, 8, DARKBLUE);
  line(632, 202, 628, 216, BLUE, 2);
  line(646, 202, 642, 216, BLUE, 2);
  line(658, 202, 654, 216, BLUE, 2);
  drawText("WITHOUT POWER", 364, 214, 3, INK);
  drawPara("MACY'S PARADE POSTPONED - FIRST IN 100 YEARS", 364, 244, 298, 3, INK, 27);
  drawText("PA >235,000 - NJ >180,000", 364, 360, 2, INK);
  drawText("400+ FLIGHTS CANCELLED", 364, 384, 2, INK);
  drawText("CONFIRMED - REUTERS", 364, 404, 2, GREY);

  // H3 — Wall Street
  panel(684, 132, 320, 292, WHITE);
  kicker("MARKETS - WALL STREET", 696, 146, GOLD);
  drawText("+5.6%", 696, 176, 8, INK);
  line(944, 216, 988, 184, TEAL, 3);
  line(988, 184, 974, 188, TEAL, 3);
  line(988, 184, 986, 198, TEAL, 3);
  drawPara("BEST WEEK IN 19 MONTHS", 696, 240, 296, 3, INK, 27);
  drawPara("S&P +1.60% FRIDAY. NASDAQ +2.31%. DOW +1.18%.", 696, 302, 296, 2, INK, 18);
  drawText("AI STOCKS LEAD THE REBOUND", 696, 364, 2, INK);
  drawText("CONFIRMED - SOURCE: AP", 696, 398, 2, GREY);

  // ----- mid row: 5 cards, y 436-628 -----
  const midY = 436, midH = 192;
  const midX = [20, 218, 416, 614, 812];
  // M1 — EU no-deal
  panel(midX[0], midY, 190, midH, WHITE);
  kicker("EUROPE", midX[0] + 12, 448, TEAL);
  drawPara("15 HOURS, NO DEAL", midX[0] + 12, 474, 166, 3, RED, 27);
  drawPara("€1.78T BUDGET, €45B LOAN TO DECEMBER.", midX[0] + 12, 534, 166, 2, INK, 18);
  drawText("CONFIRMED", midX[0] + 12, 594, 2, TEAL);
  drawText("SRC: XINHUA", midX[0] + 12, 612, 2, GREY);
  // M2 — NZ deadlock
  panel(midX[1], midY, 190, midH, WHITE);
  kicker("NEW ZEALAND", midX[1] + 12, 448, TEAL);
  drawText("65/130", midX[1] + 12, 474, 4, INK);
  seatBar(midX[1] + 12, 508, 166, 10);
  drawPara("ONE SHORT. OPPORTUNITY (7) DECIDES.", midX[1] + 12, 534, 166, 2, INK, 18);
  drawText("CONFIRMED", midX[1] + 12, 594, 2, TEAL);
  drawText("SRC: AJP", midX[1] + 12, 612, 2, GREY);
  // M3 — Mamdani
  panel(midX[2], midY, 190, midH, WHITE);
  kicker("NEW YORK", midX[2] + 12, 448, RED);
  drawText("70 MIN", midX[2] + 12, 474, 4, TEAL);
  drawPara("OUT OF SURGERY. BOOT 6-8 WEEKS.", midX[2] + 12, 534, 166, 2, INK, 18);
  drawText("CONFIRMED", midX[2] + 12, 594, 2, TEAL);
  drawText("SRC: ENM NEWS", midX[2] + 12, 612, 2, GREY);
  // M4 — CSI 300
  panel(midX[3], midY, 190, midH, WHITE);
  kicker("CHINA", midX[3] + 12, 448, GOLD);
  drawText("+4.2%", midX[3] + 12, 474, 4, INK);
  drawPara("BEST DAY IN 2 YEARS. STAR 50 +15%.", midX[3] + 12, 534, 166, 2, INK, 18);
  drawText("CONFIRMED", midX[3] + 12, 594, 2, TEAL);
  drawText("SRC: REUTERS", midX[3] + 12, 612, 2, GREY);
  // M5 — Malinin
  panel(midX[4], midY, 190, midH, WHITE);
  kicker("SPORT", midX[4] + 12, 448, BLUE);
  drawText("114.81", midX[4] + 12, 474, 4, INK);
  drawPara("BEATS CHEN'S 113.97. LEADS BY 18.03.", midX[4] + 12, 534, 166, 2, INK, 18);
  drawText("CONFIRMED", midX[4] + 12, 594, 2, TEAL);
  drawText("SRC: REUTERS", midX[4] + 12, 612, 2, GREY);

  // ----- ALSO TODAY strip -----
  rect(MX, 644, 10, 10, RED);
  drawText("ALSO TODAY", 38, 640, 2, INK);
  hline(MX, 660, W - 2 * MX, INK, 1);
  const alsoL = [
    "PACIFIC ARCHER: US DISABLES BLOCKADE RUNNER. NO FIRE, CREW SAFE.",
    "155 DRONES OVERNIGHT; 110 SHOT DOWN, 1 KILLED.",
    "KENYA: CULT LEADER GUILTY OVER 123 DEATHS.",
    "BLACK FRIDAY ONLINE SALES TOP $13B.",
  ];
  const alsoR = [
    "AUSTRALIA SANCTIONS 2 MEN OVER IRGC-LINKED ATTACKS.",
    "DARK EAGLE: FIRST US HYPERSONIC BATTERY DEPLOYED.",
    "SOUTH SUDAN LIFTS EMERGENCY IN 4 STATES.",
    "54 ASTEROIDS PASS NEAR EARTH; NONE ON COLLISION COURSE.",
  ];
  alsoL.forEach((it, i) => {
    const y = 672 + i * 34;
    rect(MX, y + 3, 8, 8, RED);
    drawPara(it, MX + 16, y, 456, 2, INK, 16);
  });
  alsoR.forEach((it, i) => {
    const y = 672 + i * 34;
    rect(524, y + 3, 8, 8, RED);
    drawPara(it, 540, y, 456, 2, INK, 16);
  });

  // ----- DATE CHECK -----
  rect(MX, 824, W - 2 * MX, 24, DARKBLUE);
  drawText("DATE CHECK - LEFT OUT ON PURPOSE", 32, 827, 2, WHITE);
  const dcL = [
    "EBOLA 12,021 - DATA FROM THU 26 NOV",
    "TRUMP INVITES PUTIN TO G20 - THU 26 NOV",
    "KIM EXPANDS ARSENAL - KCNA, THU 26 NOV",
  ];
  const dcR = [
    "E5 TEAM + 7 AI GIGAFACTORIES - 14 NOV",
    "BLACK FRIDAY $12.9B - SEPT FORECAST",
    "MACY'S POSTPONEMENT - THU 26 NOV",
  ];
  dcL.forEach((it, i) => {
    const y = 856 + i * 27;
    frame(MX, y + 3, 8, 8, GREY, 2);
    drawText(it, MX + 16, y, 2, GREY);
  });
  dcR.forEach((it, i) => {
    const y = 856 + i * 27;
    frame(524, y + 3, 8, 8, GREY, 2);
    drawText(it, 540, y, 2, GREY);
  });

  // ----- HOW SURE + footer -----
  drawTextC("HOW SURE: CONFIRMED = VERIFIED BY 2+ SOURCES • CLAIMED = UNVERIFIED CLAIM", W / 2, 936, 2, GREY);
  hline(MX, 956, W - 2 * MX, INK, 2);
  drawTextC("THE WORLD IN ONE DAY - FRIDAY 27 NOVEMBER 2026", W / 2, 966, 2, GREY);
}

function main() {
  draw();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/entry.png`, encodePNG());
}

main();
