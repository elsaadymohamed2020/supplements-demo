'use client';

/* FORMETAK Wear + gym gear models.
   Garments are "ghost mannequin" shells: a flat silhouette is inflated into a soft pillow (front + back
   sheets) and painted with seams, ribs, folds and the FORMETAK print. Gear is built from lathe / tube /
   cylinder geometry. All procedural, no external assets (see models.tsx for the packaging line). */

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { FONT, bolt, canvas, grain, inkFor, lum, plastic, rounded, tex, V } from './kit';
import type { ModelSpec } from './models';

type P2 = [number, number];
type Mapper = { w: number; h: number; s: number; x: (v: number) => number; y: (v: number) => number };
type Pal = { ink: string; st: string; dark: boolean };

const VOLT = '#d6ec1f';
/** print colour on a garment: volt on dark, black on volt/white, white on mid tones */
export function printInk(hex: string) {
  const L = lum(hex);
  if (L < 70) return VOLT;
  if (L > 200) return '#0b0b0b';
  return '#f2f2ee';
}
const palette = (hex: string): Pal => ({
  ink: printInk(hex),
  st: lum(hex) < 140 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.24)',
  dark: lum(hex) < 140,
});
const smooth01 = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/* ---------- outline helpers ---------- */
class Path {
  pts: P2[];
  constructor(x: number, y: number) {
    this.pts = [[x, y]];
  }
  L(x: number, y: number) {
    this.pts.push([x, y]);
    return this;
  }
  Q(cx: number, cy: number, x: number, y: number, n = 14) {
    const [px, py] = this.pts[this.pts.length - 1];
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      this.pts.push([u * u * px + 2 * u * t * cx + t * t * x, u * u * py + 2 * u * t * cy + t * t * y]);
    }
    return this;
  }
}
const path = (x: number, y: number) => new Path(x, y);
const qpts = (p0: P2, c: P2, p1: P2, n = 24): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]] as P2;
  });
const fn = (f: (x: number) => number, a: number, b: number, n = 32): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const x = a + ((b - a) * i) / n;
    return [x, f(x)] as P2;
  });
const fx = (pts: P2[], k: number): P2[] => pts.map(([x, y]) => [x * k, y]);
/** right half drawn from the top centre (x = 0) clockwise to the bottom centre → full closed outline */
const mirror = (half: P2[]): P2[] => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y] as P2)];
function rrect(x0: number, y0: number, x1: number, y1: number, r: number): P2[] {
  const out: P2[] = [];
  const arc = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (i / 6) * (Math.PI / 2);
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  arc(x1 - r, y0 + r, -Math.PI / 2);
  arc(x1 - r, y1 - r, 0);
  arc(x0 + r, y1 - r, Math.PI / 2);
  arc(x0 + r, y0 + r, Math.PI);
  return out;
}
/** resample a closed outline to even spacing, then smooth it a touch (soft fabric corners) */
function even(pts: P2[], step = 0.025, passes = 4): P2[] {
  let out: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 1e-6) continue;
    const k = Math.max(1, Math.round(len / step));
    for (let j = 0; j < k; j++) out.push([ax + ((bx - ax) * j) / k, ay + ((by - ay) * j) / k]);
  }
  for (let p = 0; p < passes; p++) {
    const src = out;
    out = src.map(([x, y], i) => {
      const a = src[(i - 1 + src.length) % src.length];
      const b = src[(i + 1) % src.length];
      return [(a[0] + 2 * x + b[0]) / 4, (a[1] + 2 * y + b[1]) / 4] as P2;
    });
  }
  return out;
}
/** shift an open polyline sideways (positive = left of the travel direction) */
function offset(pts: P2[], d: number): P2[] {
  return pts.map(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    return [x - (ty / l) * d, y + (tx / l) * d] as P2;
  });
}
const area = (pts: P2[]) => pts.reduce((s, [x, y], i) => s + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0) / 2;
/** offset a closed outline outwards */
const outward = (pts: P2[], d: number) => offset(pts, area(pts) > 0 ? -d : d);

/* ---------- inflated garment shell ---------- */
type Inflate = { thick: number; round: number; back?: number; res?: number; depth?: (x: number, y: number) => number };

function inflate(poly: P2[], o: Inflate) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of poly) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const pad = 0.03;
  x0 -= pad;
  y0 -= pad;
  x1 += pad;
  y1 += pad;
  const W = x1 - x0;
  const H = y1 - y0;
  const cell = Math.max(W, H) / (o.res ?? 200);
  const nx = Math.ceil(W / cell) + 1;
  const ny = Math.ceil(H / cell) + 1;
  const N = nx * ny;
  const P = new Float32Array(N * 2);
  const Z = new Float32Array(N);
  const S = new Uint8Array(N); // 0 unused · 1 inside · 2 snapped onto the outline
  const n = poly.length;
  const ax = new Float64Array(n);
  const ay = new Float64Array(n);
  const dx = new Float64Array(n);
  const dy = new Float64Array(n);
  const l2 = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const [px, py] = poly[k];
    const [qx, qy] = poly[(k + 1) % n];
    ax[k] = px;
    ay[k] = py;
    dx[k] = qx - px;
    dy[k] = qy - py;
    l2[k] = dx[k] * dx[k] + dy[k] * dy[k] || 1e-12;
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * cell;
      const y = y0 + j * cell;
      const v = j * nx + i;
      let best = Infinity;
      let qx = x;
      let qy = y;
      let inside = false;
      for (let k = 0; k < n; k++) {
        const sy = ay[k];
        const ey = sy + dy[k];
        if (sy > y !== ey > y && x < (dx[k] * (y - sy)) / dy[k] + ax[k]) inside = !inside;
        let t = ((x - ax[k]) * dx[k] + (y - sy) * dy[k]) / l2[k];
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = ax[k] + t * dx[k];
        const cy = sy + t * dy[k];
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (d2 < best) {
          best = d2;
          qx = cx;
          qy = cy;
        }
      }
      const d = Math.sqrt(best);
      if (inside) {
        S[v] = 1;
        P[v * 2] = x;
        P[v * 2 + 1] = y;
        const t = Math.min(d / o.round, 1);
        const edge = Math.sqrt(1 - (1 - t) * (1 - t));
        const dome = 0.8 + 0.2 * smooth01(d / (o.round * 4));
        const ripple = 1 + 0.05 * Math.sin(x * 6.3 + y * 2.1) * Math.sin(y * 4.7 - x * 1.3);
        Z[v] = o.thick * edge * dome * ripple * (o.depth ? o.depth(x, y) : 1);
      } else if (d < cell * 1.5) {
        S[v] = 2;
        P[v * 2] = qx;
        P[v * 2 + 1] = qy;
      }
    }
  }
  const idx: number[] = [];
  const tri = (a: number, b: number, c: number) => {
    if (!S[a] || !S[b] || !S[c]) return;
    if (S[a] === 2 && S[b] === 2 && S[c] === 2) return;
    const ar = (P[b * 2] - P[a * 2]) * (P[c * 2 + 1] - P[a * 2 + 1]) - (P[b * 2 + 1] - P[a * 2 + 1]) * (P[c * 2] - P[a * 2]);
    if (ar <= cell * cell * 1e-3) return;
    idx.push(a, b, c);
  };
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      tri(a, a + 1, a + nx + 1);
      tri(a, a + nx + 1, a + nx);
    }
  }
  const back = o.back ?? 0.7;
  const pos = new Float32Array(N * 6);
  const uv = new Float32Array(N * 4);
  for (let v = 0; v < N; v++) {
    const x = P[v * 2];
    const y = P[v * 2 + 1];
    const u = (x - x0) / W;
    const w = (y - y0) / H;
    pos[v * 3] = x;
    pos[v * 3 + 1] = y;
    pos[v * 3 + 2] = Z[v];
    pos[(N + v) * 3] = x;
    pos[(N + v) * 3 + 1] = y;
    pos[(N + v) * 3 + 2] = -Z[v] * back;
    uv[v * 2] = u;
    uv[v * 2 + 1] = w;
    uv[(N + v) * 2] = u;
    uv[(N + v) * 2 + 1] = w;
  }
  const all = new Uint32Array(idx.length * 2);
  all.set(idx);
  for (let t = 0; t < idx.length; t += 3) {
    all[idx.length + t] = N + idx[t];
    all[idx.length + t + 1] = N + idx[t + 2];
    all[idx.length + t + 2] = N + idx[t + 1];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(all, 1));
  geo.addGroup(0, idx.length, 0);
  geo.addGroup(idx.length, idx.length, 1);
  geo.computeVertexNormals();
  return { geo, box: { x0, y0, x1, y1 } };
}

function mapper(box: { x0: number; y0: number; x1: number; y1: number }, max = 1600): Mapper {
  const W = box.x1 - box.x0;
  const H = box.y1 - box.y0;
  const s = max / Math.max(W, H);
  return { w: Math.round(W * s), h: Math.round(H * s), s, x: (v) => (v - box.x0) * s, y: (v) => (box.y1 - v) * s };
}

/* ---------- fabric materials ---------- */
let knitTex: THREE.Texture | null = null;
function knit() {
  if (knitTex) return knitTex;
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 4) {
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.fillRect(x, 0, 2, 128);
  }
  grain(g, 128, 128, 0.3);
  knitTex = new THREE.CanvasTexture(c);
  knitTex.wrapS = knitTex.wrapT = THREE.RepeatWrapping;
  knitTex.repeat.set(8, 8);
  return knitTex;
}
function fabric(map: THREE.Texture, accent: string, rough = 0.9, bump = 0.7) {
  return new THREE.MeshPhysicalMaterial({
    map,
    roughness: rough,
    sheen: 1,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(accent).lerp(new THREE.Color('#ffffff'), 0.35),
    bumpMap: knit(),
    bumpScale: bump,
  });
}

/* ---------- painting helpers (model units → canvas px) ---------- */
function trace(g: CanvasRenderingContext2D, M: Mapper, pts: P2[], close = false) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(M.x(x), M.y(y)) : g.moveTo(M.x(x), M.y(y))));
  if (close) g.closePath();
}
function line(g: CanvasRenderingContext2D, M: Mapper, pts: P2[], color: string, w: number, dash = false, close = false) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = w * M.s;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (dash) g.setLineDash([0.02 * M.s, 0.013 * M.s]);
  trace(g, M, pts, close);
  g.stroke();
  g.restore();
}
function fill(g: CanvasRenderingContext2D, M: Mapper, pts: P2[], color: string) {
  g.save();
  g.fillStyle = color;
  trace(g, M, pts, true);
  g.fill();
  g.restore();
}
/** soft blurred crease (dark) or highlight (light) */
function fold(g: CanvasRenderingContext2D, M: Mapper, pts: P2[], w: number, a: number, light = false) {
  g.save();
  g.filter = `blur(${Math.round(w * M.s * 0.5)}px)`;
  g.strokeStyle = light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
  g.lineWidth = w * M.s;
  g.lineCap = 'round';
  trace(g, M, pts);
  g.stroke();
  g.restore();
}
/** sewn seam: a crease line plus a row of stitches beside it */
function seam(g: CanvasRenderingContext2D, M: Mapper, pts: P2[], P: Pal, d = 0.022) {
  line(g, M, pts, 'rgba(0,0,0,0.3)', 0.01);
  line(g, M, offset(pts, d), P.st, 0.006, true);
}
/** ribbed knit band (cuffs, hems, waistbands) */
function ribs(g: CanvasRenderingContext2D, M: Mapper, x0: number, y0: number, x1: number, y1: number, a = 0.16) {
  const X0 = M.x(x0);
  const X1 = M.x(x1);
  const Y0 = M.y(y1);
  const Y1 = M.y(y0);
  g.save();
  g.fillStyle = `rgba(0,0,0,${a * 0.6})`;
  g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  const step = 0.02 * M.s;
  for (let x = X0; x < X1; x += step) {
    g.fillStyle = `rgba(0,0,0,${a})`;
    g.fillRect(x, Y0, step * 0.35, Y1 - Y0);
    g.fillStyle = `rgba(255,255,255,${a * 0.35})`;
    g.fillRect(x + step * 0.5, Y0, step * 0.2, Y1 - Y0);
  }
  g.restore();
}
/** the inside of the garment seen through an opening (collar, hood) */
function inner(g: CanvasRenderingContext2D, M: Mapper, region: P2[]) {
  g.save();
  trace(g, M, region, true);
  g.fillStyle = 'rgba(0,0,0,0.52)';
  g.fill();
  g.clip();
  g.filter = `blur(${Math.round(0.03 * M.s)}px)`;
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.lineWidth = 0.06 * M.s;
  trace(g, M, region, true);
  g.stroke();
  g.restore();
}
/** woven size tag inside the back neck */
function tag(g: CanvasRenderingContext2D, M: Mapper, x: number, y: number) {
  const w = 0.17 * M.s;
  const h = 0.075 * M.s;
  g.save();
  g.fillStyle = '#e8e7e1';
  g.fillRect(M.x(x) - w / 2, M.y(y) - h / 2, w, h);
  g.fillStyle = '#111';
  g.font = `400 ${Math.round(h * 0.62)}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('FORMETAK', M.x(x), M.y(y) + h * 0.04);
  g.restore();
}
function word(g: CanvasRenderingContext2D, M: Mapper, cx: number, cy: number, width: number, color: string, mirrorText = false, text = 'FORMETAK') {
  g.save();
  g.font = `400 100px ${FONT}`;
  const fs = (100 * width * M.s) / g.measureText(text).width;
  g.font = `400 ${fs}px ${FONT}`;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.translate(M.x(cx), M.y(cy));
  if (mirrorText) g.scale(-1, 1);
  g.fillText(text, 0, fs * 0.04);
  g.restore();
  return fs;
}
/** chest print: bolt + FORMETAK (+ optional spaced sub line) */
function wordmark(g: CanvasRenderingContext2D, M: Mapper, cx: number, cy: number, width: number, color: string, sub?: string) {
  const fs = word(g, M, cx, cy, width, color);
  const bs = fs / 30;
  g.save();
  g.fillStyle = color;
  bolt(g, M.x(cx) - 7 * bs, M.y(cy) - fs * 0.5 - 15.5 * bs, bs);
  if (sub) {
    g.globalAlpha = 0.85;
    g.font = `400 ${fs * 0.22}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(sub.split('').join(' '), M.x(cx), M.y(cy) + fs * 0.6);
  }
  g.restore();
}
function cord(g: CanvasRenderingContext2D, M: Mapper, pts: P2[], color: string) {
  line(g, M, offset(pts, -0.012), 'rgba(0,0,0,0.4)', 0.04);
  line(g, M, pts, color, 0.03);
  line(g, M, offset(pts, 0.006), 'rgba(255,255,255,0.28)', 0.007);
  line(g, M, pts.slice(-4), '#8f9297', 0.034);
}
function eyelet(g: CanvasRenderingContext2D, M: Mapper, x: number, y: number) {
  g.save();
  g.fillStyle = '#a3a7ad';
  g.beginPath();
  g.arc(M.x(x), M.y(y), 0.026 * M.s, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#0a0a0a';
  g.beginPath();
  g.arc(M.x(x), M.y(y), 0.014 * M.s, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
function dots(g: CanvasRenderingContext2D, M: Mapper, clip: P2[], step: number, r: number, color: string, skip?: (x: number, y: number) => boolean) {
  g.save();
  trace(g, M, clip, true);
  g.clip();
  g.fillStyle = color;
  let row = 0;
  for (let y = -2; y < 2.2; y += step * 0.866, row++) {
    for (let x = -2 + (row % 2) * step * 0.5; x < 2; x += step) {
      if (skip?.(x, y)) continue;
      g.beginPath();
      g.arc(M.x(x), M.y(y), r * M.s, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

/* ---------- garment library ---------- */
type Garment = Inflate & {
  lift: number;
  outline: () => P2[];
  paint: (g: CanvasRenderingContext2D, M: Mapper, s: ModelSpec, P: Pal) => void;
};
const parab = (x: number, half: number, low: number, high: number) => low + (high - low) * (x / half) ** 2;
/** sink the fabric where we look into the garment through the collar */
const neckRecess = (x: number, y: number, half: number, low: number, high: number, k = 0.5) => {
  if (Math.abs(x) >= half) return 1;
  const f = parab(x, half, low, high);
  return y <= f ? 1 : 1 - k * smooth01((y - f) / 0.07);
};
function crewCollar(g: CanvasRenderingContext2D, M: Mapper, P: Pal, half: number, low: number, high: number, top: number) {
  const front = fn((x) => parab(x, half, low, high), -half, half);
  const backLine = fn((x) => top - (top - high) * (x / half) ** 2, -half, half);
  inner(g, M, [...backLine, ...front.slice().reverse()]);
  tag(g, M, 0, top - 0.085);
  line(g, M, offset(front, -0.035), 'rgba(0,0,0,0.2)', 0.07);
  line(g, M, offset(front, -0.004), 'rgba(255,255,255,0.1)', 0.01);
  line(g, M, offset(front, -0.08), P.st, 0.006, true);
}

const TEE: Garment = {
  thick: 0.2,
  round: 0.16,
  lift: 0.3,
  outline: () => mirror(path(0, 1.4).Q(0.2, 1.4, 0.4, 1.36).L(1.0, 1.16).Q(1.32, 0.92, 1.62, 0.54).L(1.33, 0.22).Q(1.12, 0.32, 1.0, 0.36).Q(1.03, -0.5, 1.04, -1.4).Q(0.5, -1.46, 0, -1.44).pts),
  depth: (x, y) => neckRecess(x, y, 0.4, 1.11, 1.36),
  paint(g, M, s, P) {
    wordmark(g, M, 0, 0.6, 1.05, P.ink, s.sub);
    crewCollar(g, M, P, 0.4, 1.11, 1.36, 1.4);
    for (const k of [1, -1]) {
      seam(g, M, fx(qpts([1.0, 1.16], [1.07, 0.76], [1.0, 0.37]), k), P);
      line(g, M, fx([[1.6, 0.56], [1.31, 0.24]], k), 'rgba(0,0,0,0.25)', 0.012);
      line(g, M, fx([[1.568, 0.587], [1.278, 0.267]], k), P.st, 0.006, true);
      fold(g, M, fx([[0.92, 0.28], [0.56, -0.3]], k), 0.1, 0.12);
      fold(g, M, fx([[1.24, 0.78], [1.46, 0.48]], k), 0.08, 0.08, true);
      fold(g, M, fx([[0.86, -0.75], [0.7, -1.25]], k), 0.09, 0.07);
    }
    line(g, M, fn((x) => -1.335 - 0.02 * (1 - (x / 1.04) ** 2), -1.0, 1.0), P.st, 0.006, true);
    line(g, M, fn((x) => -1.31 - 0.02 * (1 - (x / 1.04) ** 2), -1.0, 1.0), 'rgba(0,0,0,0.18)', 0.01);
    fold(g, M, [[-0.7, -1.18], [-0.25, -0.98]], 0.09, 0.08);
    fold(g, M, [[0.15, -0.7], [0.65, -1.05]], 0.12, 0.06, true);
  },
};

const COMPRESSION: Garment = {
  thick: 0.18,
  round: 0.15,
  lift: 0.3,
  outline: () => mirror(path(0, 1.38).Q(0.17, 1.38, 0.34, 1.34).L(0.86, 1.18).Q(1.14, 0.98, 1.4, 0.7).L(1.22, 0.4).Q(1.0, 0.5, 0.84, 0.56).Q(0.7, -0.25, 0.8, -1.32).Q(0.4, -1.38, 0, -1.36).pts),
  depth: (x, y) => neckRecess(x, y, 0.34, 1.12, 1.34),
  paint(g, M, _s, P) {
    for (const k of [1, -1]) {
      const side = fx(qpts([0.84, 0.56], [0.56, -0.3], [0.64, -1.33]), k);
      const panel: P2[] = [...side, [1.3 * k, -1.4], [1.3 * k, 0.6]];
      fill(g, M, panel, 'rgba(0,0,0,0.2)');
      dots(g, M, panel, 0.04, 0.007, P.dark ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.25)');
      seam(g, M, side, P);
      line(g, M, offset(side, 0.022 * k), P.st, 0.006, true);
      const raglan = fx(qpts([0.3, 1.33], [0.52, 0.95], [0.84, 0.56]), k);
      seam(g, M, raglan, P);
      line(g, M, offset(raglan, -0.022 * k), P.st, 0.006, true);
      line(g, M, fx([[1.349, 0.731], [1.169, 0.431]], k), P.st, 0.006, true);
      fold(g, M, fx([[0.7, 0.1], [0.45, 0.25]], k), 0.06, 0.1);
    }
    wordmark(g, M, 0, 0.8, 0.62, P.ink);
    crewCollar(g, M, P, 0.34, 1.12, 1.34, 1.38);
    line(g, M, fn((x) => -1.27 - 0.015 * (1 - (x / 0.8) ** 2), -0.76, 0.76), P.st, 0.006, true);
    fold(g, M, [[-0.35, -0.4], [0.35, -0.5]], 0.08, 0.06, true);
  },
};

const tankBack = (x: number) => 0.62 + 0.74 * (Math.abs(x) / 0.3) ** 2.2;
const tankFront = (x: number) => 0.2 + 1.16 * (Math.abs(x) / 0.3) ** 3;
const TANK: Garment = {
  thick: 0.18,
  round: 0.15,
  lift: 0.3,
  outline: () => {
    const p = path(0, 0.62);
    for (let i = 1; i <= 14; i++) p.L((0.3 * i) / 14, tankBack((0.3 * i) / 14));
    return mirror(p.L(0.48, 1.36).Q(0.52, 0.25, 0.88, -0.02).Q(0.92, -0.8, 0.94, -1.4).Q(0.5, -1.45, 0, -1.43).pts);
  },
  depth: (x, y) => {
    if (Math.abs(x) >= 0.3) return 1;
    const f = tankFront(x);
    return y <= f ? 1 : 1 - 0.5 * smooth01((y - f) / 0.07);
  },
  paint(g, M, s, P) {
    wordmark(g, M, 0, -0.34, 0.82, P.ink, s.sub);
    const front = fn(tankFront, -0.3, 0.3, 48);
    inner(g, M, [...fn(tankBack, -0.3, 0.3, 48), ...front.slice().reverse()]);
    tag(g, M, 0, 0.54);
    line(g, M, offset(front, -0.025), 'rgba(0,0,0,0.22)', 0.05);
    line(g, M, offset(front, -0.058), P.st, 0.006, true);
    for (const k of [1, -1]) {
      const arm = fx(qpts([0.48, 1.36], [0.52, 0.25], [0.88, -0.02]), k);
      line(g, M, offset(arm, -0.025 * k), 'rgba(0,0,0,0.22)', 0.05);
      line(g, M, offset(arm, -0.058 * k), P.st, 0.006, true);
      fold(g, M, fx([[0.82, -0.2], [0.6, -0.75]], k), 0.09, 0.1);
      fold(g, M, fx([[0.4, 0.4], [0.62, -0.1]], k), 0.1, 0.06, true);
    }
    line(g, M, fn((x) => -1.335 - 0.02 * (1 - (x / 0.94) ** 2), -0.9, 0.9), P.st, 0.006, true);
    fold(g, M, [[-0.55, -1.15], [-0.15, -0.95]], 0.09, 0.08);
  },
};

function hoodOpening(): P2[] {
  const pts: P2[] = [[0, 0.98]];
  for (let i = 1; i <= 16; i++) {
    const y = 0.98 + (0.38 * i) / 16;
    pts.push([0.4 * ((y - 0.98) / 0.38) ** 0.75, y]);
  }
  for (let i = 1; i < 32; i++) {
    const a = (i / 32) * Math.PI;
    pts.push([0.4 * Math.cos(a), 1.36 + 0.32 * Math.sin(a)]);
  }
  for (let i = 16; i >= 1; i--) {
    const y = 0.98 + (0.38 * i) / 16;
    pts.push([-0.4 * ((y - 0.98) / 0.38) ** 0.75, y]);
  }
  return pts;
}
const inHood = (x: number, y: number) => {
  if (y > 1.36) return Math.hypot(x / 0.4, (y - 1.36) / 0.32);
  if (y < 0.98) return 2;
  const half = 0.4 * ((y - 0.98) / 0.38) ** 0.75;
  return half > 0 ? Math.abs(x) / half : 2;
};
const HOODIE: Garment = {
  thick: 0.24,
  round: 0.18,
  lift: 0.15,
  outline: () =>
    mirror(
      path(0, 1.86).Q(0.4, 1.86, 0.56, 1.62).Q(0.68, 1.38, 0.62, 1.2).L(1.06, 1.04).Q(1.36, 0.62, 1.46, -0.98).L(1.5, -1.32).L(1.2, -1.34).L(1.17, -1.0).Q(1.13, -0.3, 1.07, 0.3).Q(1.03, -0.4, 1.03, -1.42).Q(0.5, -1.48, 0, -1.46).pts,
    ),
  depth: (x, y) => {
    const r = inHood(x, y);
    return r >= 1.05 ? 1 : 0.35 + 0.65 * smooth01((r - 0.82) / 0.23);
  },
  paint(g, M, _s, P) {
    wordmark(g, M, 0, 0.52, 1.12, P.ink);
    const pocket: P2[] = [[-0.55, -0.22], [0.55, -0.22], [0.8, -0.72], [0.8, -1.12], [-0.8, -1.12], [-0.8, -0.72]];
    fill(g, M, pocket, 'rgba(255,255,255,0.025)');
    line(g, M, pocket, 'rgba(0,0,0,0.25)', 0.01, false, true);
    line(g, M, outward(pocket, -0.022), P.st, 0.006, true, true);
    fold(g, M, [[-0.55, -0.245], [0.55, -0.245]], 0.035, 0.25);
    ribs(g, M, -1.1, -1.5, 1.1, -1.22);
    seam(g, M, [[-1.05, -1.22], [1.05, -1.22]], P);
    for (const k of [1, -1]) {
      fold(g, M, fx([[0.57, -0.25], [0.78, -0.7]], k), 0.045, 0.35);
      ribs(g, M, k > 0 ? 1.12 : -1.56, -1.4, k > 0 ? 1.56 : -1.12, -1.08);
      line(g, M, fx([[1.16, -1.08], [1.49, -1.08]], k), 'rgba(0,0,0,0.3)', 0.012);
      seam(g, M, fx(qpts([1.04, 1.03], [1.12, 0.65], [1.07, 0.31]), k), P);
      seam(g, M, fx(qpts([0.64, 1.19], [0.42, 1.0], [0.06, 0.97]), k), P);
      fold(g, M, fx([[1.18, 0.15], [1.36, -0.15]], k), 0.08, 0.12);
      fold(g, M, fx([[1.22, -0.45], [1.42, -0.62]], k), 0.07, 0.1);
      fold(g, M, fx([[1.25, 0.6], [1.32, 0.2]], k), 0.09, 0.07, true);
      fold(g, M, fx([[0.96, 0.2], [0.7, -0.1]], k), 0.1, 0.08);
    }
    const op = hoodOpening();
    inner(g, M, op);
    line(g, M, outward(op, 0.025), 'rgba(0,0,0,0.22)', 0.05, false, true);
    line(g, M, outward(op, 0.06), P.st, 0.006, true, true);
    eyelet(g, M, 0.16, 1.03);
    eyelet(g, M, -0.16, 1.03);
    cord(g, M, qpts([0.16, 1.03], [0.19, 0.7], [0.22, 0.4]), P.ink);
    cord(g, M, qpts([-0.16, 1.03], [-0.15, 0.72], [-0.12, 0.34]), P.ink);
  },
};

const SHORTS: Garment = {
  thick: 0.17,
  round: 0.14,
  lift: 0.2,
  outline: () => mirror(path(0, 0.95).L(1.02, 0.95).Q(1.1, 0.3, 1.16, -0.3).L(1.24, -0.86).Q(0.7, -0.98, 0.18, -0.94).Q(0.12, -0.62, 0, -0.42).pts),
  paint(g, M, _s, P) {
    ribs(g, M, -1.1, 0.7, 1.1, 0.97, 0.13);
    seam(g, M, [[-1.05, 0.7], [1.05, 0.7]], P);
    line(g, M, [[0, 0.7], [0, -0.42]], 'rgba(0,0,0,0.25)', 0.01);
    word(g, M, -0.62, -0.62, 0.42, P.ink);
    for (const k of [1, -1]) {
      seam(g, M, fx(qpts([0.8, 0.7], [0.86, 0.4], [1.1, 0.24]), k), P);
      fold(g, M, fx([[0.82, 0.66], [1.06, 0.3]], k), 0.04, 0.25);
      line(g, M, fx(qpts([1.23, -0.8], [0.7, -0.92], [0.19, -0.88]), k), P.st, 0.006, true);
      line(g, M, fx([[1.2, -0.62], [1.235, -0.85]], k), 'rgba(0,0,0,0.4)', 0.012);
      fold(g, M, fx([[0.05, -0.3], [0.38, -0.05]], k), 0.08, 0.1);
      fold(g, M, fx([[0.5, -0.45], [0.95, -0.62]], k), 0.1, 0.06, true);
    }
    // zipped phone pocket
    line(g, M, [[0.74, 0.12], [0.74, -0.4]], '#0b0b0b', 0.024);
    line(g, M, [[0.74, 0.12], [0.74, -0.4]], 'rgba(255,255,255,0.18)', 0.012, true);
    fill(g, M, rrect(0.715, 0.02, 0.765, 0.14, 0.01), '#9a9ea4');
    eyelet(g, M, 0.06, 0.8);
    eyelet(g, M, -0.06, 0.8);
    cord(g, M, qpts([0.06, 0.8], [0.09, 0.55], [0.16, 0.38]), P.ink);
    cord(g, M, qpts([-0.06, 0.8], [-0.08, 0.58], [-0.12, 0.42]), P.ink);
  },
};

const JOGGERS: Garment = {
  thick: 0.16,
  round: 0.13,
  lift: 0.12,
  outline: () => mirror(path(0, 1.55).L(0.92, 1.55).Q(1.02, 1.1, 1.0, 0.55).Q(0.86, -0.6, 0.62, -1.3).L(0.6, -1.62).L(0.2, -1.62).L(0.21, -1.3).Q(0.14, -0.4, 0, 0.18).pts),
  paint(g, M, _s, P) {
    ribs(g, M, -1.0, 1.3, 1.0, 1.57, 0.13);
    seam(g, M, [[-0.96, 1.3], [0.96, 1.3]], P);
    line(g, M, [[0, 1.3], [0, 0.18]], 'rgba(0,0,0,0.25)', 0.01);
    word(g, M, -0.5, 0.72, 0.36, P.ink);
    for (const k of [1, -1]) {
      ribs(g, M, k > 0 ? 0.15 : -0.68, -1.65, k > 0 ? 0.68 : -0.15, -1.33);
      line(g, M, fx([[0.2, -1.33], [0.63, -1.33]], k), 'rgba(0,0,0,0.3)', 0.012);
      seam(g, M, fx(qpts([0.6, 1.3], [0.7, 1.0], [0.98, 0.8]), k), P);
      fold(g, M, fx([[0.62, 1.26], [0.94, 0.84]], k), 0.04, 0.25);
      fold(g, M, fx([[0.3, -0.5], [0.78, -0.42]], k), 0.07, 0.12);
      fold(g, M, fx([[0.28, -0.72], [0.7, -0.8]], k), 0.06, 0.1);
      fold(g, M, fx([[0.3, -1.05], [0.64, -1.12]], k), 0.06, 0.12);
      fold(g, M, fx([[0.45, 0.4], [0.65, -0.2]], k), 0.12, 0.06, true);
      fold(g, M, fx([[0.05, 0.05], [0.25, 0.45]], k), 0.07, 0.1);
    }
    eyelet(g, M, 0.06, 1.42);
    eyelet(g, M, -0.06, 1.42);
    cord(g, M, qpts([0.06, 1.42], [0.09, 1.15], [0.15, 0.98]), P.ink);
    cord(g, M, qpts([-0.06, 1.42], [-0.08, 1.2], [-0.11, 1.02]), P.ink);
  },
};

const LEGGINGS: Garment = {
  thick: 0.12,
  round: 0.11,
  lift: 0.12,
  outline: () => mirror(path(0, 1.55).L(0.8, 1.55).Q(0.9, 1.1, 0.86, 0.7).Q(0.7, -0.4, 0.4, -1.62).L(0.13, -1.62).Q(0.09, -0.6, 0, 0.25).pts),
  paint(g, M, _s, P) {
    const band = qpts([-0.92, 1.12], [0, 0.96], [0.92, 1.12]);
    fill(g, M, [...band, [0.95, 1.6], [-0.95, 1.6]], 'rgba(0,0,0,0.13)');
    seam(g, M, band, P, -0.022);
    line(g, M, [[-0.9, 1.5], [0.9, 1.5]], P.st, 0.006, true);
    word(g, M, -0.4, 1.3, 0.34, P.ink);
    for (const k of [1, -1]) {
      line(g, M, fx(qpts([0.8, 0.95], [0.62, -0.3], [0.36, -1.5]), k), 'rgba(255,255,255,0.06)', 0.02);
      line(g, M, fx(qpts([0.7, 0.92], [0.52, -0.3], [0.31, -1.5]), k), 'rgba(255,255,255,0.045)', 0.015);
      line(g, M, fx([[0.14, -1.56], [0.4, -1.56]], k), P.st, 0.006, true);
      fold(g, M, fx([[0.2, -0.5], [0.58, -0.45]], k), 0.06, 0.08);
      fold(g, M, fx([[0.18, -1.2], [0.42, -1.26]], k), 0.05, 0.1);
      fold(g, M, fx([[0.35, 0.5], [0.55, -0.1]], k), 0.12, 0.06, true);
    }
    line(g, M, [[0, 0.98], [0, 0.25]], 'rgba(0,0,0,0.22)', 0.01);
  },
};

const GARMENTS: Partial<Record<ModelSpec['kind'], Garment>> = { tee: TEE, tank: TANK, hoodie: HOODIE, shorts: SHORTS, joggers: JOGGERS, leggings: LEGGINGS };

function buildGarment(def: Garment, s: ModelSpec) {
  const poly = even(def.outline());
  const { geo, box } = inflate(poly, def);
  const M = mapper(box);
  const [c, g] = canvas(M.w, M.h);
  g.fillStyle = s.accent;
  g.fillRect(0, 0, M.w, M.h);
  // ambient occlusion where the fabric rolls away from the camera
  g.save();
  g.filter = `blur(${Math.round(0.05 * M.s)}px)`;
  g.strokeStyle = 'rgba(0,0,0,0.32)';
  g.lineWidth = 0.09 * M.s;
  trace(g, M, poly, true);
  g.stroke();
  g.restore();
  def.paint(g, M, s, palette(s.accent));
  grain(g, M.w, M.h, 0.045);
  return { geo, mat: fabric(tex(c), s.accent) };
}

export function GarmentModel({ s }: { s: ModelSpec }) {
  const def = s.kind === 'tee' && s.sub === 'COMPRESSION' ? COMPRESSION : GARMENTS[s.kind] ?? TEE;
  const { geo, mat } = useMemo(() => buildGarment(def, s), [def, s]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.map?.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  return <mesh geometry={geo} material={mat} position={[0, def.lift, 0]} castShadow />;
}

/* ---------- training gloves (back of hand + palm) ---------- */
const FINGERS: [number, number][] = [
  [0.47, 0.84],
  [0.16, 0.98],
  [-0.15, 1.02],
  [-0.45, 0.94],
];
const GAPS = [0.315, 0.005, -0.3];
function gloveOutline(): P2[] {
  const p = path(-0.6, -1.25).L(0.6, -1.25).Q(0.7, -0.5, 0.66, 0.5);
  const w = 0.145;
  FINGERS.forEach(([c, t], i) => {
    p.L(c + w, i === 0 ? 0.56 : 0.6)
      .L(c + w, t - 0.12)
      .Q(c + w, t, c, t, 8)
      .Q(c - w, t, c - w, t - 0.12, 8)
      .L(c - w, 0.6);
  });
  return p.L(-0.62, 0.4).Q(-0.72, 0.32, -0.88, 0.44).Q(-1.06, 0.54, -1.1, 0.34).Q(-1.04, 0.08, -0.7, -0.42).L(-0.62, -0.78).pts;
}
function buildGloves(accent: string) {
  const poly = even(gloveOutline(), 0.02, 3);
  const { geo, box } = inflate(poly, {
    thick: 0.17,
    round: 0.12,
    back: 0.75,
    res: 180,
    depth: (x, y) => {
      if (y < 0.58) return y < -0.72 ? 1.08 : 1;
      let m = 0.82;
      for (const gx of GAPS) m *= 1 - 0.55 * Math.exp(-(((x - gx) / 0.025) ** 2));
      return m;
    },
  });
  const M = mapper(box, 1400);
  const P = palette(accent);
  const strapCol = P.dark ? '#1d1d1d' : 'rgba(0,0,0,0.18)';
  // back of the hand
  const [c1, g] = canvas(M.w, M.h);
  g.fillStyle = accent;
  g.fillRect(0, 0, M.w, M.h);
  const panel = rrect(-0.5, -0.6, 0.56, 0.44, 0.12);
  fill(g, M, panel, 'rgba(255,255,255,0.04)');
  dots(g, M, panel, 0.045, 0.009, 'rgba(0,0,0,0.55)');
  line(g, M, outward(panel, 0.02), P.st, 0.006, true, true);
  fill(g, M, [[-0.64, 0.46], [0.66, 0.46], [0.66, 0.6], [-0.64, 0.6]], 'rgba(0,0,0,0.28)');
  line(g, M, [[-0.6, 0.475], [0.62, 0.475]], P.st, 0.006, true);
  line(g, M, [[-0.6, 0.585], [0.62, 0.585]], P.st, 0.006, true);
  FINGERS.forEach(([cx, t]) => line(g, M, [[cx - 0.12, t - 0.07], [cx + 0.12, t - 0.07]], P.st, 0.006, true));
  GAPS.forEach((gx) => line(g, M, [[gx, 0.6], [gx, 0.82]], 'rgba(0,0,0,0.55)', 0.014));
  seam(g, M, qpts([-0.62, 0.36], [-0.72, 0.0], [-0.66, -0.4]), P);
  fill(g, M, [[-0.75, -1.3], [0.75, -1.3], [0.75, -0.74], [-0.75, -0.74]], strapCol);
  line(g, M, [[-0.75, -0.77], [0.75, -0.77]], P.ink, 0.012);
  line(g, M, [[-0.75, -1.24], [0.75, -1.24]], P.ink, 0.012);
  word(g, M, -0.08, -1.005, 0.62, P.ink);
  fill(g, M, rrect(0.38, -1.2, 0.72, -0.82, 0.05), 'rgba(255,255,255,0.06)');
  line(g, M, rrect(0.4, -1.18, 0.7, -0.84, 0.04), P.st, 0.006, true, true);
  grain(g, M.w, M.h, 0.06);
  // palm (seen from behind, so text is painted mirrored)
  const [c2, h] = canvas(M.w, M.h);
  h.fillStyle = P.dark ? '#272727' : accent;
  h.fillRect(0, 0, M.w, M.h);
  const pad = rrect(-0.54, -0.64, 0.6, 0.42, 0.14);
  fill(h, M, pad, 'rgba(255,255,255,0.05)');
  dots(h, M, pad, 0.075, 0.019, P.dark ? VOLT : '#111', (_x, y) => y > -0.25 && y < 0.02);
  line(h, M, outward(pad, 0.02), P.st, 0.006, true, true);
  word(h, M, 0.03, -0.115, 0.6, P.dark ? VOLT : '#111', true);
  fill(h, M, [[-0.75, -1.3], [0.75, -1.3], [0.75, -0.74], [-0.75, -0.74]], P.dark ? '#151515' : 'rgba(0,0,0,0.2)');
  GAPS.forEach((gx) => line(h, M, [[gx, 0.6], [gx, 0.82]], 'rgba(0,0,0,0.5)', 0.014));
  grain(h, M.w, M.h, 0.06);
  return { geo, back: fabric(tex(c1), accent, 0.75, 0.5), palm: fabric(tex(c2), '#3a3a3a', 0.85, 0.9) };
}
export function GlovesModel({ s }: { s: ModelSpec }) {
  const { geo, back, palm } = useMemo(() => buildGloves(s.accent), [s.accent]);
  useEffect(
    () => () => {
      geo.dispose();
      [back, palm].forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
    },
    [geo, back, palm],
  );
  const mats = useMemo(() => [back, palm], [back, palm]);
  return (
    <group position={[0, 0.2, 0]}>
      <mesh geometry={geo} material={mats} position={[0.42, -0.08, -0.32]} rotation={[0, Math.PI - 0.22, -0.18]} castShadow />
      <mesh geometry={geo} material={mats} position={[-0.36, 0.05, 0.16]} rotation={[0, 0.14, 0.16]} castShadow />
    </group>
  );
}

/* ---------- wrist wraps (two rolls) ---------- */
function wrapSideTex(accent: string) {
  const [c, g] = canvas(2048, 512);
  g.fillStyle = accent;
  g.fillRect(0, 0, 2048, 512);
  for (let y = 0; y < 512; y += 6) {
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, y, 2048, 2);
  }
  const ink = printInk(accent);
  g.fillStyle = ink;
  g.fillRect(0, 44, 2048, 14);
  g.fillRect(0, 454, 2048, 14);
  g.font = `400 150px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const u of [0.5, 0.5 + 1 / 3, 0.5 - 1 / 3]) g.fillText('FORMETAK', u * 2048, 262);
  grain(g, 2048, 512, 0.06);
  return tex(c, true);
}
function spiralTex(accent: string) {
  const [c, g] = canvas(512, 512);
  g.fillStyle = accent;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(0,0,0,0.5)';
  g.lineWidth = 3;
  g.beginPath();
  for (let a = 0; a < Math.PI * 2 * 14; a += 0.04) {
    const r = 40 + (a / (Math.PI * 2)) * 15.5;
    const x = 256 + Math.cos(a) * r;
    const y = 256 + Math.sin(a) * r;
    if (a === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.beginPath();
  g.arc(256, 256, 40, 0, Math.PI * 2);
  g.fill();
  grain(g, 512, 512, 0.08);
  return tex(c);
}
export function WrapsModel({ s }: { s: ModelSpec }) {
  const mats = useMemo(() => {
    const side = fabric(wrapSideTex(s.accent), s.accent, 0.85, 0.6);
    const cap = new THREE.MeshPhysicalMaterial({ map: spiralTex(s.accent), roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#9a9a9a') });
    return [side, cap, cap];
  }, [s.accent]);
  useEffect(
    () => () =>
      mats.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      }),
    [mats],
  );
  const loop = lum(s.accent) < 70 ? '#262626' : '#141414';
  const R = 0.58;
  const H = 1.0;
  return (
    <group position={[0, -1.2, 0]}>
      <group position={[0, R, 0.12]} rotation={[0, 0.38, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats} castShadow>
          <cylinderGeometry args={[R, R, H, 96, 1, false, Math.PI, Math.PI * 2]} />
        </mesh>
        <mesh position={[H / 2 + 0.02, -R * 0.55, 0.32]} rotation={[0.3, Math.PI / 2, 0]}>
          <torusGeometry args={[0.17, 0.028, 12, 48]} />
          <meshPhysicalMaterial color={loop} roughness={0.8} />
        </mesh>
      </group>
      <group position={[0.06, 2 * R - 0.05 + H / 2, -0.06]} rotation={[0.04, -0.4, 0.07]}>
        <mesh material={mats} castShadow>
          <cylinderGeometry args={[R * 0.94, R * 0.94, H, 96, 1, false, Math.PI, Math.PI * 2]} />
        </mesh>
        <mesh position={[R * 0.94 + 0.1, -H * 0.28, 0.05]} rotation={[0, 0.2, 0.5]}>
          <torusGeometry args={[0.17, 0.028, 12, 48]} />
          <meshPhysicalMaterial color={loop} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- 7 mm knee sleeves (pair) ---------- */
function sleeveTex(accent: string) {
  const W = 2048;
  const H = 1024;
  const [c, g] = canvas(W, H);
  g.fillStyle = accent;
  g.fillRect(0, 0, W, H);
  grain(g, W, H, 0.09);
  const P = palette(accent);
  const zig = (x: number) => {
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
    g.strokeStyle = P.dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)';
    g.lineWidth = 3;
    g.beginPath();
    for (let y = 0, i = 0; y <= H; y += 9, i++) g.lineTo(x + (i % 2 ? 9 : -9), y);
    g.stroke();
  };
  [0, W, W * 0.37, W * 0.63].forEach(zig);
  g.save();
  g.translate(W * 0.5, H * 0.52);
  g.rotate(-Math.PI / 2);
  g.fillStyle = P.ink;
  g.font = `400 150px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('FORMETAK', 0, 6);
  g.restore();
  g.fillStyle = P.ink;
  g.font = `400 62px ${FONT}`;
  g.textAlign = 'center';
  g.fillText('7 MM', W * 0.5, 120);
  return tex(c, true);
}
const sleeveR = (y: number) => 0.55 + 0.045 * (y / 0.95) + 0.02 * (y / 0.95) ** 2;
function Sleeve({ outer, innerMat, rim }: { outer: THREE.Material; innerMat: THREE.Material; rim: THREE.Material }) {
  const geos = useMemo(() => {
    const out: THREE.Vector2[] = [];
    const inn: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const y = -0.95 + (1.9 * i) / 40;
      out.push(V(sleeveR(y), y));
      inn.push(V(sleeveR(y) - 0.07, y));
    }
    return {
      o: new THREE.LatheGeometry(out, 128, Math.PI, Math.PI * 2),
      i: new THREE.LatheGeometry(inn, 96),
      top: new THREE.TorusGeometry(sleeveR(0.95) - 0.035, 0.042, 14, 128),
      bot: new THREE.TorusGeometry(sleeveR(-0.95) - 0.035, 0.042, 14, 128),
    };
  }, []);
  useEffect(() => () => Object.values(geos).forEach((g) => g.dispose()), [geos]);
  return (
    <group>
      <mesh geometry={geos.o} material={outer} castShadow />
      <mesh geometry={geos.i} material={innerMat} />
      <mesh geometry={geos.top} material={rim} position={[0, 0.95, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={geos.bot} material={rim} position={[0, -0.95, 0]} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}
export function SleeveModel({ s }: { s: ModelSpec }) {
  const m = useMemo(
    () => ({
      outer: new THREE.MeshPhysicalMaterial({ map: sleeveTex(s.accent), roughness: 0.78, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color('#8a8a8a'), bumpMap: knit(), bumpScale: 0.4 }),
      inner: new THREE.MeshStandardMaterial({ color: '#0c0c0c', roughness: 0.95, side: THREE.BackSide }),
      rim: new THREE.MeshPhysicalMaterial({ color: '#0e0e0e', roughness: 0.7, sheen: 0.4 }),
    }),
    [s.accent],
  );
  useEffect(
    () => () =>
      Object.values(m).forEach((x) => {
        x.map?.dispose();
        x.dispose();
      }),
    [m],
  );
  return (
    <group position={[0, -1.2, 0]}>
      <group position={[-0.6, 0.99, -0.4]} rotation={[0, 0.35, 0]}>
        <Sleeve outer={m.outer} innerMat={m.inner} rim={m.rim} />
      </group>
      <group position={[0.34, 0.62, 0.55]} rotation={[0, -0.42, -Math.PI / 2]}>
        <Sleeve outer={m.outer} innerMat={m.inner} rim={m.rim} />
      </group>
    </group>
  );
}

/* ---------- resistance loop bands (light / medium / heavy) ---------- */
function bandTex(color: string, label: string) {
  const [c, g] = canvas(4096, 256);
  g.fillStyle = color;
  g.fillRect(0, 0, 4096, 256);
  grain(g, 4096, 256, 0.04);
  g.fillStyle = inkFor(color);
  g.globalAlpha = 0.9;
  g.font = `400 120px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const u of [0.5, 0.5 + 1 / 3, 0.5 - 1 / 3]) g.fillText(`FORMETAK  /  ${label}`, u * 4096, 134);
  return tex(c, true);
}
const BR = 0.85;
const BT = 0.035;
const BW = 0.36;
function Band({ color, label }: { color: string; label: string }) {
  const m = useMemo(
    () => ({
      outer: new THREE.MeshPhysicalMaterial({ map: bandTex(color, label), roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
      inner: new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, side: THREE.BackSide }),
      cap: new THREE.MeshPhysicalMaterial({ color, roughness: 0.5 }),
    }),
    [color, label],
  );
  useEffect(
    () => () =>
      Object.values(m).forEach((x) => {
        x.map?.dispose();
        x.dispose();
      }),
    [m],
  );
  return (
    <group>
      <mesh material={m.outer} castShadow>
        <cylinderGeometry args={[BR + BT, BR + BT, BW, 128, 1, true, Math.PI, Math.PI * 2]} />
      </mesh>
      <mesh material={m.inner}>
        <cylinderGeometry args={[BR, BR, BW, 128, 1, true]} />
      </mesh>
      {[1, -1].map((k) => (
        <mesh key={k} material={m.cap} position={[0, (k * BW) / 2, 0]} rotation={[(-k * Math.PI) / 2, 0, 0]}>
          <ringGeometry args={[BR, BR + BT, 128]} />
        </mesh>
      ))}
    </group>
  );
}
export function BandsModel() {
  return (
    <group position={[0, -1.1, 0]}>
      <group position={[-0.12, BR + BT, -0.78]} rotation={[0, 0.3, 0]}>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Band color={VOLT} label="LIGHT" />
        </group>
      </group>
      <group position={[0.14, BW / 2, 0.42]} rotation={[0, 0.2, 0]}>
        <Band color="#161616" label="HEAVY" />
      </group>
      <group position={[-0.06, BW * 1.5 + 0.006, 0.38]} rotation={[0.03, 0.9, -0.025]}>
        <Band color="#e23d5b" label="MEDIUM" />
      </group>
    </group>
  );
}

/* ---------- speed jump rope ---------- */
const ROPE: [number, number, number][] = [
  [-0.3, -0.55, 0], [-0.62, -0.05, 0.06], [-0.95, 0.55, 0.08], [-0.85, 1.25, 0.06], [-0.3, 1.62, 0.03], [0.35, 1.58, 0], [0.88, 1.15, -0.03],
  [0.98, 0.45, -0.05], [0.62, -0.05, -0.04], [0.05, 0.05, -0.02], [-0.42, 0.45, 0.06], [-0.35, 1.05, 0.08], [0.15, 1.22, 0.07], [0.55, 0.85, 0.08],
  [0.52, 0.2, 0.09], [0.3, -0.55, 0],
];
function gripTex() {
  const [c, g] = canvas(256, 512);
  g.fillStyle = VOLT;
  g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 10) {
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(0, y, 256, 4);
  }
  g.save();
  g.translate(128, 256);
  g.rotate(-Math.PI / 2);
  g.fillStyle = '#0b0b0b';
  g.font = `400 64px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('FORMETAK', 0, 4);
  g.restore();
  grain(g, 256, 512, 0.05);
  return tex(c, true);
}
function Handle({ at, dir, grip }: { at: [number, number]; dir: [number, number]; grip: THREE.Material }) {
  const l = Math.hypot(dir[0], dir[1]);
  const a = Math.atan2(dir[0] / l, -dir[1] / l);
  return (
    <group position={[at[0], at[1], 0]} rotation={[0, 0, a]}>
      <mesh position={[0, -0.05, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.078, 0.11, 32]} />
        <meshStandardMaterial color="#c9ccd1" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.43, 0]} material={grip} castShadow>
        <cylinderGeometry args={[0.088, 0.082, 0.66, 48, 1, false, Math.PI, Math.PI * 2]} />
      </mesh>
      <mesh position={[0, -0.76, 0]} castShadow>
        <sphereGeometry args={[0.082, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshPhysicalMaterial color="#111" roughness={0.5} />
      </mesh>
    </group>
  );
}
export function RopeModel() {
  const tube = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ROPE.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 600, 0.022, 10, false), []);
  const grip = useMemo(() => new THREE.MeshPhysicalMaterial({ map: gripTex(), roughness: 0.6, clearcoat: 0.2 }), []);
  useEffect(
    () => () => {
      tube.dispose();
      grip.map?.dispose();
      grip.dispose();
    },
    [tube, grip],
  );
  return (
    <group position={[0, 0.15, 0]} rotation={[-0.22, 0, 0]}>
      <mesh geometry={tube} castShadow>
        <meshPhysicalMaterial color="#121212" roughness={0.35} clearcoat={0.6} />
      </mesh>
      <Handle at={[-0.3, -0.55]} dir={[-0.42, -0.9]} grip={grip} />
      <Handle at={[0.3, -0.55]} dir={[0.42, -0.9]} grip={grip} />
    </group>
  );
}

/* ---------- duffel gym bag ---------- */
function evenProfile(pts: THREE.Vector2[], n: number) {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = d[d.length - 1];
  const out: THREE.Vector2[] = [];
  for (let k = 0; k < n; k++) {
    const t = (k / (n - 1)) * L;
    let i = 1;
    while (i < d.length - 1 && d[i] < t) i++;
    const f = (t - d[i - 1]) / (d[i] - d[i - 1] || 1);
    out.push(pts[i - 1].clone().lerp(pts[i], Math.min(1, Math.max(0, f))));
  }
  return out;
}
const BAG = { r: 0.74, half: 1.38, rb: 0.36 };
function bagTex(accent: string) {
  const W = 2048;
  const H = 2048;
  const [c, g] = canvas(W, H);
  const P = palette(accent);
  const L = 2 * (BAG.r - BAG.rb) + Math.PI * BAG.rb + (2 * BAG.half - 2 * BAG.rb);
  const vy = (v: number) => (1 - v) * H;
  g.fillStyle = accent;
  g.fillRect(0, 0, W, H);
  // ripstop weave
  g.strokeStyle = 'rgba(0,0,0,0.07)';
  g.lineWidth = 2;
  for (let i = 0; i < W; i += 22) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, H);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(W, i);
    g.stroke();
  }
  const seamV = (BAG.r - BAG.rb + (Math.PI / 4) * BAG.rb) / L;
  // darker end panels + piping
  g.fillStyle = 'rgba(0,0,0,0.2)';
  g.fillRect(0, vy(seamV), W, H - vy(seamV));
  g.fillRect(0, 0, W, vy(1 - seamV));
  for (const v of [seamV, 1 - seamV]) {
    g.fillStyle = '#0c0c0c';
    g.fillRect(0, vy(v) - 9, W, 18);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(0, vy(v) - 9, W, 3);
  }
  // reinforced base
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.fillRect(W * 0.14, vy(1 - seamV), W * 0.22, vy(seamV) - vy(1 - seamV));
  // webbing straps under the handles
  for (const x of [-0.5, 0.5]) {
    const v = 0.5 - x / L;
    const hw = (0.07 / L) * H;
    g.fillStyle = '#141414';
    g.fillRect(0, vy(v) - hw, W, hw * 2);
    g.strokeStyle = 'rgba(255,255,255,0.2)';
    g.setLineDash([16, 10]);
    g.lineWidth = 3;
    for (const o of [-hw + 10, hw - 10]) {
      g.beginPath();
      g.moveTo(0, vy(v) + o);
      g.lineTo(W, vy(v) + o);
      g.stroke();
    }
    g.setLineDash([]);
  }
  // top zipper
  const zip = (u: number, v0: number, v1: number, wpx: number) => {
    g.fillStyle = '#0a0a0a';
    g.fillRect(u * W - wpx / 2, vy(v1), wpx, vy(v0) - vy(v1));
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (let y = vy(v1); y < vy(v0); y += 8) g.fillRect(u * W - wpx * 0.3, y, wpx * 0.6, 3);
  };
  zip(0.75, seamV + 0.03, 1 - seamV - 0.03, 34);
  // front pocket
  zip(0.43, 0.3, 0.7, 20);
  g.strokeStyle = P.st;
  g.setLineDash([16, 10]);
  g.lineWidth = 4;
  g.strokeRect(W * 0.36, vy(0.72), W * 0.14, vy(0.28) - vy(0.72));
  g.setLineDash([]);
  // print along the bag
  g.save();
  g.translate(W * 0.555, H * 0.5);
  g.rotate(Math.PI / 2);
  g.fillStyle = P.ink;
  g.font = `400 100px ${FONT}`;
  const tw = g.measureText('FORMETAK').width;
  const fs = (100 * H * 0.27) / tw;
  g.font = `400 ${fs}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('FORMETAK', fs * 0.32, 0);
  const bs = fs / 30;
  bolt(g, -H * 0.135 - 15 * bs + fs * 0.32, -7.5 * bs, bs);
  g.restore();
  grain(g, W, H, 0.05);
  return tex(c, true);
}
export function BagModel({ s }: { s: ModelSpec }) {
  const geo = useMemo(() => new THREE.LatheGeometry(evenProfile(rounded(BAG.r, -BAG.half, BAG.half, BAG.rb, BAG.rb), 90), 128, Math.PI, Math.PI * 2), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ map: bagTex(s.accent), roughness: 0.62, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color('#9aa0a6'), clearcoat: 0.1 }), [s.accent]);
  const strap = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#121212', roughness: 0.8, sheen: 0.4 }), []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.map?.dispose();
      mat.dispose();
      strap.dispose();
    },
    [geo, mat, strap],
  );
  const top = BAG.r * 0.92;
  return (
    <group position={[0, -0.95 + top, 0]}>
      <group scale={[1, 0.92, 0.82]}>
        <mesh geometry={geo} material={mat} rotation={[0, 0, Math.PI / 2]} castShadow />
      </group>
      {[1, -1].map((k) => (
        <group key={k} position={[0, top - 0.06, k * 0.19]} rotation={[k * 0.22, 0, 0]}>
          <mesh material={strap} castShadow>
            <torusGeometry args={[0.48, 0.045, 16, 64, Math.PI]} />
          </mesh>
          {[-1, 1].map((q) => (
            <mesh key={q} material={strap} position={[q * 0.48, 0.02, 0]}>
              <boxGeometry args={[0.16, 0.14, 0.05]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0.62, top + 0.015, 0]} rotation={[0, 0, 0.1]}>
        <boxGeometry args={[0.16, 0.035, 0.06]} />
        <meshStandardMaterial color="#c2c6cc" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0.74, top - 0.02, 0]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={[0.14, 0.03, 0.05]} />
        <meshPhysicalMaterial color={VOLT} roughness={0.5} />
      </mesh>
    </group>
  );
}

/* ---------- 1 L water bottle with daily markers ---------- */
function jugTex(accent: string) {
  const W = 2048;
  const H = 1024;
  const [c, g] = canvas(W, H);
  g.clearRect(0, 0, W, H);
  const ink = inkFor(accent);
  g.fillStyle = ink;
  g.strokeStyle = ink;
  g.textBaseline = 'middle';
  const marks: [string, string][] = [
    ['8 AM', 'START'],
    ['10 AM', 'KEEP GOING'],
    ['12 PM', 'HALFWAY'],
    ['2 PM', 'PUSH'],
    ['4 PM', 'ALMOST'],
    ['6 PM', 'DONE'],
  ];
  marks.forEach(([t, m], i) => {
    const y = 90 + i * 170;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(W * 0.5 - 70, y);
    g.lineTo(W * 0.5 + 10, y);
    g.stroke();
    g.font = `400 52px ${FONT}`;
    g.textAlign = 'left';
    g.fillText(t, W * 0.5 + 34, y - 4);
    g.globalAlpha = 0.6;
    g.font = `400 34px ${FONT}`;
    g.fillText(m.split('').join(' '), W * 0.5 + 36, y + 42);
    g.globalAlpha = 1;
  });
  g.save();
  g.translate(W * 0.37, H * 0.5);
  g.rotate(-Math.PI / 2);
  g.font = `400 170px ${FONT}`;
  g.textAlign = 'center';
  g.fillText('FORMETAK', 0, 0);
  g.restore();
  const t = tex(c, true);
  return t;
}
export function JugModel({ s }: { s: ModelSpec }) {
  const geo = useMemo(() => {
    const p: THREE.Vector2[] = [V(0, -1.15)];
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
      p.push(V(0.38 + Math.cos(a) * 0.12, -1.03 + Math.sin(a) * 0.12));
    }
    p.push(V(0.5, 0.55));
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      p.push(V(0.5 - 0.17 * (1 - Math.cos((t * Math.PI) / 2)), 0.55 + 0.33 * Math.sin((t * Math.PI) / 2)));
    }
    p.push(V(0.33, 0.96), V(0, 0.96));
    return new THREE.LatheGeometry(p, 128);
  }, []);
  const body = useMemo(() => new THREE.MeshPhysicalMaterial({ color: s.accent, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.5 }), [s.accent]);
  const label = useMemo(() => new THREE.MeshPhysicalMaterial({ map: jugTex(s.accent), transparent: true, roughness: 0.4, clearcoat: 0.5 }), [s.accent]);
  const cap = useMemo(() => plastic('#0b0b0b', 0.4), []);
  useEffect(
    () => () => {
      geo.dispose();
      body.dispose();
      label.map?.dispose();
      label.dispose();
      cap.dispose();
    },
    [geo, body, label, cap],
  );
  const volt = lum(s.accent) > 200;
  return (
    <group position={[0, -0.01, 0]}>
      <mesh geometry={geo} material={body} castShadow />
      <mesh material={label} position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.505, 0.505, 1.4, 128, 1, true, Math.PI, Math.PI * 2]} />
      </mesh>
      <mesh material={cap} position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.37, 0.3, 64]} />
      </mesh>
      <mesh position={[0, 0.965, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.365, 0.02, 10, 64]} />
        <meshPhysicalMaterial color={volt ? '#0b0b0b' : VOLT} roughness={0.4} />
      </mesh>
      <mesh material={cap} position={[0.12, 1.28, 0]} rotation={[0, 0, -0.25]} castShadow>
        <boxGeometry args={[0.2, 0.08, 0.16]} />
      </mesh>
      <mesh material={cap} position={[-0.1, 1.42, 0]} castShadow>
        <torusGeometry args={[0.17, 0.042, 14, 48]} />
      </mesh>
    </group>
  );
}
