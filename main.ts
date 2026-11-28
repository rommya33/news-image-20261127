// news-image-20261127 v3 — "The World in One Day" (broadsheet infographic edition)
// Node 22, stdlib only. Draws a 1024x1024 newspaper-style infographic summing
// up Friday 27 November 2026, from research/brief.md, research/brief-v2.md
// and research/brief-v3.md. Deterministic: no clock, no network, no random.
// Template: masthead + serif headline + region pills + UTC timeline + 3
// illustrated heroes + 10 illustrated medium cards + dark "THE DAY IN
// NUMBERS" sidebar + world map with numbered pins + numbered ALSO ON FRIDAY
// list + DATE CHECK footer + HOW SURE legend. Every card carries a status
// label (CONFIRMED / REPORTED / CLAIM / OFFICIAL) and a source.
// All text is drawn with a hand-built vector stroke font (serif display +
// clean sans), anti-aliased by supersampling — no bitmap font, no font files.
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
const GREEN = [28, 110, 62];
const LGREEN = [214, 232, 214];
const LBLUE = [222, 232, 238];
const CREAM = [250, 246, 236];
const BROWN = [122, 84, 52];
const ORANGE = [196, 96, 24];
const SKY = [140, 180, 205];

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
function blendPx(x: number, y: number, c: number[], a: number) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  if (a >= 1) { setPx(x, y, c); return; }
  const i = (y * W + x) * 3;
  px[i] = Math.round(px[i] * (1 - a) + c[0] * a);
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + c[1] * a);
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + c[2] * a);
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
function poly(pts: [number, number][], c: number[]) {
  // filled polygon (scanline via triangle fan from centroid)
  let cx = 0, cy = 0;
  for (const [x, y] of pts) { cx += x; cy += y; }
  cx /= pts.length; cy /= pts.length;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    tri(Math.round(cx), Math.round(cy), Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2), c);
  }
}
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
function disc(cx: number, cy: number, r: number, c: number[], a = 1) {
  // anti-aliased-ish filled disc (edge blend)
  for (let y = -r - 1; y <= r + 1; y++)
    for (let x = -r - 1; x <= r + 1; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= r) blendPx(cx + x, cy + y, c, a);
      else if (d <= r + 1) blendPx(cx + x, cy + y, c, a * (r + 1 - d));
    }
}

// ---------- vector stroke font ----------
// Glyphs as polylines on a 12x14 grid (cap height 14, baseline 14,
// descenders to 18). adv = advance width in grid units.
type Glyph = { adv: number; strokes: number[][] };
const VF: Record<string, Glyph> = {
  A: { adv: 12, strokes: [[1, 14, 6, 0, 11, 14], [3.5, 9, 8.5, 9]] },
  B: { adv: 11, strokes: [[1, 0, 1, 14], [1, 0, 7, 0, 9, 2, 9, 5, 7, 7, 1, 7], [1, 7, 7, 7, 9, 9, 9, 12, 7, 14, 1, 14]] },
  C: { adv: 11, strokes: [[10, 3, 8, 0, 4, 0, 1, 3, 1, 11, 4, 14, 8, 14, 10, 11]] },
  D: { adv: 11, strokes: [[1, 0, 1, 14, 6, 14, 9, 11, 9, 3, 6, 0, 1, 0]] },
  E: { adv: 10, strokes: [[10, 0, 1, 0, 1, 14, 10, 14], [1, 7, 7, 7]] },
  F: { adv: 10, strokes: [[10, 0, 1, 0, 1, 14], [1, 7, 7, 7]] },
  G: { adv: 11, strokes: [[10, 3, 8, 0, 4, 0, 1, 3, 1, 11, 4, 14, 8, 14, 10, 12, 10, 8, 6, 8]] },
  H: { adv: 11, strokes: [[1, 0, 1, 14], [10, 0, 10, 14], [1, 7, 10, 7]] },
  I: { adv: 5, strokes: [[2.5, 0, 2.5, 14], [0.5, 0, 4.5, 0], [0.5, 14, 4.5, 14]] },
  J: { adv: 10, strokes: [[9, 0, 9, 11, 7, 14, 3, 14, 1, 12]] },
  K: { adv: 11, strokes: [[1, 0, 1, 14], [10, 0, 2, 7.5, 10, 14]] },
  L: { adv: 10, strokes: [[1, 0, 1, 14, 10, 14]] },
  M: { adv: 12, strokes: [[1, 14, 1, 0, 6, 9, 11, 0, 11, 14]] },
  N: { adv: 11, strokes: [[1, 14, 1, 0, 10, 14, 10, 0]] },
  O: { adv: 12, strokes: [[8, 0, 4, 0, 1, 3, 1, 11, 4, 14, 8, 14, 11, 11, 11, 3, 8, 0]] },
  P: { adv: 11, strokes: [[1, 14, 1, 0, 7, 0, 9, 2, 9, 5, 7, 7, 1, 7]] },
  Q: { adv: 12, strokes: [[8, 0, 4, 0, 1, 3, 1, 11, 4, 14, 8, 14, 11, 11, 11, 3, 8, 0], [7, 10, 11, 14]] },
  R: { adv: 11, strokes: [[1, 14, 1, 0, 7, 0, 9, 2, 9, 5, 7, 7, 1, 7], [4, 7, 10, 14]] },
  S: { adv: 11, strokes: [[10, 3, 8, 0, 4, 0, 1, 2, 1, 6, 3, 8, 8, 8, 10, 10, 10, 12, 8, 14, 4, 14, 1, 12]] },
  T: { adv: 11, strokes: [[1, 0, 11, 0], [6, 0, 6, 14]] },
  U: { adv: 11, strokes: [[1, 0, 1, 11, 3, 14, 8, 14, 10, 11, 10, 0]] },
  V: { adv: 11, strokes: [[1, 0, 5.5, 14, 10, 0]] },
  W: { adv: 12, strokes: [[1, 0, 3, 14, 6, 7, 9, 14, 11, 0]] },
  X: { adv: 11, strokes: [[1, 0, 10, 14], [10, 0, 1, 14]] },
  Y: { adv: 11, strokes: [[1, 0, 5.5, 7, 10, 0], [5.5, 7, 5.5, 14]] },
  Z: { adv: 11, strokes: [[1, 0, 10, 0, 1, 14, 10, 14]] },
  "0": { adv: 11, strokes: [[8, 0, 4, 0, 1, 3, 1, 11, 4, 14, 8, 14, 10, 11, 10, 3, 8, 0], [9, 2, 2, 12]] },
  "1": { adv: 6, strokes: [[3, 0, 3, 14], [0.5, 3, 3, 0], [1, 14, 5, 14]] },
  "2": { adv: 11, strokes: [[1, 3, 3, 0, 8, 0, 10, 2, 10, 5, 8, 8, 1, 14, 10, 14]] },
  "3": { adv: 11, strokes: [[1, 2, 3, 0, 8, 0, 10, 2, 10, 5, 8, 7, 3, 7], [6, 7, 9, 7, 10, 9, 10, 12, 8, 14, 3, 14, 1, 12]] },
  "4": { adv: 11, strokes: [[8, 0, 8, 14], [1, 10, 10, 10], [8, 0, 1, 10]] },
  "5": { adv: 11, strokes: [[10, 0, 1, 0, 1, 6, 3, 8, 8, 8, 10, 10, 10, 12, 8, 14, 3, 14, 1, 12]] },
  "6": { adv: 11, strokes: [[9, 1, 6, 0, 3, 1, 1, 4, 1, 11, 3, 14, 8, 14, 10, 12, 10, 9, 8, 7, 3, 7, 1, 9]] },
  "7": { adv: 11, strokes: [[1, 0, 10, 0, 5, 14]] },
  "8": { adv: 11, strokes: [[4, 0, 8, 0, 10, 2, 10, 5, 8, 7, 4, 7, 2, 5, 2, 2, 4, 0], [4, 7, 8, 7, 10, 9, 10, 12, 8, 14, 4, 14, 2, 12, 2, 9, 4, 7]] },
  "9": { adv: 11, strokes: [[2, 13, 5, 14, 8, 13, 10, 10, 10, 3, 8, 0, 3, 0, 1, 2, 1, 5, 3, 7, 8, 7]] },
  " ": { adv: 5, strokes: [] },
  ".": { adv: 5, strokes: [[2.5, 13.5, 2.5, 13.5]] },
  ",": { adv: 5, strokes: [[2.5, 13, 2.5, 15, 1, 17.5]] },
  ":": { adv: 5, strokes: [[2.5, 5, 2.5, 5], [2.5, 11, 2.5, 11]] },
  ";": { adv: 5, strokes: [[2.5, 5, 2.5, 5], [2.5, 11, 2.5, 13, 1, 16]] },
  "!": { adv: 5, strokes: [[2.5, 0, 2.5, 10], [2.5, 13, 2.5, 13]] },
  "?": { adv: 9, strokes: [[1, 3, 3, 0, 7, 0, 9, 2, 9, 5, 7, 7, 5, 8, 5, 10], [5, 13, 5, 13]] },
  "-": { adv: 9, strokes: [[1, 7, 9, 7]] },
  "'": { adv: 4, strokes: [[2, 0, 2, 4, 1, 5]] },
  '"': { adv: 7, strokes: [[2, 0, 2, 4, 1, 5], [5, 0, 5, 4, 4, 5]] },
  "(": { adv: 6, strokes: [[4, 0, 2, 3, 2, 11, 4, 14]] },
  ")": { adv: 6, strokes: [[2, 0, 4, 3, 4, 11, 2, 14]] },
  "/": { adv: 9, strokes: [[8, 0, 2, 14]] },
  "%": { adv: 13, strokes: [[2, 0, 4, 0, 4, 4, 2, 4, 2, 0], [9, 10, 11, 10, 11, 14, 9, 14, 9, 10], [11, 0, 2, 14]] },
  $: { adv: 11, strokes: [[10, 3, 8, 0, 4, 0, 1, 2, 1, 6, 3, 8, 8, 8, 10, 10, 10, 12, 8, 14, 4, 14, 1, 12], [6, -1, 6, 15]] },
  "€": { adv: 11, strokes: [[10, 3, 8, 0, 4, 0, 1, 3, 1, 11, 4, 14, 8, 14, 10, 11], [1, 5, 7, 5], [1, 9, 7, 9]] },
  "+": { adv: 10, strokes: [[1, 7, 9, 7], [5, 2, 5, 12]] },
  "=": { adv: 10, strokes: [[1, 5, 9, 5], [1, 10, 9, 10]] },
  "&": { adv: 11, strokes: [[8, 0, 5, 0, 2, 2, 2, 5, 5, 8, 9, 8, 10, 6, 10, 3, 8, 1, 6, 1], [5, 8, 1, 14, 9, 14]] },
  "•": { adv: 6, strokes: [[3, 6, 3, 6]] },
  "·": { adv: 4, strokes: [[2, 7, 2, 7]] },
  "×": { adv: 10, strokes: [[2, 3, 8, 11], [8, 3, 2, 11]] },
  ">": { adv: 9, strokes: [[2, 2, 7, 7, 2, 12]] },
  "<": { adv: 9, strokes: [[7, 2, 2, 7, 7, 12]] },
  "~": { adv: 10, strokes: [[1, 8, 3, 5, 5, 8, 7, 5, 9, 8]] },
  "#": { adv: 11, strokes: [[4, 0, 3, 14], [8, 0, 7, 14], [1, 5, 10, 5], [1, 10, 10, 10]] },
};

function norm(s: string): string {
  return s
    .toUpperCase()
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[^A-Z0-9 .,;:!?\-'"()/%$€+=&•·×><~#]/g, "");
}

// ---------- anti-aliased text renderer (supersampled vector font) ----------
const SS = 3; // supersample factor
type Raster = { w: number; h: number; advPx: number; alpha: Uint8Array };
const glyphCache = new Map<string, Raster>();

function rasterizeGlyph(ch: string, size: number, serif: boolean, weight: number): Raster {
  const key = `${ch}|${size}|${serif ? 1 : 0}|${weight}`;
  const hit = glyphCache.get(key);
  if (hit) return hit;
  const g = VF[ch] ?? VF["?"];
  const scale = size / 14; // px per grid unit
  const sw = Math.max(1, size * weight); // stroke width in px
  const swSS = sw * SS;
  const rSS = swSS / 2;
  // buffer covers grid y -2..18 (20 units) and x -2..adv+2
  const bw = Math.ceil((g.adv + 4) * scale * SS) + 2;
  const bh = Math.ceil(20 * scale * SS) + 2;
  const buf = new Float32Array(bw * bh);
  const toBx = (x: number) => (x + 2) * scale * SS;
  const toBy = (y: number) => (y + 2) * scale * SS;
  const stamp = (cx: number, cy: number) => {
    const r = Math.ceil(rSS);
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(bw - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(bh - 1, Math.ceil(cy + r));
    for (let yy = y0; yy <= y1; yy++)
      for (let xx = x0; xx <= x1; xx++) {
        const dx = xx + 0.5 - cx, dy = yy + 0.5 - cy;
        if (dx * dx + dy * dy <= rSS * rSS) buf[yy * bw + xx] = 1;
      }
  };
  const drawSeg = (x0: number, y0: number, x1: number, y1: number) => {
    const dx = toBx(x1) - toBx(x0), dy = toBy(y1) - toBy(y0);
    const len = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.max(1, Math.ceil(len / 0.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      stamp(toBx(x0) + dx * t, toBy(y0) + dy * t);
    }
  };
  const drawPoly = (pts: number[]) => {
    for (let i = 0; i + 3 < pts.length + 1 && i + 3 <= pts.length - 1; i += 2) {
      drawSeg(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
    }
    if (pts.length === 2) stamp(toBx(pts[0]), toBy(pts[1])); // dot glyph
  };
  // serif ticks (display mode): horizontal bars at the ends of vertical stems
  const strokes: number[][] = g.strokes.map((s) => s.slice());
  if (serif) {
    for (const s of g.strokes) {
      for (let i = 0; i + 3 < s.length; i += 2) {
        const x0 = s[i], y0 = s[i + 1], x1 = s[i + 2], y1 = s[i + 3];
        if (Math.abs(x1 - x0) <= 0.5 && Math.abs(y1 - y0) >= 4) {
          strokes.push([x0 - 1.6, y0, x0 + 1.6, y0]);
          strokes.push([x1 - 1.6, y1, x1 + 1.6, y1]);
        }
      }
    }
  }
  for (const s of strokes) drawPoly(s);
  // downsample SSxSS -> alpha
  const w = Math.ceil(bw / SS), h = Math.ceil(bh / SS);
  const alpha = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let sum = 0, n = 0;
      for (let yy = y * SS; yy < Math.min(bh, (y + 1) * SS); yy++)
        for (let xx = x * SS; xx < Math.min(bw, (x + 1) * SS); xx++) {
          sum += buf[yy * bw + xx]; n++;
        }
      alpha[y * w + x] = Math.round((sum / n) * 255);
    }
  const out: Raster = { w, h, advPx: g.adv * scale, alpha };
  glyphCache.set(key, out);
  return out;
}

function textW(s: string, size: number): number {
  const t = norm(s);
  let w = 0;
  const scale = size / 14;
  for (const ch of t) w += (VF[ch] ?? VF["?"]).adv * scale;
  return w;
}
function drawText(s: string, x: number, y: number, size: number, c: number[], serif = false, weight = 0.1): void {
  const t = norm(s);
  const scale = size / 14;
  let cx = x;
  for (const ch of t) {
    const r = rasterizeGlyph(ch, size, serif, weight);
    const ox = Math.round(cx - 2 * scale);
    const oy = Math.round(y - 2 * scale);
    for (let yy = 0; yy < r.h; yy++)
      for (let xx = 0; xx < r.w; xx++) {
        const a = r.alpha[yy * r.w + xx];
        if (a) blendPx(ox + xx, oy + yy, c, a / 255);
      }
    cx += r.advPx;
  }
}
function drawTextC(s: string, cx: number, y: number, size: number, c: number[], serif = false, weight = 0.1): void {
  drawText(s, Math.round(cx - textW(s, size) / 2), y, size, c, serif, weight);
}
function drawTextR(s: string, xRight: number, y: number, size: number, c: number[], serif = false, weight = 0.1): void {
  drawText(s, Math.round(xRight - textW(s, size)), y, size, c, serif, weight);
}
function wrap(s: string, maxW: number, size: number): string[] {
  const words = norm(s).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textW(test, size) <= maxW) cur = test;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(s: string, x: number, y: number, maxW: number, size: number, c: number[], lh?: number, serif = false, weight = 0.1): number {
  const lines = wrap(s, maxW, size);
  const step = lh ?? Math.round(size * 1.28);
  lines.forEach((ln, i) => drawText(ln, x, y + i * step, size, c, serif, weight));
  return y + lines.length * step;
}
function drawParaC(s: string, cx: number, y: number, maxW: number, size: number, c: number[], lh?: number, serif = false, weight = 0.1): number {
  const lines = wrap(s, maxW, size);
  const step = lh ?? Math.round(size * 1.28);
  lines.forEach((ln, i) => drawTextC(ln, cx, y + i * step, size, c, serif, weight));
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

// ---------- paper texture (deterministic hash noise, subtle) ----------
function paperTexture(density: number, amp: number) {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let h = (x * 374761393 + y * 668265263) >>> 0;
      h = (h ^ (h >>> 13)) >>> 0;
      if (h % 100 < density) {
        const d = ((h >>> 8) % (2 * amp + 1)) - amp;
        const i = (y * W + x) * 3;
        px[i] = Math.max(0, Math.min(255, px[i] + d));
        px[i + 1] = Math.max(0, Math.min(255, px[i + 1] + d));
        px[i + 2] = Math.max(0, Math.min(255, px[i + 2] + d));
      }
    }
}

// ---------- illustration helpers ----------
function seatChart(cx: number, cyBase: number, rOuter: number, nCoal: number, nTotal: number) {
  // hemicycle parliament chart: outer 56, middle 44, inner 30 = 130 seats
  const arcs = [56, 44, 30];
  const radii = [rOuter, rOuter * 0.68, rOuter * 0.38];
  let idx = 0;
  for (let a = 0; a < arcs.length; a++) {
    for (let i = 0; i < arcs[a]; i++) {
      const ang = Math.PI - ((i + 0.5) / arcs[a]) * Math.PI;
      const x = cx + radii[a] * Math.cos(ang);
      const y = cyBase - radii[a] * Math.sin(ang);
      disc(Math.round(x), Math.round(y), 3, idx < nCoal ? BLUE : RED);
      idx++;
    }
  }
  // centre aisle line
  line(cx - Math.round(rOuter * 0.18), cyBase, cx + Math.round(rOuter * 0.18), cyBase, GREY, 1);
}
function lineChart(x: number, y: number, w: number, h: number, pts: number[], lineC: number[], fillC: number[]) {
  // grid
  for (let g = 1; g <= 3; g++) hline(x, y + Math.round((h * g) / 4), w, [210, 210, 200], 1);
  // area fill
  const area: [number, number][] = [];
  pts.forEach((p, i) => area.push([x + Math.round((i * w) / (pts.length - 1)), y + h - Math.round(p * h)]));
  area.push([x + w, y + h]);
  area.push([x, y + h]);
  poly(area, fillC);
  // line + dots
  for (let i = 0; i < pts.length - 1; i++) {
    const x0 = x + Math.round((i * w) / (pts.length - 1));
    const y0 = y + h - Math.round(pts[i] * h);
    const x1 = x + Math.round(((i + 1) * w) / (pts.length - 1));
    const y1 = y + h - Math.round(pts[i + 1] * h);
    line(x0, y0, x1, y1, lineC, 2);
  }
  pts.forEach((p, i) => {
    disc(x + Math.round((i * w) / (pts.length - 1)), y + h - Math.round(p * h), 2, lineC);
  });
}
function barChart(x: number, y: number, w: number, h: number, vals: number[], c: number[]) {
  const bw = Math.floor(w / vals.length);
  vals.forEach((v, i) => {
    const bh = Math.round(v * h);
    rect(x + i * bw + 2, y + h - bh, bw - 4, bh, c);
  });
  hline(x, y + h, w, INK, 1);
}
function drawShip(x: number, y: number, w: number, h: number) {
  // sea
  rect(x, y + h - 12, w, 12, SKY);
  line(x, y + h - 8, x + w, y + h - 8, WHITE, 1);
  line(x, y + h - 4, x + w, y + h - 4, WHITE, 1);
  // hull
  rect(x + 8, y + h - 26, w - 26, 14, INK);
  tri(x + w - 18, y + h - 26, x + w - 2, y + h - 26, x + w - 18, y + h - 12, INK);
  // superstructure + funnel
  rect(x + Math.round(w * 0.45), y + h - 40, Math.round(w * 0.28), 14, WHITE);
  frame(x + Math.round(w * 0.45), y + h - 40, Math.round(w * 0.28), 14, INK, 1);
  rect(x + Math.round(w * 0.74), y + h - 46, 8, 20, RED);
  // mast
  line(x + Math.round(w * 0.2), y + h - 26, x + Math.round(w * 0.2), y + h - 44, INK, 2);
  // disabled mark on stern
  ring(x + 16, y + h - 19, 6, 2, RED);
  line(x + 12, y + h - 23, x + 20, y + h - 15, RED, 2);
  line(x + 20, y + h - 23, x + 12, y + h - 15, RED, 2);
}
function drawSkater(x: number, y: number, w: number, h: number) {
  // ice rink
  rect(x, y + h - 10, w, 10, LBLUE);
  hline(x, y + h - 10, w, WHITE, 1);
  // skater pictogram (arabesque) + ice trail
  const cx = x + Math.round(w * 0.45), top = y + 6;
  disc(cx, top, 5, INK);
  line(cx, top + 5, cx, top + 20, INK, 4);
  line(cx, top + 10, cx - 15, top + 4, INK, 3);
  line(cx, top + 10, cx + 16, top + 14, INK, 3);
  line(cx, top + 20, cx - 3, top + 38, INK, 4);
  line(cx, top + 20, cx + 18, top + 6, INK, 3);
  line(x + 8, y + h - 4, x + Math.round(w * 0.55), y + h - 4, WHITE, 1);
  star(x + w - 16, y + 12, 7, GOLD);
}
function drawGavel(x: number, y: number, w: number, h: number) {
  // sound block
  rect(x + 10, y + h - 12, w - 20, 8, BROWN);
  // gavel head (diagonal)
  line(x + 18, y + 12, x + w - 18, y + 26, BROWN, 8);
  // handle
  line(x + Math.round(w * 0.55), y + 20, x + w - 10, y + h - 12, BROWN, 4);
}
function drawShield(x: number, y: number, w: number, h: number) {
  const cx = x + Math.round(w / 2);
  rect(cx - 16, y + 2, 32, 24, BLUE);
  tri(cx - 16, y + 26, cx + 16, y + 26, cx, y + 40, BLUE);
  star(cx, y + 14, 7, [255, 204, 0]);
  // flag stripes below
  rect(x + 6, y + h - 8, Math.round((w - 12) / 2), 6, BLUE);
  rect(x + 6 + Math.round((w - 12) / 2), y + h - 8, Math.round((w - 12) / 2), 6, [255, 204, 0]);
}
function drawCloud(x: number, y: number, w: number, h: number) {
  circle(x + 34, y + 18, 12, DARKBLUE);
  circle(x + 52, y + 12, 15, DARKBLUE);
  circle(x + 68, y + 20, 11, DARKBLUE);
  rect(x + 26, y + 18, 52, 10, DARKBLUE);
  line(x + 34, y + 30, x + 30, y + 42, BLUE, 2);
  line(x + 50, y + 30, x + 46, y + 42, BLUE, 2);
  line(x + 66, y + 30, x + 62, y + 42, BLUE, 2);
  // lightning
  poly([[x + 84, y + 6], [x + 78, y + 22], [x + 84, y + 22], [x + 78, y + 40], [x + 90, y + 18], [x + 84, y + 18]], [255, 204, 0]);
}
function drawBoot(x: number, y: number, w: number, h: number) {
  poly([[x + 16, y + 8], [x + 34, y + 8], [x + 34, y + 28], [x + 52, y + 34], [x + 52, y + 44], [x + 12, y + 44], [x + 12, y + 40], [x + 16, y + 40]], BROWN);
  rect(x + 12, y + 44, 42, 4, INK);
  line(x + 62, y + 12, x + 68, y + 20, TEAL, 3);
  line(x + 68, y + 20, x + 80, y + 4, TEAL, 3);
}
function drawDrone(x: number, y: number, w: number, h: number) {
  const cx = x + Math.round(w / 2), cy = y + Math.round(h / 2);
  rect(cx - 12, cy - 5, 24, 10, INK);
  disc(cx, cy, 3, RED);
  line(cx - 12, cy - 2, cx - 30, cy - 12, INK, 2);
  line(cx + 12, cy - 2, cx + 30, cy - 12, INK, 2);
  line(cx - 12, cy + 2, cx - 30, cy + 12, INK, 2);
  line(cx + 12, cy + 2, cx + 30, cy + 12, INK, 2);
  hline(cx - 38, cy - 14, 16, GREY, 2);
  hline(cx + 22, cy - 14, 16, GREY, 2);
  hline(cx - 38, cy + 14, 16, GREY, 2);
  hline(cx + 22, cy + 14, 16, GREY, 2);
}
function drawTag(x: number, y: number, w: number, h: number) {
  poly([[x + 14, y + 8], [x + 52, y + 8], [x + 66, y + 24], [x + 52, y + 40], [x + 14, y + 40], [x + 6, y + 24]], RED);
  disc(x + 16, y + 24, 3, PAPER);
  drawText("$", x + 30, y + 14, 18, WHITE, true, 0.12);
}
function drawPumpjack(x: number, y: number, w: number, h: number) {
  rect(x + 6, y + h - 8, w - 12, 6, INK);
  line(x + 26, y + h - 8, x + 44, y + 10, INK, 3);
  line(x + 62, y + h - 8, x + 44, y + 10, INK, 3);
  line(x + 16, y + 16, x + w - 12, y + 10, INK, 4);
  rect(x + 12, y + 14, 10, 8, INK);
  disc(x + w - 16, y + 22, 5, INK);
  line(x + 44, y + 10, x + 44, y + h - 8, GREY, 1);
}
function euDisc(cx: number, cy: number, r: number) {
  circle(cx, cy, r, BLUE);
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 12;
    star(cx + Math.round((r - 13) * Math.cos(a)), cy + Math.round((r - 13) * Math.sin(a)), 5, [255, 204, 0]);
  }
}

// ---------- world map ----------
function panel(x: number, y: number, w: number, h: number, bg: number[]) {
  rect(x, y, w, h, bg);
  frame(x, y, w, h, INK, 2);
}
function drawMap(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, LBLUE);
  const land: [number, number][][] = [
    [[18, 32], [30, 18], [55, 10], [85, 8], [110, 14], [135, 22], [150, 34], [142, 48], [128, 58], [118, 72], [104, 78], [96, 66], [80, 60], [60, 58], [40, 52], [24, 44]], // N America
    [[168, 6], [182, 4], [190, 12], [180, 20], [168, 16]], // Greenland
    [[128, 84], [152, 80], [162, 96], [158, 116], [146, 138], [134, 132], [126, 108], [120, 96]], // S America
    [[248, 18], [268, 8], [292, 10], [302, 20], [294, 32], [278, 38], [260, 34], [248, 26]], // Europe
    [[252, 44], [282, 40], [306, 48], [314, 64], [306, 84], [296, 106], [284, 116], [272, 104], [260, 82], [250, 62]], // Africa
    [[306, 12], [340, 4], [380, 4], [420, 10], [448, 20], [452, 34], [436, 48], [410, 58], [380, 64], [350, 58], [326, 46], [312, 30], [302, 20]], // Asia
    [[400, 70], [420, 68], [428, 78], [410, 82]], // SE Asia islands
    [[388, 100], [420, 96], [438, 106], [434, 122], [410, 128], [390, 118]], // Australia
    [[452, 128], [458, 126], [460, 134], [454, 136]], // New Zealand
  ];
  for (const c of land) poly(c.map(([px, py]) => [x + px, y + py] as [number, number]), [196, 202, 186]);
  const pins: [number, number][] = [
    [456, 131], // 1 NZ
    [122, 36], // 2 Wall St
    [268, 20], // 3 Brussels
    [330, 56], // 4 Hormuz
    [390, 38], // 5 China
    [292, 14], // 6 Ukraine
    [146, 58], // 7 Storm
    [134, 46], // 8 Mamdani
    [432, 30], // 9 Tokyo
    [290, 84], // 10 Kenya
    [88, 52], // 11 Black Friday
    [338, 70], // 12 Brent
    [282, 32], // 13 Drones
  ];
  pins.forEach(([px, py], i) => {
    disc(x + px, y + py, 7, RED);
    drawTextC(String(i + 1), x + px, y + py - 5, i + 1 >= 10 ? 8 : 9, WHITE, false, 0.12);
  });
}

// ---------- card helpers ----------
const STATUS_COLOR: Record<string, number[]> = {
  CONFIRMED: TEAL,
  REPORTED: BLUE,
  CLAIM: RED,
  OFFICIAL: INK,
};
function chip(x: number, y: number, label: string, color: number[]): number {
  const w = Math.round(textW(label, 8.5) + 10);
  rect(x, y, w, 13, color);
  drawText(label, x + 5, y + 1, 8.5, WHITE, false, 0.12);
  return w;
}
function numTag(x: number, y: number, n: number, r = 9) {
  disc(x, y, r, RED);
  drawTextC(String(n), x, y - 5, n >= 10 ? 8 : 10, WHITE, false, 0.12);
}
function hero(x: number, y: number, w: number, h: number, n: number, tint: number[], drawIllu: () => void, big: string, bigC: number[], head: string, sub: string, status: string, source: string) {
  panel(x, y, w, h, WHITE);
  rect(x + 2, y + 2, w - 4, 82, tint);
  drawIllu();
  numTag(x + 14, y + 14, n);
  chip(x + 12, y + 92, status, STATUS_COLOR[status]);
  drawTextR(source, x + w - 12, y + 93, 8.5, GREY, false, 0.1);
  drawText(big, x + 12, y + 108, 28, bigC, true, 0.13);
  drawText(head, x + 12, y + 140, 15, INK, true, 0.13);
  drawText(sub, x + 12, y + 162, 9.5, GREY, false, 0.1);
}
function medCard(x: number, y: number, w: number, h: number, n: number, tint: number[], drawIllu: () => void, head: string, sub: string, status: string, source: string) {
  panel(x, y, w, h, WHITE);
  rect(x + 2, y + 2, w - 4, 52, tint);
  drawIllu();
  numTag(x + 12, y + 12, n, 8);
  drawPara(head, x + 8, y + 60, w - 16, 12, INK, 15, true, 0.13);
  drawPara(sub, x + 8, y + 92, w - 16, 9, GREY, 11, false, 0.1);
  chip(x + 8, y + h - 18, status, STATUS_COLOR[status]);
  drawTextR(source, x + w - 8, y + h - 17, 8, GREY, false, 0.1);
}

// ---------- layout ----------
const MX = 20;

function draw() {
  fill(PAPER);
  hline(MX, 8, W - 2 * MX, INK, 3);

  // ----- masthead -----
  drawTextC("THE WORLD IN ONE DAY", W / 2, 16, 44, INK, true, 0.13);
  drawText("FRIDAY, 27 NOVEMBER 2026", MX, 68, 13, RED, true, 0.13);
  drawTextR("30 STORIES · 7 REGIONS", W - MX, 68, 13, INK, true, 0.13);
  hline(MX, 88, W - 2 * MX, INK, 1);

  // ----- region pills -----
  const pills = ["EUROPE 7", "ASIA-PACIFIC 5", "AMERICAS 5", "SPORT 4", "MIDDLE EAST 3", "MARKETS 2", "AFRICA 2", "WORLD 2"];
  const pillW = pills.map((p) => Math.round(textW(p, 11) + 16));
  const totalW = pillW.reduce((a, b) => a + b, 0) + 6 * (pills.length - 1);
  let px0 = Math.round((W - totalW) / 2);
  pills.forEach((p, i) => {
    rect(px0, 96, pillW[i], 20, INK);
    drawText(p, px0 + 8, 100, 11, WHITE, false, 0.11);
    px0 += pillW[i] + 6;
  });

  // ----- headline band -----
  drawTextC("ONE SEAT SHORT: NEW ZEALAND DEADLOCKED", W / 2, 124, 32, INK, true, 0.13);
  drawTextC("WALL ST BEST WEEK IN 19 MONTHS · EU BUDGET TALKS COLLAPSE · CHINA STOCKS +4.2%", W / 2, 162, 14, RED, false, 0.11);
  hline(MX, 184, W - 2 * MX, INK, 2);

  // ----- UTC timeline -----
  const tl: [string, string][] = [
    ["00:05", "ROCKET LAB 101ST LAUNCH"],
    ["00:30", "US OUTAGES PASS 961,000"],
    ["07:00", "CSI 300 CLOSES +4.2%"],
    ["07:45", "BRENT TOUCHES $97.71"],
    ["16:30", "MAMDANI SURGERY BEGINS"],
    ["23:44", "EU NO-DEAL CONFIRMED"],
  ];
  tl.forEach(([t, s], i) => {
    const x = MX + i * 164;
    drawText(t, x, 192, 12, RED, true, 0.13);
    drawPara(s, x, 208, 160, 9.5, INK, 12, false, 0.1);
  });
  hline(MX, 230, W - 2 * MX, INK, 1);

  // ----- heroes -----
  hero(20, 238, 240, 190, 1, LBLUE, () => {
    seatChart(140, 316, 46, 65, 130);
  }, "65/130", INK, "ONE SEAT SHORT", "OPPORTUNITY PARTY (7) DECIDES", "CONFIRMED", "AJP");
  hero(272, 238, 240, 190, 2, LGREEN, () => {
    lineChart(284, 248, 216, 62, [0.15, 0.22, 0.18, 0.3, 0.26, 0.42, 0.36, 0.55, 0.5, 0.68, 0.62, 0.82, 0.78, 0.95], GREEN, LGREEN);
  }, "+5.6%", GREEN, "BEST WEEK IN 19 MONTHS", "S&P +1.60% · NASDAQ +2.31%", "CONFIRMED", "AP · REUTERS");
  hero(524, 238, 240, 190, 3, LIGHT, () => {
    euDisc(592, 280, 36);
    // empty summit table with chairs
    rect(654, 296, 96, 8, BROWN);
    [660, 688, 716].forEach((cx) => rect(cx, 282, 16, 12, BROWN));
    [660, 688, 716].forEach((cx) => rect(cx, 306, 16, 12, BROWN));
  }, "€1.78T", RED, "15 HOURS, NO DEAL", "€45B LOAN TO DEC · DE COS TO ECB", "CONFIRMED", "XINHUA");

  // ----- medium cards, row 1 -----
  medCard(20, 436, 144, 138, 4, LBLUE, () => drawShip(28, 442, 128, 44), "US DISABLES BLOCKADE-RUNNER", "PROPULSION HIT, CREW SAFE — NO FIRE", "OFFICIAL", "REUTERS");
  medCard(170, 436, 144, 138, 5, LGREEN, () => barChart(178, 444, 128, 42, [0.2, 0.3, 0.26, 0.42, 0.55, 0.72, 0.95], GREEN), "CSI 300 JUMPS 4.2%", "BEST DAY IN 2 YEARS · CHIPS +19%", "CONFIRMED", "REUTERS");
  medCard(320, 436, 144, 138, 6, LIGHT, () => drawShield(348, 442, 88, 46), "US FOCUS COSTS LIVES", "PATRIOTS DELAYED · ~70% — CLAIMED", "CLAIM", "BBC");
  medCard(470, 436, 144, 138, 7, LBLUE, () => drawCloud(478, 440, 128, 48), "961,000+ WITHOUT POWER", "PA >235,000 · 400+ FLIGHTS OFF", "CONFIRMED", "REUTERS");
  medCard(620, 436, 144, 138, 8, LIGHT, () => drawBoot(652, 442, 80, 46), "MAMDANI OUT OF SURGERY", "70 MIN, SMOOTH · GRACIE MANSION", "CONFIRMED", "ENM NEWS");

  // ----- medium cards, row 2 -----
  medCard(20, 582, 144, 138, 9, LIGHT, () => drawSkater(28, 588, 128, 46), "MALININ 114.81, WORLD RECORD", "BREAKS CHEN'S 113.97 · +18.03", "CONFIRMED", "REUTERS");
  medCard(170, 582, 144, 138, 10, LIGHT, () => drawGavel(178, 588, 128, 46), "CULT LEADER GUILTY, 123 DEAD", "29 MORE GUILTY, 60 FREED", "OFFICIAL", "REUTERS");
  medCard(320, 582, 144, 138, 11, [250, 232, 214], () => drawTag(348, 588, 88, 46), "BLACK FRIDAY TOPS $13 BILLION", "$9.7B BY 6:30 PM, +12.8%", "REPORTED", "ADOBE");
  medCard(470, 582, 144, 138, 12, LIGHT, () => drawPumpjack(478, 588, 128, 46), "BRENT $97.71, CLOSES $95.44", "INTRADAY HIGH 07:45 GMT · WTI $83.08", "REPORTED", "REUTERS");
  medCard(620, 582, 144, 138, 13, LIGHT, () => drawDrone(628, 588, 128, 46), "155 DRONES, 110 SHOT DOWN", "83 JET SHAHEDS · 1 KILLED", "CONFIRMED", "KYIV POST");

  // ----- sidebar: THE DAY IN NUMBERS -----
  rect(772, 238, 232, 482, DARKBLUE);
  drawText("THE DAY IN NUMBERS", 784, 250, 13, WHITE, true, 0.13);
  hline(784, 270, 208, [120, 140, 170], 1);
  const nums: [string, string][] = [
    ["961,000+", "WITHOUT POWER · USA STORM"],
    ["65/130", "NZ COALITION SEATS · ONE SHORT"],
    ["+5.6%", "S&P 500 WEEK · BEST SINCE APR 2025"],
    ["$13B+", "BLACK FRIDAY ONLINE SALES"],
    ["155", "DRONES LAUNCHED OVERNIGHT"],
    ["123", "KENYA CULT MANSLAUGHTER VICTIMS"],
  ];
  nums.forEach(([n, l], i) => {
    const y = 282 + i * 74;
    drawText(n, 784, y, 23, WHITE, true, 0.13);
    drawPara(l, 784, y + 30, 208, 9, [200, 210, 220], 11, false, 0.1);
  });

  // ----- map panel -----
  panel(20, 728, 480, 184, WHITE);
  drawText("WHERE IT HAPPENED", 32, 736, 12, INK, true, 0.13);
  drawMap(30, 754, 460, 148);

  // ----- ALSO ON FRIDAY list -----
  panel(508, 728, 496, 184, WHITE);
  drawText("ALSO ON FRIDAY…", 520, 736, 12, INK, true, 0.13);
  const also: string[] = [
    "UN: 16 hunger hotspots",
    "Dark Eagle hypersonic battery",
    "S. Sudan lifts emergency, 4 states",
    "Rocket Lab: 101st launch",
    "54 asteroids pass; none a threat",
    "Kuwait: Marandi blames Ukraine",
    "Ibiza tanker: hull check; 1 dead",
    "Ukraine laser downs jet drone",
    "Spain votes Sunday",
    "Australia sanctions 2 IRGC-linked men",
    "IORA meets in New Delhi",
    "Sandpapergate probe ends",
    "NZ-India Test: Gill bowls first",
    "Gukesh-Sindarov Game 3 drawn",
    "France budget deadlocked",
    "ICE arrests $1M ticket winner",
    "Gaza: nine reported killed",
  ];
  also.forEach((s, i) => {
    const col = i < 9 ? 0 : 1;
    const row = i < 9 ? i : i - 9;
    const x = 520 + col * 250;
    const y = 758 + row * 16.5;
    drawText(String(14 + i), x, y, 8.5, RED, true, 0.13);
    drawText(s, x + 22, y, 8.5, INK, false, 0.1);
  });

  // ----- footer: DATE CHECK + HOW SURE -----
  hline(MX, 920, W - 2 * MX, INK, 2);
  drawText("DATE CHECK — STORIES WE LEFT OUT ON PURPOSE", MX, 928, 11, INK, true, 0.13);
  drawText("Kuwait drone strike — Thu 26 Nov · Macy's parade postponed — Thu 26 Nov · Trump invites Putin to G20 — Thu 26 Nov · Kim expands arsenal — Thu 26 Nov", MX, 946, 9.5, GREY, false, 0.1);
  drawText("Ebola 12,021 cases — Thu 26 Nov data · E5 + AI gigafactories — Fri 14 Nov · Brent 'breaks $95' — Thu 26 Nov · Black Friday $12.9B — Sept forecast", MX, 960, 9.5, GREY, false, 0.1);
  hline(MX, 976, W - 2 * MX, INK, 1);
  drawText("HOW SURE: • CONFIRMED — two or more sources • REPORTED — one strong source • CLAIM — unverified claim • OFFICIAL — government or court", MX, 982, 9.5, INK, false, 0.1);
  drawTextC("THE WORLD IN ONE DAY — FRIDAY 27 NOVEMBER 2026", W / 2, 1002, 10, GREY, false, 0.1);
  hline(MX, 1018, W - 2 * MX, INK, 2);

  // subtle paper texture for visual richness
  paperTexture(12, 2);
}

function main() {
  draw();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/entry.png`, encodePNG());
}

main();
