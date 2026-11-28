// The World in One Day — v7
// Sum up Friday 27 November 2026 in one image.
// Node 22 stdlib only. Renders a 1024x1024 PNG with a hand-drawn
// 5x7 bitmap font (thick, high contrast, legible at ~300px).
// Deterministic: same bytes on every run. No network, no clock.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const W = 1024, H = 1024;

// ---------- palette ----------
const CREAM = [247, 242, 231, 255];
const PAPER = [252, 249, 240, 255];
const INK = [22, 22, 22, 255];
const RED = [176, 32, 32, 255];
const NAVY = [28, 56, 96, 255];
const TEAL = [0, 104, 86, 255];
const GOLD = [150, 112, 20, 255];
const GREY = [110, 108, 100, 255];
const LIGHT = [198, 194, 184, 255];
const MIDGREY = [150, 147, 138, 255];

// ---------- framebuffer ----------
const buf = Buffer.alloc(W * H * 4);
function fillRect(x, y, w, h, c) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const x0 = Math.max(0, x), y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let o = (yy * W + x0) * 4;
    for (let xx = x0; xx < x1; xx++, o += 4) {
      buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; buf[o + 3] = 255;
    }
  }
}
function hline(x, y, w, h, c) { fillRect(x, y, w, h, c); }
function circle(cx, cy, r, c) {
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    fillRect(cx - w, cy + y, 2 * w + 1, 1, c);
  }
}
function line(x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (;;) {
    fillRect(x, y, 2, 2, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}

// ---------- 5x7 bitmap font (thick, all-caps) ----------
const FONT = {
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  'A': ['01110','10001','10001','11111','10001','10001','10001'],
  'B': ['11110','10001','10001','11110','10001','10001','11110'],
  'C': ['01110','10001','10000','10000','10000','10001','01110'],
  'D': ['11110','10001','10001','10001','10001','10001','11110'],
  'E': ['11111','10000','10000','11110','10000','10000','11111'],
  'F': ['11111','10000','10000','11110','10000','10000','10000'],
  'G': ['01110','10001','10000','10111','10001','10001','01111'],
  'H': ['10001','10001','10001','11111','10001','10001','10001'],
  'I': ['01110','00100','00100','00100','00100','00100','01110'],
  'J': ['00111','00010','00010','00010','00010','10010','01100'],
  'K': ['10001','10010','10100','11000','10100','10010','10001'],
  'L': ['10000','10000','10000','10000','10000','10000','11111'],
  'M': ['10001','11011','10101','10101','10001','10001','10001'],
  'N': ['10001','11001','10101','10011','10001','10001','10001'],
  'O': ['01110','10001','10001','10001','10001','10001','01110'],
  'P': ['11110','10001','10001','11110','10000','10000','10000'],
  'Q': ['01110','10001','10001','10001','10101','10010','01101'],
  'R': ['11110','10001','10001','11110','10100','10010','10001'],
  'S': ['01111','10000','10000','01110','00001','00001','11110'],
  'T': ['11111','00100','00100','00100','00100','00100','00100'],
  'U': ['10001','10001','10001','10001','10001','10001','01110'],
  'V': ['10001','10001','10001','10001','10001','01010','00100'],
  'W': ['10001','10001','10001','10101','10101','11011','10001'],
  'X': ['10001','10001','01010','00100','01010','10001','10001'],
  'Y': ['10001','10001','01010','00100','00100','00100','00100'],
  'Z': ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00110','01000','10000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','11110','00001','00001','10001','01110'],
  '6': ['00110','01000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00010','01100'],
  '.': ['00000','00000','00000','00000','00000','01100','01100'],
  ',': ['00000','00000','00000','00000','01100','00100','01000'],
  ':': ['00000','01100','01100','00000','01100','01100','00000'],
  ';': ['00000','01100','01100','00000','01100','00100','01000'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','10001','00001','00110','00100','00000','00100'],
  '%': ['11001','11010','00010','00100','01000','01011','10011'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '-': ['00000','00000','00000','01110','00000','00000','00000'],
  '/': ['00001','00010','00010','00100','01000','01000','10000'],
  '$': ['00100','01111','10100','01110','00101','11110','00100'],
  '&': ['01100','10010','10100','01000','10101','10010','01101'],
  '(': ['00010','00100','01000','01000','01000','00100','00010'],
  ')': ['01000','00100','00010','00010','00010','00100','01000'],
  "'": ['00100','00100','01000','00000','00000','00000','00000'],
  '"': ['01010','01010','00000','00000','00000','00000','00000'],
  '~': ['00000','00000','01001','10110','00000','00000','00000'],
  '=': ['00000','00000','11111','00000','11111','00000','00000'],
  '<': ['00010','00100','01000','10000','01000','00100','00010'],
  '>': ['01000','00100','00010','00001','00010','00100','01000'],
  '#': ['01010','01010','11111','01010','11111','01010','01010'],
  '*': ['00000','10101','01110','11111','01110','10101','00000'],
  '\u2022': ['00000','00000','01110','01110','01110','00000','00000'],
};
const BLANK = FONT[' '];
function textWidth(s, scale) { return s.length * 6 * scale; }
function drawText(s, x, y, scale, color) {
  for (let i = 0; i < s.length; i++) {
    const g = FONT[s[i]] || BLANK;
    const ox = x + i * 6 * scale;
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let c = 0; c < 5; c++) {
        if (row[c] === '1') fillRect(ox + c * scale, y + r * scale, scale, scale, color);
      }
    }
  }
}
function wrapText(s, maxW, scale) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (textWidth(t, scale) <= maxW || !cur) cur = t;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
// Draw a wrapped paragraph; returns y after the last line.
function para(s, x, y, maxW, scale, color, lh) {
  const lines = wrapText(s, maxW, scale);
  const step = lh || (9 * scale);
  for (let i = 0; i < lines.length; i++) drawText(lines[i], x, y + i * step, scale, color);
  return y + lines.length * step;
}
// Draw a wrapped paragraph whose first `leadLen` chars are in leadColor.
function paraLead(s, x, y, maxW, scale, leadColor, bodyColor, leadLen) {
  const lines = wrapText(s, maxW, scale);
  const step = 9 * scale;
  let consumed = 0;
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const start = consumed;
    const end = consumed + ln.length;
    if (end <= leadLen) {
      drawText(ln, x, y + i * step, scale, leadColor);
    } else if (start >= leadLen) {
      drawText(ln, x, y + i * step, scale, bodyColor);
    } else {
      const a = ln.slice(0, leadLen - start);
      const b = ln.slice(leadLen - start);
      drawText(a, x, y + i * step, scale, leadColor);
      drawText(b, x + textWidth(a, scale), y + i * step, scale, bodyColor);
    }
    consumed = end + 1; // +1 for the space the wrapper consumed
  }
  return y + lines.length * step;
}
function card(x, y, w, h) {
  fillRect(x, y, w, h, PAPER);
  fillRect(x, y, w, 2, INK);
  fillRect(x, y + h - 2, w, 2, INK);
  fillRect(x, y, 2, h, INK);
  fillRect(x + w - 2, y, 2, h, INK);
}
function kickerBar(x, y, w, label, bg) {
  fillRect(x, y, w, 26, bg);
  drawText(label, x + 10, y + 6, 2, PAPER);
}

// ---------- PNG encoder (stdlib zlib) ----------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function crc32(b) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0;
    buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- draw ----------
fillRect(0, 0, W, H, CREAM);

// Masthead
{
  const title = 'THE WORLD IN ONE DAY';
  drawText(title, 24 + Math.floor((976 - textWidth(title, 6)) / 2), 18, 6, INK);
  hline(24, 70, 976, 2, INK);
  const date = 'FRIDAY, 27 NOVEMBER 2026';
  drawText(date, 24 + Math.floor((976 - textWidth(date, 3)) / 2), 78, 3, RED);
  hline(24, 106, 976, 3, INK);
}

// ---- Hero row 1: NZ (left) + storm (right), y 118..390 ----
{
  // NZ card
  const x = 24, y = 118, w = 478, h = 272;
  card(x, y, w, h);
  kickerBar(x + 2, y + 2, w - 4, 'NEW ZEALAND - FINAL COUNT', NAVY);
  drawText('ONE SEAT SHORT', x + 12, y + 38, 4, INK);
  drawText('65/130', x + 12, y + 74, 7, NAVY);
  // Seat bar: 130 seats, 3px each = 390px, centred. First 65 navy,
  // rest light grey. Red tick marks the 66th seat = majority line.
  const barX = x + Math.floor((w - 390) / 2);
  const barY = y + 134;
  for (let i = 0; i < 130; i++) {
    fillRect(barX + i * 3, barY, 3, 14, i < 65 ? NAVY : LIGHT);
  }
  fillRect(barX + 65 * 3 - 1, barY - 5, 3, 24, RED);
  const lab = '65 COALITION \u2022 65 OPP \u2022 NEED 66';
  drawText(lab, x + Math.floor((w - textWidth(lab, 2)) / 2), barY + 22, 2, GREY);
  para('COALITION HOLDS 65 OF 130 SEATS - ONE SHORT OF A MAJORITY. OPPORTUNITY PARTY (7 SEATS) DECIDES WHO GOVERNS.', x + 12, y + 184, w - 24, 2, INK);
  drawText('CONFIRMED - AJP', x + 12, y + h - 20, 2, GREY);
}
{
  // Storm card
  const x = 522, y = 118, w = 478, h = 272;
  card(x, y, w, h);
  kickerBar(x + 2, y + 2, w - 4, 'THANKSGIVING STORM - USA', RED);
  drawText('961,000+', x + 12, y + 38, 7, INK);
  // Storm cloud, top right of the big number, inside the card
  const cx = 935, cy = 178;
  circle(cx - 26, cy + 6, 20, NAVY);
  circle(cx + 2, cy - 4, 26, NAVY);
  circle(cx + 28, cy + 8, 18, NAVY);
  fillRect(cx - 48, cy + 6, 96, 20, NAVY);
  // Lightning bolt under the cloud
  line(928, 208, 916, 230, GOLD); line(916, 230, 928, 230, GOLD);
  line(928, 230, 914, 248, GOLD);
  drawText('WITHOUT POWER', x + 12, y + 96, 3, INK);
  para("MACY'S PARADE POSTPONED - FIRST TIME IN 100 YEARS. PA >235,000 - NJ >180,000 - MD ~156,000. 400+ FLIGHTS CANCELLED. PARADE MOVES TO SAT 28 NOV, 08:30 EST.", x + 12, y + 132, w - 24, 2, INK);
  drawText('CONFIRMED - REUTERS', x + 12, y + h - 20, 2, GREY);
}

// ---- Hero row 2: Wall Street wide strip, y 402..526 ----
{
  const x = 24, y = 402, w = 976, h = 124;
  card(x, y, w, h);
  drawText('WALL STREET - MARKETS - CONFIRMED - AP', x + 12, y + 10, 2, RED);
  drawText('+5.6%', x + 12, y + 36, 8, NAVY);
  drawText('BEST WEEK IN 19 MONTHS', x + 300, y + 40, 3, INK);
  para('S&P +1.60%. NASDAQ +2.31%. DOW +1.18%. AI STOCKS LEAD THE REBOUND.', x + 300, y + 70, 420, 2, INK);
  // Rising market chart, right side
  const pts = [[750, 505], [790, 495], [830, 500], [870, 470], [910, 450], [950, 425], [985, 410]];
  for (let i = 0; i < pts.length - 1; i++) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], RED);
  for (const p of pts) circle(p[0], p[1], 4, RED);
  hline(740, 512, 250, 2, MIDGREY);
}

// ---- Mid row: Zelensky (big) + 4 small cards, y 538..750 ----
{
  // Zelensky — big mid card
  const x = 24, y = 538, w = 320, h = 212;
  card(x, y, w, h);
  kickerBar(x + 2, y + 2, w - 4, 'UKRAINE - BBC INTERVIEW', NAVY);
  drawText('PATRIOT DELAYED', x + 12, y + 36, 3, INK);
  para("ZELENSKY: US FOCUS ON MIDDLE EAST IS COSTING UKRAINIAN LIVES. DEFICIT 'VERY, VERY BIG'. TRUMP-PUTIN 'VERY STRANGE'. ~70% DESTROYED - CLAIMED.", x + 12, y + 62, w - 24, 2, INK);
  drawText('CLAIM - BBC', x + 12, y + h - 20, 2, RED);
}
function smallMid(x, kicker, kickerColor, big, label, body, status) {
  const y = 538, w = 156, h = 212;
  card(x, y, w, h);
  drawText(kicker, x + 10, y + 10, 2, kickerColor);
  drawText(big, x + 10, y + 34, 4, INK);
  drawText(label, x + 10, y + 68, 2, RED);
  para(body, x + 10, y + 92, w - 20, 2, INK);
  drawText(status, x + 10, y + h - 20, 2, GREY);
}
smallMid(352, 'BRUSSELS', TEAL, '1.78T', 'NO DEAL', '15-HOUR SUMMIT FAILS. EUR 45B LOAN TO DECEMBER.', 'CONFIRMED');
smallMid(516, 'OIL', GOLD, '$95.44', 'BRENT CLOSE', 'TOUCHED $97.71 INTRADAY. WTI $83.08. WEEK +3%.', 'CONFIRMED');
smallMid(680, 'CHINA', RED, '+4.2%', 'CSI 300', 'BEST DAY IN 2 YEARS. SHANGHAI +3.7%. SEMIS +19%.', 'CONFIRMED');
smallMid(844, 'SKATING', NAVY, '114.81', 'MALININ', 'WORLD RECORD AT NHK. OLD MARK 113.97.', 'CONFIRMED');

// ---- ALSO TODAY strip, y 762..916 ----
{
  fillRect(24, 762, 14, 14, RED);
  drawText('ALSO TODAY', 46, 762, 2, INK);
  const items = [
    ['MAMDANI: ', 'OUT OF SURGERY IN 70 MIN. BOOT 6-8 WEEKS.'],
    ['PACIFIC ARCHER: ', 'US ANNOUNCES SHIP DISABLED. CREW SAFE. NO FIRE.'],
    ['155 DRONES: ', 'RUSSIA FIRES 155 OVERNIGHT. 110 SHOT DOWN. 1 KILLED.'],
    ['KENYA: ', 'CULT LEADER GUILTY OF MANSLAUGHTER FOR 123 DEATHS.'],
    ['BLACK FRIDAY: ', 'US ONLINE SALES TOP $13 BILLION.'],
    ['AUSTRALIA: ', 'SANCTIONS 2 MEN OVER IRGC-LINKED ATTACKS.'],
    ['DARK EAGLE: ', 'US FIELDS FIRST LONG-RANGE HYPERSONIC BATTERY.'],
    ['SOUTH SUDAN: ', 'KIIR LIFTS EMERGENCY IN 4 STATES BEFORE FEB VOTE.'],
  ];
  for (let i = 0; i < items.length; i++) {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const ix = 24 + col * 500;
    const iy = 786 + row * 34;
    const full = items[i][0] + items[i][1];
    paraLead(full, ix, iy, 476, 2, RED, INK, items[i][0].length);
  }
  hline(24, 928, 976, 2, INK);
}

// ---- Footer: DATE CHECK + HOW SURE, y 940..1008 ----
drawText('DATE CHECK - LEFT OUT ON PURPOSE:', 24, 940, 2, RED);
drawText("E5 + AI GIGAFACTORIES 14 NOV \u2022 EBOLA 12,021 THU 26 NOV DATA", 24, 958, 2, INK);
drawText("TRUMP INVITES PUTIN TO G20 THU 26 NOV \u2022 BLACK FRIDAY '$12.9B' SEPT FORECAST", 24, 976, 2, INK);
drawText('HOW SURE: CONFIRMED = 2+ SOURCES \u2022 REPORTED = 1 SOURCE \u2022 CLAIM = UNVERIFIED', 24, 994, 2, GREY);

// ---------- write ----------
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'entry.png'), encodePNG());
