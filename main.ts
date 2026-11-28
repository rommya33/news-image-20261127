'use strict';
/* The World in One Day - v8 (news-image-20261127)
 * One-day world news broadsheet, 1024x1024 PNG.
 * Focused skeleton + thick 5x7 bitmap font. Heroes: Hormuz, NZ, Wall St.
 * Node 22+ stdlib only. No network, no clock, no randomness: two runs
 * produce byte-identical output. Writes to $MAKEFUN_OUTPUT_DIR/entry.png
 * (default /output/entry.png).
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

/* ---------------- PNG encoder (RGB, filter 0) ---------------- */
const CRC_TABLE = (function () {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(w, h, rgb) {
  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0;
    rgb.copy(raw, y * (1 + w * 3) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/* ---------------- Canvas ---------------- */
const W = 1024, H = 1024;
const img = Buffer.alloc(W * H * 3);
const PAPER = [247, 243, 230];
const WHITE = [255, 255, 255];
const INK = [17, 17, 17];
const RED = [193, 39, 45];
const DARKRED = [140, 20, 25];
const BLUE = [31, 78, 121];
const DARKBLUE = [11, 44, 74];
const SKY = [188, 216, 234];
const SEA = [23, 69, 107];
const SEALIGHT = [46, 109, 164];
const GREEN = [30, 122, 52];
const DARKGREEN = [18, 80, 35];
const YELLOW = [242, 194, 0];
const GOLD = [212, 175, 55];
const GREY = [107, 107, 107];
const LIGHTGREY = [232, 226, 210];
const ORANGE = [200, 90, 20];
const TEAL = [0, 120, 120];
const PURPLE = [90, 60, 140];
const DARKGREY = [70, 70, 80];
const BROWN = [120, 72, 20];

function px(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
}
function rect(x, y, w, h, c) {
  const x0 = Math.max(0, x), y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) { img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; i += 3; }
  }
}
function hline(x0, x1, y, c) { rect(x0, y, x1 - x0 + 1, 1, c); }
function vline(x, y0, y1, c) { rect(x, y0, 1, y1 - y0 + 1, c); }
function line(x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function thickLine(x0, y0, x1, y1, c) {
  line(x0, y0, x1, y1, c);
  line(x0 + 1, y0, x1 + 1, y1, c);
  line(x0, y0 + 1, x1, y1 + 1, c);
}
function circle(cx, cy, r, c) {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    hline(cx - dx, cx + dx, cy + dy, c);
  }
}
function ellipse(cx, cy, rx, ry, c) {
  for (let dy = -ry; dy <= ry; dy++) {
    const dx = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
    hline(cx - dx, cx + dx, cy + dy, c);
  }
}
function poly(pts, c) {
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = minY; y <= maxY; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(Math.round(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])));
      }
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) hline(xs[k], xs[k + 1], y, c);
  }
}
function polyOutline(pts, c) {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    line(a[0], a[1], b[0], b[1], c);
  }
}
function frame(x, y, w, h, c, t) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}

/* ---------------- 5x7 bitmap font (uppercase ASCII) ---------------- */
const FONT = {
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  'J': ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  'W': ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '01010', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '>': ['10000', '01000', '00100', '00010', '00100', '01000', '10000'],
  '<': ['00001', '00010', '00100', '01000', '00100', '00010', '00001'],
  '~': ['00000', '00000', '01001', '10110', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '*': ['00000', '00100', '10101', '01110', '10101', '00100', '00000'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
};
const FALLBACK = ['01110', '10001', '00001', '00110', '00100', '00000', '00100'];
function textW(s, scale) { return s.length * 6 * scale; }
function drawChar(x, y, ch, scale, c, bold) {
  const g = FONT[ch] || FALLBACK;
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === '1') {
        rect(x + col * scale, y + r * scale, scale, scale, c);
        if (bold) rect(x + col * scale + 1, y + r * scale, scale, scale, c);
      }
    }
  }
}
function drawText(x, y, s, scale, c, opts) {
  opts = opts || {};
  s = s.toUpperCase(); // font is uppercase-only; lowercase rendered as '?'
  let cx = x;
  if (opts.center !== undefined) cx = opts.center - Math.floor(textW(s, scale) / 2);
  for (let i = 0; i < s.length; i++) {
    drawChar(cx + i * 6 * scale, y, s[i], scale, c, !!opts.bold);
  }
  return cx + textW(s, scale);
}
function wrap(s, maxW, scale) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const trial = cur ? cur + ' ' + w : w;
    if (textW(trial, scale) <= maxW) { cur = trial; }
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(x, y, s, scale, c, maxW, lineH) {
  const lines = wrap(s, maxW, scale);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * lineH, lines[i], scale, c);
  return lines.length;
}

/* ---------------- Status chips + source lines ---------------- */
const STATUS_COLOR = { 'CONFIRMED': GREEN, 'OFFICIAL': BLUE, 'CLAIMED': YELLOW, 'CLAIM': RED };
function chip(x, y, label) {
  const w = textW(label, 1) + 10;
  const bg = STATUS_COLOR[label] || GREY;
  const fg = label === 'CLAIMED' ? INK : WHITE;
  rect(x, y, w, 12, bg);
  drawText(x + 5, y + 2, label, 1, fg, { bold: true });
  return w;
}
function sourceLine(x, y, status, src, maxW) {
  const w = chip(x, y, status);
  drawText(x + w + 6, y + 2, src, 1, GREY);
}

/* ---------------- Illustrations ---------------- */
function drawTanker(x, y, w, h) {
  rect(x, y, w, h, SKY);
  circle(x + w - 34, y + 16, 10, YELLOW);
  // plane (top left)
  const px0 = x + 18, py0 = y + 18;
  line(px0, py0, px0 + 52, py0, INK);
  line(px0 + 52, py0, px0 + 62, py0 - 3, INK);
  poly([[px0 + 18, py0], [px0 + 30, py0 - 9], [px0 + 36, py0]], INK);
  poly([[px0 + 40, py0], [px0 + 50, py0 + 7], [px0 + 44, py0]], INK);
  poly([[px0 + 4, py0], [px0 + 12, py0 - 8], [px0 + 14, py0]], INK);
  // sea
  rect(x, y + 55, w, h - 55, SEA);
  for (let i = 0; i < 3; i++) {
    const wy = y + 62 + i * 12;
    for (let wx = x + 6; wx < x + w - 20; wx += 26) line(wx, wy, wx + 14, wy, SEALIGHT);
  }
  // tanker hull
  const hx = x + 52, hy = y + 64;
  rect(hx, hy, 198, 18, [40, 40, 40]);
  poly([[hx, hy], [hx - 22, hy + 9], [hx, hy + 18]], [40, 40, 40]);
  rect(hx, hy + 14, 198, 4, RED);
  // containers
  rect(hx + 8, hy - 14, 30, 14, BLUE);
  rect(hx + 40, hy - 14, 30, 14, GREEN);
  rect(hx + 72, hy - 14, 30, 14, ORANGE);
  rect(hx + 104, hy - 14, 30, 14, TEAL);
  // bridge tower + funnel
  rect(hx + 150, hy - 26, 30, 26, WHITE);
  rect(hx + 150, hy - 26, 30, 3, INK);
  rect(hx + 154, hy - 20, 22, 3, SKY);
  rect(hx + 154, hy - 14, 22, 3, SKY);
  rect(hx + 184, hy - 20, 10, 20, RED);
  rect(hx + 184, hy - 20, 10, 4, INK);
  // smoke
  circle(hx + 189, hy - 26, 3, LIGHTGREY);
  circle(hx + 194, hy - 31, 4, LIGHTGREY);
  // mines (spiky circles in the water)
  function mine(mx, my) {
    for (let a = 0; a < 8; a++) {
      const an = a * Math.PI / 4;
      line(Math.round(mx - Math.cos(an) * 5), Math.round(my - Math.sin(an) * 5),
        Math.round(mx - Math.cos(an) * 10), Math.round(my - Math.sin(an) * 10), INK);
    }
    circle(mx, my, 6, DARKGREY);
    circle(mx, my, 2, INK);
  }
  mine(x + 34, y + 92);
  mine(x + w - 22, y + 96);
}
function drawSeatChart(x, y, w, h) {
  rect(x, y, w, h, WHITE);
  const cx = x + Math.floor(w / 2), cy = y + h - 8;
  const rows = [[88, 30], [70, 28], [52, 26], [34, 24], [16, 22]];
  for (const r of rows) {
    const rad = r[0], n = r[1];
    for (let i = 0; i < n; i++) {
      const ang = Math.PI - (i * Math.PI) / (n - 1);
      const dx = Math.round(cx + rad * Math.cos(ang));
      const dy = Math.round(cy - rad * Math.sin(ang));
      const col = i < n / 2 ? BLUE : RED;
      circle(dx, dy, 4, col);
    }
  }
  drawText(0, y + h - 6, '', 1, INK);
}
function drawCandles(x, y, w, h) {
  rect(x, y, w, h, WHITE);
  // gridlines
  for (let g = 1; g < 4; g++) {
    const gy = y + Math.floor(h * g / 4);
    for (let gx = x + 4; gx < x + w - 4; gx += 8) px(gx, gy, LIGHTGREY);
  }
  const data = [
    [30, 38, 42, 26], [38, 34, 40, 30], [34, 46, 50, 32],
    [46, 42, 48, 38], [42, 56, 60, 40], [56, 52, 58, 48],
    [52, 68, 72, 50], [68, 64, 70, 60], [64, 82, 86, 62],
  ];
  const top = y + 8, bot = y + h - 10;
  const val = (v) => Math.round(bot - (v / 100) * (bot - top));
  const cw = 20, gap = 14;
  let cx0 = x + 12;
  for (let i = 0; i < data.length; i++) {
    const d = data[i];
    const o = val(d[0]), c = val(d[1]), hi = val(d[2]), lo = val(d[3]);
    const col = d[1] > d[0] ? GREEN : RED;
    const bx = cx0 + i * (cw + gap);
    vline(bx + Math.floor(cw / 2), hi, lo, col);
    vline(bx + Math.floor(cw / 2) + 1, hi, lo, col);
    const yTop = Math.min(o, c), yBot = Math.max(o, c);
    rect(bx, yTop, cw, Math.max(3, yBot - yTop), col);
    rect(bx, yTop, cw, 2, INK);
    rect(bx, yBot - 2, cw, 2, INK);
  }
  // up arrow at the last candle
  const ax = cx0 + 8 * (cw + gap) + 10;
  poly([[ax, val(88)], [ax - 6, val(88) + 8], [ax + 6, val(88) + 8]], GREEN);
}
function drawShield(x, y, w, h) {
  const pts = [[x + 12, y + 8], [x + w - 12, y + 8], [x + w - 12, y + h - 42], [x + Math.floor(w / 2), y + h - 6], [x + 12, y + h - 42]];
  poly(pts, BLUE);
  poly([[x + 12, y + h - 42], [x + w - 12, y + h - 42], [x + Math.floor(w / 2), y + h - 6]], YELLOW);
  polyOutline(pts, INK);
  // incoming dots above the shield, one crossed out
  circle(x + 22, y + 2, 3, DARKGREY);
  circle(x + Math.floor(w / 2), y + 0, 3, DARKGREY);
  circle(x + w - 22, y + 2, 3, DARKGREY);
  line(x + Math.floor(w / 2) - 5, y - 4, x + Math.floor(w / 2) + 5, y + 4, RED);
  line(x + Math.floor(w / 2) + 5, y - 4, x + Math.floor(w / 2) - 5, y + 4, RED);
}
function drawStorm(x, y, w, h) {
  circle(x + 32, y + 30, 17, DARKGREY);
  circle(x + 58, y + 24, 21, DARKGREY);
  circle(x + 84, y + 30, 17, DARKGREY);
  rect(x + 18, y + 30, 82, 18, DARKGREY);
  // lightning bolt
  poly([[x + 52, y + 48], [x + 64, y + 48], [x + 56, y + 64], [x + 68, y + 64], [x + 46, y + 92], [x + 53, y + 68], [x + 43, y + 68]], YELLOW);
  // rain
  for (let i = 0; i < 5; i++) {
    const rx = x + 14 + i * 14;
    line(rx, y + 58, rx - 5, y + 70, SEALIGHT);
    line(rx + 4, y + 76, rx - 1, y + 88, SEALIGHT);
  }
  // power pole + drooping wire
  vline(x + w - 12, y + 14, y + h - 8, BROWN);
  hline(x + w - 24, x + w - 2, y + 22, BROWN);
  line(x + w - 24, y + 22, x + w - 40, y + 40, INK);
  line(x + w - 40, y + 40, x + w - 58, y + 34, INK);
}
function drawEUStars(x, y, w, h) {
  const cx = x + 26, cy = y + Math.floor(h / 2);
  circle(cx, cy, 21, BLUE);
  for (let i = 0; i < 12; i++) {
    const an = -Math.PI / 2 + i * Math.PI / 6;
    const sx = Math.round(cx + 14 * Math.cos(an));
    const sy = Math.round(cy + 14 * Math.sin(an));
    circle(sx, sy, 2, i === 0 ? GREY : GOLD);
  }
  // red slash = no deal
  thickLine(cx + 16, cy - 16, cx - 16, cy + 16, RED);
}
function drawBarrel(x, y, w, h) {
  rect(x + 14, y + 8, 26, 34, [40, 40, 40]);
  ellipse(x + 27, y + 8, 13, 4, [70, 70, 70]);
  rect(x + 14, y + 16, 26, 3, [90, 90, 90]);
  rect(x + 14, y + 30, 26, 3, [90, 90, 90]);
  // red down arrow (price fell from the intraday high)
  const ax = x + 58;
  thickLine(ax, y + 8, ax, y + 34, RED);
  poly([[ax - 6, y + 30], [ax + 6, y + 30], [ax, y + 42]], RED);
}
function drawMiniChart(x, y, w, h) {
  const pts = [[x + 8, y + h - 10], [x + 30, y + h - 16], [x + 52, y + h - 12], [x + 74, y + h - 26], [x + 96, y + 14]];
  for (let i = 0; i + 1 < pts.length; i++) thickLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], GREEN);
  poly([[pts[4][0] - 8, pts[4][1] + 2], [pts[4][0] + 8, pts[4][1] + 2], [pts[4][0], pts[4][1] - 8]], GREEN);
  hline(x + 4, x + w - 4, y + h - 6, GREY);
}
function drawSkater(x, y, w, h) {
  hline(x + 6, x + w - 6, y + h - 6, SKY);
  const hx = x + 34, hy = y + 12;
  circle(hx, hy, 5, DARKBLUE);
  line(hx, hy + 5, hx + 2, hy + 18, DARKBLUE);
  line(hx - 8, hy + 10, hx + 12, hy + 8, DARKBLUE);
  line(hx + 2, hy + 18, hx + 18, hy + 14, DARKBLUE);
  line(hx + 2, hy + 18, hx, hy + 28, DARKBLUE);
  line(hx - 4, hy + 30, hx + 6, hy + 30, DARKBLUE);
  circle(x + w - 22, y + 10, 3, GOLD);
}

/* ---------------- Layout ---------------- */
const M = 16, CW = 992;
rect(0, 0, W, H, PAPER);
rect(0, 0, W, 6, INK);

/* Masthead */
drawText(0, 14, 'THE WORLD IN ONE DAY', 3, INK, { center: 512, bold: true });
rect(M, 42, CW, 2, RED);
drawText(M, 50, 'FRIDAY, 27 NOVEMBER 2026', 2, INK, { bold: true });
drawText(0, 50, '30 STORIES - 5 REGIONS', 2, RED, { center: 512 + 260, bold: true });
rect(M, 68, CW, 2, INK);

/* Region pills */
(function () {
  const pills = [
    ['EUROPE 8', BLUE], ['AMERICAS 10', RED], ['ASIA-PACIFIC 6', TEAL],
    ['MIDDLE EAST 4', ORANGE], ['AFRICA 2', GREEN],
  ];
  let total = 0;
  for (const p of pills) total += textW(p[0], 1) + 16;
  total += (pills.length - 1) * 10;
  let px0 = Math.floor((W - total) / 2);
  for (const p of pills) {
    const pw = textW(p[0], 1) + 16;
    rect(px0, 76, pw, 18, p[1]);
    drawText(px0 + 8, 81, p[0], 1, WHITE, { bold: true });
    px0 += pw + 10;
  }
})();

/* Big headline */
drawText(0, 102, 'HORMUZ: ONE SHIP DISABLED, ONE CLAIM UNVERIFIED', 2, INK, { center: 512, bold: true });
rect(M, 124, CW, 2, INK);

/* Heroes */
const HY = 132, HH = 262, HW = 322, HGAP = 14;
function heroCard(x, band, title) {
  rect(x, HY, HW, HH, WHITE);
  frame(x, HY, HW, HH, INK, 2);
  rect(x + 2, HY + 2, HW - 4, 26, band);
  drawText(x + 10, HY + 9, title, 2, WHITE, { bold: true });
  return { x: x, y: HY, w: HW, h: HH };
}
/* Hero 1 - Hormuz */
(function () {
  const c = heroCard(M, RED, 'HORMUZ ON EDGE');
  drawTanker(c.x + 8, c.y + 36, c.w - 16, 104);
  drawText(c.x + 10, c.y + 148, 'PACIFIC ARCHER DISABLED', 2, INK, { bold: true });
  drawText(c.x + 10, c.y + 168, 'US: SHIP DISABLED IN GULF OF OMAN', 1, INK);
  drawText(c.x + 10, c.y + 180, 'IRGC CLAIM: A TANKER HIT ITS MINES', 1, RED, { bold: true });
  rect(c.x + 10, c.y + 194, c.w - 20, 24, RED);
  drawText(0, c.y + 200, 'CLAIM - NOT VERIFIED', 2, WHITE, { center: c.x + c.w / 2, bold: true });
  drawWrapped(c.x + 10, c.y + 226, 'IRGC says a tanker exploded after hitting naval mines Friday morning. No ship named.', 1, INK, c.w - 20, 9);
  sourceLine(c.x + 10, c.y + 248, 'CLAIM', 'FARS - ANADOLU', c.w - 20);
})();
/* Hero 2 - NZ */
(function () {
  const x = M + HW + HGAP;
  const c = heroCard(x, BLUE, 'ONE SEAT SHORT');
  drawSeatChart(c.x + 8, c.y + 36, c.w - 16, 128);
  drawText(c.x + 10, c.y + 172, 'NZ DEADLOCKED 65-130', 2, INK, { bold: true });
  drawText(c.x + 10, c.y + 192, 'COALITION ONE SEAT SHORT OF A MAJORITY', 1, INK);
  drawWrapped(c.x + 10, c.y + 206, 'The Opportunity Party, with 7 seats, is now the decider. Talks to form a government begin.', 1, INK, c.w - 20, 9);
  drawText(c.x + 10, c.y + 234, 'BLUE 65 - RED 65', 1, BLUE, { bold: true });
  sourceLine(c.x + 10, c.y + 248, 'OFFICIAL', 'ELECTORAL COMMISSION', c.w - 20);
})();
/* Hero 3 - Wall St */
(function () {
  const x = M + 2 * (HW + HGAP);
  const c = heroCard(x, DARKGREEN, "WALL ST'S BEST WEEK");
  drawCandles(c.x + 8, c.y + 36, c.w - 16, 128);
  drawText(c.x + 10, c.y + 172, 'S&P +5.6% IN A WEEK', 2, INK, { bold: true });
  drawText(c.x + 10, c.y + 192, 'S&P +1.60% FRI - NASDAQ +2.31%', 1, INK);
  drawWrapped(c.x + 10, c.y + 206, 'Best week since April 2025. AI and chip stocks lead the rebound after last week\'s sell-off.', 1, INK, c.w - 20, 9);
  drawText(c.x + 10, c.y + 234, 'DOW +1.18% - BEST SINCE OCT 2022', 1, DARKGREEN, { bold: true });
  sourceLine(c.x + 10, c.y + 248, 'CONFIRMED', 'AP - REUTERS', c.w - 20);
})();

/* Big mids */
const BY = 402, BH = 152;
function bigMid(x, w, title, band) {
  rect(x, BY, w, BH, WHITE);
  frame(x, BY, w, BH, INK, 2);
  rect(x + 2, BY + 2, w - 4, 24, band);
  drawText(x + 10, BY + 9, title, 2, WHITE, { bold: true });
  return { x: x, y: BY, w: w, h: BH };
}
(function () {
  const c = bigMid(M, 487, 'PATRIOT DELAYED', DARKBLUE);
  drawShield(c.x + 10, c.y + 36, 104, 104);
  drawWrapped(c.x + 122, c.y + 40, 'Zelensky tells the BBC the US is focused on the Middle East while Patriot deliveries lag. The interceptor deficit is "very, very big". He claims about 70% of Russia\'s fastest drones are destroyed.', 1, INK, c.w - 132, 9);
  sourceLine(c.x + 122, c.y + 132, 'CLAIMED', 'BBC', c.w - 132);
})();
(function () {
  const c = bigMid(M + 487 + 8, 497, '961,000+ IN THE DARK', DARKGREY);
  drawStorm(c.x + 10, c.y + 36, 104, 104);
  drawWrapped(c.x + 122, c.y + 40, 'Thanksgiving storm knocks out power for 961,000+ in the US Northeast. New Jersey emergency. 400+ flights cancelled. Macy\'s Parade moves to Saturday - the first weather postponement in 100 years.', 1, INK, c.w - 132, 9);
  sourceLine(c.x + 122, c.y + 132, 'CONFIRMED', 'AP - POWEROUTAGE.US', c.w - 132);
})();

/* Mid row */
const MY = 562, MH = 132, MW = 239, MGAP = 12;
function midCard(x, title, body, src, status, drawFn) {
  rect(x, MY, MW, MH, WHITE);
  frame(x, MY, MW, MH, INK, 2);
  drawText(x + 8, MY + 8, title, 2, INK, { bold: true });
  drawFn(x + 8, MY + 28, MW - 16, 50);
  drawWrapped(x + 8, MY + 82, body, 1, INK, MW - 16, 9);
  sourceLine(x + 8, MY + 116, status, src, MW - 16);
}
midCard(M, '15 HOURS, NO DEAL',
  'EU budget summit ends without a deal in Brussels. Euro 1.78T for 2028-34. Only advance: de Cos to lead the ECB.',
  'REUTERS', 'CONFIRMED', drawEUStars);
midCard(M + MW + MGAP, 'OIL: $95.44 CLOSE',
  'Brent touched $97.71 in the morning, closed $95.44. WTI $83.08. First weekly gain in a month.',
  'REUTERS', 'CONFIRMED', drawBarrel);
midCard(M + 2 * (MW + MGAP), 'CHINA STOCKS +4.2%',
  'CSI 300 jumps 4.2%, best day since Oct 2024. Chips +19%. Beijing backs state investors.',
  'REUTERS', 'CONFIRMED', drawMiniChart);
midCard(M + 3 * (MW + MGAP), 'MALININ 114.81',
  'Ilia Malinin breaks Chen\'s 113.97 in the NHK Trophy short program in Tokyo. Leads Sato by 18.03.',
  'REUTERS - AP', 'CONFIRMED', drawSkater);

/* ALSO TODAY */
const AY = 702;
drawText(M, AY, 'ALSO TODAY', 2, INK, { bold: true });
rect(M, AY + 18, CW, 2, RED);
const REG_COL = { 'EU': BLUE, 'AM': RED, 'AP': TEAL, 'ME': ORANGE, 'AF': GREEN, 'TE': PURPLE, 'SP': GOLD };
const ALSO_LEFT = [
  ['AM', 'MAMDANI: surgery done in 70 min, full recovery expected. Back to work Monday.'],
  ['EU', '155 DRONES: Russia fires 155 overnight; 110 downed; 1 killed in Zaporizhzhia.'],
  ['AF', 'KENYA: cult leader Mackenzie guilty of manslaughter of 123 followers.'],
  ['AM', 'BLACK FRIDAY: US online sales cross $13B; Thanksgiving $7.1B, a record.'],
  ['EU', 'DWP OFFLINE: UK welfare sites down after a cyber incident; payments OK.'],
  ['EU', 'ZIRCON SUB: Putin commissions the Perm, first Zircon-armed submarine.'],
  ['AP', 'BOGOR: search ends for 14 trapped miners; 13 dead; site too dangerous.'],
  ['TE', 'OPENAI vs APPLE: OpenAI countersues over trade secrets; trial Jul 2027.'],
  ['AP', 'OCTOPUS HACKED: 30,000 users and merchants hit in Hong Kong; cards safe.'],
  ['AM', 'BRAZIL: jobless rate 5.1%, a record low; 103.7M people in work.'],
];
const ALSO_RIGHT = [
  ['AM', 'CANADA: top court upholds Quebec\'s Bill 21 religious-symbols ban.'],
  ['EU', 'GERMANY: Bundestag passes a record 556BN euro budget for 2027.'],
  ['AF', 'UGANDA: Africa\'s first mRNA Ebola vaccine trial opens; 224 volunteers.'],
  ['AM', 'MEXICO: files a formal complaint with the US over the DEA tip line.'],
  ['EU', 'KYIV: offers a Black Sea ceasefire to protect grain; awaits Russia.'],
  ['ME', 'GAZA: strike kills 2 MSF staff at a clinic; 17 MSF dead in the war.'],
  ['AP', 'INDIA: cabinet clears a bill to expand parliament 50%, to 850 seats.'],
  ['SP', 'AFLW: North Melbourne beat Melbourne 44-18 for a historic three-peat.'],
  ['EU', 'NORSE: Atlantic files for bankruptcy; all flights off, 12 Dreamliners.'],
  ['TE', 'CLOUD ONE: Reuters reports hackers breached the USAF cloud platform.'],
];
function alsoColumn(x, items) {
  let y = AY + 28;
  const maxW = 487 - 16;
  for (const it of items) {
    rect(x, y + 1, 8, 8, REG_COL[it[0]]);
    const n = drawWrapped(x + 14, y, it[1], 1, INK, maxW, 9);
    y += n * 9 + 7;
  }
  return y;
}
alsoColumn(M, ALSO_LEFT);
alsoColumn(M + 497, ALSO_RIGHT);

/* Footer */
const FY = 948;
rect(M, FY, CW, 2, INK);
drawText(M, FY + 8, 'DATE CHECK - NOT FRIDAY:', 1, RED, { bold: true });
drawWrapped(M, FY + 20, 'Kuwait drone strike (Thu) - Ibiza tanker (25-26 Nov) - Depardieu ruling (Thu) - Hong Kong fire anniversary (Thu) - SpaceX $18BN gift (Wed-Thu) - Mali 300 Russians (24 Nov) - Synagogue plot arrests (Thu) - Trump-G20 + Kim (Thu) - AI gigafactories (14 Nov) - Ebola data (Thu).', 1, INK, 636, 9);
drawText(M + 660, FY + 8, 'HOW SURE:', 1, RED, { bold: true });
drawWrapped(M + 660, FY + 20, 'CONFIRMED = 2+ sources - OFFICIAL = government or authority - CLAIMED = said, not proven - CLAIM = unverified, treat with care.', 1, INK, CW - 660, 9);
drawText(0, FY + 56, 'ALL STORIES FRIDAY 27 NOV 2026 (UTC) UNLESS MARKED - SOURCES: REUTERS - AP - BBC - AFP - CENTCOM - GOV.UK - IBGE - AND MORE', 1, GREY, { center: 512 });

/* ---------------- Write ---------------- */
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
fs.mkdirSync(outDir, { recursive: true });
const png = encodePNG(W, H, img);
const outPath = path.join(outDir, 'entry.png');
fs.writeFileSync(outPath, png);
const sha = crypto.createHash('sha256').update(png).digest('hex');
console.log('wrote ' + outPath + ' ' + png.length + ' bytes sha256=' + sha);
