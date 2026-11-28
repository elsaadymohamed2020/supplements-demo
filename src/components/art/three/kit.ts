/* Shared helpers for the procedural product models (canvas textures, materials, lathe profiles). */

import * as THREE from 'three';

/** label font (Anton via its CSS variable once loaded); read live by the texture painters */
export let FONT = 'Impact, sans-serif';
export function loadLabelFont() {
  const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-anton').trim();
  if (fam) FONT = fam;
  return document.fonts.load(`400 100px ${FONT}`).catch(() => undefined);
}
export const lum = (hex: string) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const inkFor = (hex: string) => (lum(hex) > 150 ? '#0b0b0b' : '#ffffff');

/* ---------- canvas helpers ---------- */
export function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}
export function grain(g: CanvasRenderingContext2D, w: number, h: number, a = 0.05) {
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * a;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}
export function bolt(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const P = [
    [2, 0], [13, 0], [11.4, 3], [6.7, 3], [6.2, 4.6], [10.9, 4.6], [9.3, 7.5], [5.3, 7.5], [3.8, 14.5], [1.2, 14.5], [5, 4.5], [2.1, 4.5],
  ];
  g.beginPath();
  P.forEach(([px, py], i) => (i ? g.lineTo(x + px * s, y + py * s) : g.moveTo(x + px * s, y + py * s)));
  g.closePath();
  g.fill();
}
export function tex(c: HTMLCanvasElement, wrap = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (wrap) t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* ---------- materials ---------- */
export function plastic(color: string, rough = 0.32) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.22 });
}

/* ---------- lathe helpers ---------- */
export const V = (x: number, y: number) => new THREE.Vector2(x, y);
export function rounded(r: number, y0: number, y1: number, rb: number, rt: number) {
  // closed profile: bottom centre → rounded bottom edge → wall → rounded top edge → top centre
  const pts: THREE.Vector2[] = [V(0, y0)];
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    pts.push(V(r - rb + Math.cos(a) * rb, y0 + rb + Math.sin(a) * rb));
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(V(r - rt + Math.cos(a) * rt, y1 - rt + Math.sin(a) * rt));
  }
  pts.push(V(0, y1));
  return pts;
}
