'use client';

/* Photoreal-ish 3D product models for the FORMETAK line.
   Shared by the live hero (Tub3D) and the offline render studio that bakes card images.
   Everything is procedural (lathe/box/extrude geometry + canvas textures), no external assets. */

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ArtKind } from '@/data/art';

export type ModelSpec = { kind: ArtKind; accent: string; word: string; sub: string; spec: string; body?: 'black' | 'white'; lid?: string; contents?: ModelSpec[] };

let FONT = 'Impact, sans-serif';
export function loadLabelFont() {
  const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-anton').trim();
  if (fam) FONT = fam;
  return document.fonts.load(`400 100px ${FONT}`).catch(() => undefined);
}
const lum = (hex: string) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const inkFor = (hex: string) => (lum(hex) > 150 ? '#0b0b0b' : '#ffffff');

/* ---------- canvas helpers ---------- */
function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}
function grain(g: CanvasRenderingContext2D, w: number, h: number, a = 0.05) {
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * a;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}
function bolt(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const P = [
    [2, 0], [13, 0], [11.4, 3], [6.7, 3], [6.2, 4.6], [10.9, 4.6], [9.3, 7.5], [5.3, 7.5], [3.8, 14.5], [1.2, 14.5], [5, 4.5], [2.1, 4.5],
  ];
  g.beginPath();
  P.forEach(([px, py], i) => (i ? g.lineTo(x + px * s, y + py * s) : g.moveTo(x + px * s, y + py * s)));
  g.closePath();
  g.fill();
}
function tex(c: HTMLCanvasElement, wrap = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (wrap) t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** label printed on a cylinder sleeve; front content centred at u=0.5 */
function wrapLabel(s: ModelSpec, opts: { band?: boolean } = {}) {
  const W = 2048;
  const H = 900;
  const [c, g] = canvas(W, H);
  const ink = inkFor(s.accent);
  g.fillStyle = s.accent;
  g.fillRect(0, 0, W, H);
  // printed tonal stripe
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.beginPath();
  g.moveTo(0, H * 0.78);
  g.lineTo(W, H * 0.6);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  if (opts.band !== false) {
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(0, 0, W, 10);
    g.fillRect(0, H - 10, W, 10);
  }
  const cx = W / 2;
  g.fillStyle = ink;
  g.textAlign = 'center';
  // brand line
  g.font = `400 50px ${FONT}`;
  const brand = 'F O R M E T A K';
  const bw = g.measureText(brand).width;
  g.fillText(brand, cx + 26, 150);
  bolt(g, cx + 26 - bw / 2 - 58, 104, 3.4);
  // product word
  const fs = Math.min(300, 620 / (s.word.length * 0.5));
  g.font = `400 ${fs}px ${FONT}`;
  g.fillText(s.word, cx, 190 + fs * 0.84);
  g.globalAlpha = 0.85;
  g.font = `400 46px ${FONT}`;
  g.fillText(s.sub.split('').join(' '), cx, 270 + fs * 0.84);
  g.globalAlpha = 1;
  // back panel
  for (const x of [W * 0.1, W * 0.9]) {
    g.font = `400 40px ${FONT}`;
    g.globalAlpha = 0.85;
    g.fillText('SUPPLEMENT FACTS', x, 150);
    g.globalAlpha = 0.45;
    for (let i = 0; i < 9; i++) g.fillRect(x - 190, 190 + i * 52, 380 - (i % 3) * 60, 5);
    g.globalAlpha = 1;
  }
  grain(g, W, H, 0.035);
  return tex(c, true);
}

/** flat front artwork for pouches / boxes */
function frontLabel(s: ModelSpec, w = 1024, h = 1300, top = 0.3, bottom = 0.78) {
  const [c, g] = canvas(w, h);
  const white = s.body === 'white';
  g.fillStyle = white ? '#ecebe6' : '#141414';
  g.fillRect(0, 0, w, h);
  g.fillStyle = s.accent;
  g.fillRect(0, h * top, w, h * (bottom - top));
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.beginPath();
  g.moveTo(0, h * (bottom - 0.08));
  g.lineTo(w, h * (bottom - 0.16));
  g.lineTo(w, h * bottom);
  g.lineTo(0, h * bottom);
  g.fill();
  const ink = inkFor(s.accent);
  const cx = w / 2;
  g.textAlign = 'center';
  g.fillStyle = ink;
  g.font = `400 46px ${FONT}`;
  const brand = 'F O R M E T A K';
  const bw = g.measureText(brand).width;
  g.fillText(brand, cx + 24, h * top + 90);
  bolt(g, cx + 24 - bw / 2 - 54, h * top + 48, 3.1);
  const fs = Math.min(250, (w * 0.82) / (s.word.length * 0.5));
  g.font = `400 ${fs}px ${FONT}`;
  g.fillText(s.word, cx, h * top + 120 + fs * 0.84);
  g.globalAlpha = 0.85;
  g.font = `400 40px ${FONT}`;
  g.fillText(s.sub.split('').join(' '), cx, h * top + 190 + fs * 0.84);
  g.globalAlpha = 1;
  g.fillStyle = white ? '#555' : '#9b9b9b';
  g.font = `400 34px ${FONT}`;
  g.fillText(s.spec, cx, h * bottom + 90);
  grain(g, w, h, 0.04);
  return tex(c);
}

function ribTexture() {
  const [c, g] = canvas(1024, 8);
  for (let x = 0; x < 1024; x += 8) {
    g.fillStyle = '#9a9a9a';
    g.fillRect(x, 0, 4, 8);
    g.fillStyle = '#202020';
    g.fillRect(x + 4, 0, 4, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* ---------- materials ---------- */
function plastic(color: string, rough = 0.32) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.22 });
}
function glossy(map: THREE.Texture) {
  return new THREE.MeshPhysicalMaterial({ map, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.12 });
}

/* ---------- lathe helpers ---------- */
const V = (x: number, y: number) => new THREE.Vector2(x, y);
function rounded(r: number, y0: number, y1: number, rb: number, rt: number) {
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

/* ---------- models ---------- */
function TubModel({ s, xl }: { s: ModelSpec; xl?: boolean }) {
  const r = xl ? 1.12 : 1;
  const h = xl ? 2.35 : 2.1;
  const white = s.body === 'white';
  const label = useMemo(() => wrapLabel(s), [s]);
  const rib = useMemo(() => ribTexture(), []);
  const body = useMemo(() => new THREE.LatheGeometry(rounded(r, -h / 2, h / 2 - 0.02, 0.12, 0.02), 128), [r, h]);
  const lid = useMemo(() => new THREE.LatheGeometry(rounded(r + 0.06, h / 2 - 0.08, h / 2 + 0.42, 0.02, 0.07), 128), [r, h]);
  useEffect(() => () => label.dispose(), [label]);
  const lh = h * 0.6;
  return (
    <group>
      <mesh geometry={body} castShadow>
        <primitive object={plastic(white ? '#ecebe6' : '#121212', 0.34)} attach="material" />
      </mesh>
      <mesh position={[0, -h * 0.06, 0]}>
        <cylinderGeometry args={[r + 0.006, r + 0.006, lh, 128, 1, true, Math.PI, Math.PI * 2]} />
        <primitive object={glossy(label)} attach="material" />
      </mesh>
      <mesh geometry={lid} castShadow>
        <meshPhysicalMaterial color={s.lid ?? (white ? '#f4f3ef' : '#0b0b0b')} roughness={0.42} clearcoat={0.4} bumpMap={rib} bumpScale={1.6} />
      </mesh>
    </group>
  );
}

function BottleModel({ s, liquid }: { s: ModelSpec; liquid?: boolean }) {
  const white = s.body === 'white';
  const label = useMemo(() => wrapLabel({ ...s, word: s.word.slice(0, 9) }), [s]);
  const rib = useMemo(() => ribTexture(), []);
  const profile = useMemo(() => {
    const p: THREE.Vector2[] = [V(0, -1.1)];
    const R = liquid ? 0.62 : 0.74;
    for (let i = 0; i <= 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
      p.push(V(R - 0.1 + Math.cos(a) * 0.1, -1.1 + 0.1 + Math.sin(a) * 0.1));
    }
    const shoulder = liquid ? 0.45 : 0.62;
    p.push(V(R, shoulder));
    const neck = liquid ? 0.2 : 0.46;
    const top = liquid ? 1.1 : 0.88;
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      p.push(V(R + (neck - R) * (1 - Math.cos((t * Math.PI) / 2)), shoulder + (top - 0.12 - shoulder) * Math.sin((t * Math.PI) / 2)));
    }
    p.push(V(neck, top), V(0, top));
    return p;
  }, [liquid]);
  const geo = useMemo(() => new THREE.LatheGeometry(profile, 128), [profile]);
  const R = liquid ? 0.62 : 0.74;
  const capR = liquid ? 0.26 : 0.52;
  const capY = liquid ? 1.25 : 1.05;
  return (
    <group position={[0, -0.05, 0]}>
      <mesh geometry={geo} castShadow>
        <primitive object={plastic(white ? '#efeeea' : liquid ? '#151515' : '#1a1a1a', 0.3)} attach="material" />
      </mesh>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[R + 0.005, R + 0.005, liquid ? 1.05 : 0.95, 128, 1, true, Math.PI, Math.PI * 2]} />
        <primitive object={glossy(label)} attach="material" />
      </mesh>
      <mesh position={[0, capY, 0]} castShadow>
        <cylinderGeometry args={[capR, capR, liquid ? 0.34 : 0.4, 96]} />
        <meshPhysicalMaterial color="#0c0c0c" roughness={0.45} bumpMap={rib} bumpScale={1.4} />
      </mesh>
    </group>
  );
}

function PouchModel({ s }: { s: ModelSpec }) {
  const front = useMemo(() => frontLabel(s), [s]);
  const white = s.body === 'white';
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(1.9, 2.5, 0.62, 48, 64, 8);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = x / 0.95;
      const ny = (y + 1.25) / 2.5; // 0 bottom → 1 top
      // pillow bulge: thick in the middle, flat at the side seams, pinched to a seal at the top
      let f = Math.pow(Math.max(0, 1 - nx * nx), 0.45);
      f *= ny > 0.86 ? Math.max(0.06, 1 - (ny - 0.86) / 0.12) : 1;
      f *= ny < 0.06 ? 0.75 + ny * 4 : 1;
      pos.setZ(i, z * f);
      pos.setX(i, x * (1 - 0.04 * Math.sin(ny * Math.PI)));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const side = useMemo(() => plastic(white ? '#e9e8e2' : '#121212', 0.5), [white]);
  const mats = useMemo(() => [side, side, side, side, new THREE.MeshPhysicalMaterial({ map: front, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 }), side], [front, side]);
  return (
    <group>
      <mesh geometry={geo} material={mats} castShadow />
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[1.86, 0.12, 0.05]} />
        <meshPhysicalMaterial color={white ? '#dcdbd4' : '#0a0a0a'} roughness={0.6} />
      </mesh>
    </group>
  );
}

function ShakerModel({ s }: { s: ModelSpec }) {
  const lidColor = s.lid ?? '#111111';
  const body = useMemo(() => new THREE.LatheGeometry([V(0, -1.15), V(0.62, -1.15), V(0.66, -1.08), V(0.8, 0.9), V(0.8, 0.95)], 96), []);
  const liquid = useMemo(() => new THREE.LatheGeometry([V(0, -1.1), V(0.6, -1.1), V(0.68, -0.15), V(0, -0.15)], 96), []);
  const logo = useMemo(() => {
    const [c, g] = canvas(256, 1024);
    g.clearRect(0, 0, 256, 1024);
    g.save();
    g.translate(128, 512);
    g.rotate(-Math.PI / 2);
    g.fillStyle = lidColor === '#111111' ? '#d6ec1f' : '#111111';
    g.font = `400 150px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('FORMETAK', 0, 52);
    g.restore();
    return tex(c);
  }, [lidColor]);
  return (
    <group>
      <mesh geometry={body}>
        <meshPhysicalMaterial color="#ffffff" transmission={0.92} thickness={0.25} roughness={0.12} ior={1.46} transparent opacity={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={liquid}>
        <meshPhysicalMaterial color="#e8dcc6" roughness={0.6} transmission={0.25} />
      </mesh>
      <mesh position={[0, -0.15, 0.79]} rotation={[0, 0, 0]}>
        <planeGeometry args={[0.32, 1.28]} />
        <meshBasicMaterial map={logo} transparent />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.84, 0.84, 0.42, 96]} />
        <primitive object={plastic(lidColor, 0.38)} attach="material" />
      </mesh>
      <mesh position={[0, 1.45, 0]} castShadow>
        <sphereGeometry args={[0.42, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <primitive object={plastic(lidColor, 0.38)} attach="material" />
      </mesh>
      <mesh position={[0.62, 1.42, 0]} rotation={[0, 0, Math.PI / 2.4]}>
        <torusGeometry args={[0.22, 0.06, 16, 48]} />
        <primitive object={plastic(lidColor, 0.4)} attach="material" />
      </mesh>
    </group>
  );
}

function boxFace(s: ModelSpec, kind: 'front' | 'side' | 'top') {
  const [c, g] = canvas(1024, 1024);
  g.fillStyle = '#121212';
  g.fillRect(0, 0, 1024, 1024);
  // subtle paper texture
  grain(g, 1024, 1024, 0.06);
  g.fillStyle = s.accent;
  if (kind === 'top') {
    g.fillRect(452, 0, 120, 1024);
    g.fillRect(0, 452, 1024, 120);
  } else {
    g.fillRect(452, 0, 120, 1024);
  }
  if (kind === 'front') {
    g.fillRect(0, 430, 1024, 250);
    g.fillStyle = inkFor(s.accent);
    const fs = Math.min(220, 860 / (s.word.length * 0.5));
    g.font = `400 ${fs}px ${FONT}`;
    g.textAlign = 'center';
    g.fillText(s.word, 512, 555 + fs * 0.32);
    g.fillStyle = '#bdbdbd';
    g.font = `400 40px ${FONT}`;
    g.fillText('F O R M E T A K   B O X', 512, 820);
    g.fillStyle = s.accent;
    bolt(g, 470, 140, 6);
  }
  return tex(c);
}

/* where each packaging sits on its own floor (model space) */
const BOTTOM: Partial<Record<ArtKind, number>> = { tub: -1.05, tubXL: -1.17, bottle: -1.15, liquid: -1.15, shaker: -1.15, pouch: -1.25, watch: -1.9 };

function BoxModel({ s }: { s: ModelSpec }) {
  const front = useMemo(() => boxFace(s, 'front'), [s]);
  const side = useMemo(() => boxFace(s, 'side'), [s]);
  const top = useMemo(() => boxFace(s, 'top'), [s]);
  const mk = (m: THREE.Texture) => new THREE.MeshPhysicalMaterial({ map: m, roughness: 0.55, clearcoat: 0.25 });
  const hidden = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), []);
  const open = !!s.contents?.length;
  const bodyMats = useMemo(() => [mk(side), mk(side), open ? hidden : mk(top), mk(top), mk(front), mk(side)], [front, side, top, open, hidden]);
  const lidMats = useMemo(() => [mk(side), mk(side), mk(top), mk(top), mk(side), mk(side)], [side, top]);
  const inner = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0d0d0d', roughness: 0.9, side: THREE.BackSide }), []);
  const ribbon = useMemo(() => new THREE.MeshPhysicalMaterial({ color: s.accent, roughness: 0.3, clearcoat: 0.8, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), [s.accent]);
  const H = open ? 1.2 : 1.5;
  // up to three products standing inside, poking out of the open box
  const slots = [
    { x: -0.45, z: -0.3, r: 0.35 },
    { x: 0.5, z: -0.25, r: -0.35 },
    { x: 0.02, z: 0.32, r: -0.1 },
  ];
  const k = 0.6;
  return (
    <group position={[0, open ? -0.45 : -0.3, 0]} rotation={[open ? 0.22 : 0, 0, 0]}>
      <mesh material={bodyMats} castShadow>
        <boxGeometry args={[2.1, H, 2.1]} />
      </mesh>
      {open && (
        <mesh material={inner}>
          <boxGeometry args={[2.06, H - 0.02, 2.06]} />
        </mesh>
      )}
      {open &&
        s.contents!.slice(0, 3).map((c, i) => {
          const slot = slots[i];
          const y = -H / 2 + 0.05 - (BOTTOM[c.kind] ?? -1.1) * k;
          return (
            <group key={i} position={[slot.x, y, slot.z]} rotation={[0, slot.r, 0]} scale={k}>
              <ProductModel s={c} />
            </group>
          );
        })}
      {open ? (
        // lid leaning on the back of the box
        <group position={[0.15, 0.6, -1.3]} rotation={[-1.3, 0, 0.1]}>
          <mesh material={lidMats} castShadow>
            <boxGeometry args={[2.22, 0.36, 2.22]} />
          </mesh>
          {[-1, 1].map((q) => (
            <mesh key={q} position={[q * 0.3, 0.38, 0]} rotation={[Math.PI / 2, 0, q * 0.5]} material={ribbon}>
              <torusGeometry args={[0.28, 0.08, 20, 48]} />
            </mesh>
          ))}
          <mesh position={[0, 0.3, 0]} material={ribbon}>
            <sphereGeometry args={[0.14, 32, 16]} />
          </mesh>
        </group>
      ) : (
        <group position={[0.1, 1.08, -0.05]} rotation={[0.05, 0, -0.16]}>
          <mesh material={lidMats} castShadow>
            <boxGeometry args={[2.22, 0.42, 2.22]} />
          </mesh>
          {[-1, 1].map((q) => (
            <mesh key={q} position={[q * 0.3, 0.42, 0]} rotation={[Math.PI / 2, 0, q * 0.5]} material={ribbon}>
              <torusGeometry args={[0.28, 0.08, 20, 48]} />
            </mesh>
          ))}
          <mesh position={[0, 0.32, 0]} material={ribbon}>
            <sphereGeometry args={[0.14, 32, 16]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

function WatchModel({ s }: { s: ModelSpec }) {
  const band = s.lid ?? '#1a1a1a';
  const screen = useMemo(() => {
    const [c, g] = canvas(512, 600);
    g.fillStyle = '#020202';
    g.fillRect(0, 0, 512, 600);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = `400 170px ${FONT}`;
    g.fillText('13:38', 256, 250);
    g.strokeStyle = '#d6ec1f';
    g.lineWidth = 10;
    g.lineJoin = 'round';
    g.beginPath();
    [[70, 380], [170, 380], [200, 320], [235, 440], [270, 300], [300, 400], [330, 380], [440, 380]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.fillStyle = '#d6ec1f';
    g.font = `400 54px ${FONT}`;
    g.fillText('♥ 128 BPM', 256, 520);
    return tex(c);
  }, []);
  const caseGeo = useMemo(() => new THREE.ExtrudeGeometry(roundedRect(1.36, 1.56, 0.38), { depth: 0.36, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 6, curveSegments: 24 }), []);
  const strapGeo = useMemo(() => new THREE.ExtrudeGeometry(roundedRect(0.92, 1.5, 0.22), { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), []);
  return (
    <group rotation={[0.12, 0, 0]}>
      <mesh geometry={strapGeo} position={[0, 1.38, -0.32]} rotation={[-0.4, 0, 0]} castShadow>
        <primitive object={plastic(band, 0.6)} attach="material" />
      </mesh>
      <mesh geometry={strapGeo} position={[0, -1.38, -0.32]} rotation={[0.4, 0, 0]} castShadow>
        <primitive object={plastic(band, 0.6)} attach="material" />
      </mesh>
      <mesh geometry={caseGeo} position={[0, 0, -0.2]} castShadow>
        <meshStandardMaterial color="#2a2c30" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 0.23]}>
        <planeGeometry args={[1.18, 1.38]} />
        <meshPhysicalMaterial map={screen} roughness={0.05} clearcoat={1} clearcoatRoughness={0.02} emissive="#ffffff" emissiveMap={screen} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.78, 0.25, -0.02]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.12, 24]} />
        <meshStandardMaterial color="#9aa0a6" metalness={1} roughness={0.25} />
      </mesh>
    </group>
  );
}

function BeltModel() {
  const leather = useMemo(() => {
    const [c, g] = canvas(2048, 256);
    g.fillStyle = '#5b341c';
    g.fillRect(0, 0, 2048, 256);
    grain(g, 2048, 256, 0.12);
    g.strokeStyle = 'rgba(232,200,160,0.65)';
    g.setLineDash([16, 12]);
    g.lineWidth = 4;
    [26, 230].forEach((y) => {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(2048, y);
      g.stroke();
    });
    g.setLineDash([]);
    g.fillStyle = '#d6ec1f';
    g.font = `400 120px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('FORMETAK', 1024, 170);
    return tex(c, true);
  }, []);
  const ring = useMemo(() => new THREE.CylinderGeometry(1.3, 1.3, 0.7, 128, 1, true, Math.PI, Math.PI * 2), []);
  return (
    <group rotation={[0.55, 0.2, 0]} scale={[1, 1, 0.78]}>
      <mesh geometry={ring} castShadow>
        <meshPhysicalMaterial map={leather} roughness={0.62} clearcoat={0.2} side={THREE.DoubleSide} />
      </mesh>
      {/* buckle */}
      <group position={[0, 0, 1.33]}>
        {[
          [0, 0.42, 0.62, 0.08],
          [0, -0.42, 0.62, 0.08],
          [-0.31, 0, 0.08, 0.9],
          [0.31, 0, 0.08, 0.9],
          [0, 0, 0.06, 0.9],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0]} castShadow>
            <boxGeometry args={[w, h, 0.08]} />
            <meshStandardMaterial color="#d7dbe0" metalness={1} roughness={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function StrapsModel({ s }: { s: ModelSpec }) {
  const strap = useMemo(() => {
    const [c, g] = canvas(256, 2048);
    g.fillStyle = s.accent;
    g.fillRect(0, 0, 256, 2048);
    grain(g, 256, 2048, 0.1);
    g.save();
    g.translate(128, 1024);
    g.rotate(-Math.PI / 2);
    g.fillStyle = inkFor(s.accent);
    g.font = `400 130px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('FORMETAK', 0, 45);
    g.restore();
    return tex(c);
  }, [s.accent]);
  return (
    <group>
      {[-1, 1].map((k) => (
        <group key={k} position={[k * 0.62, 0, 0]} rotation={[0.2, k * -0.35, k * 0.18]}>
          <mesh castShadow>
            <boxGeometry args={[0.52, 2.7, 0.06]} />
            <meshPhysicalMaterial map={strap} roughness={0.75} />
          </mesh>
          <mesh position={[0, -1.05, 0.05]} castShadow>
            <boxGeometry args={[0.62, 0.72, 0.18]} />
            <meshPhysicalMaterial color="#111111" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function ProductModel({ s }: { s: ModelSpec }) {
  switch (s.kind) {
    case 'tub':
      return <TubModel s={s} />;
    case 'tubXL':
      return <TubModel s={s} xl />;
    case 'bottle':
      return <BottleModel s={s} />;
    case 'liquid':
      return <BottleModel s={s} liquid />;
    case 'pouch':
      return <PouchModel s={s} />;
    case 'shaker':
      return <ShakerModel s={s} />;
    case 'box':
      return <BoxModel s={s} />;
    case 'watch':
      return <WatchModel s={s} />;
    case 'belt':
      return <BeltModel />;
    case 'straps':
      return <StrapsModel s={s} />;
  }
}

/* ---------- studio: room-environment reflections + key/rim lights + soft floor shadow ---------- */

export function StudioEnv({ intensity = 0.9 }: { intensity?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

let blobTex: THREE.Texture | null = null;
function blob() {
  if (blobTex) return blobTex;
  const [c, g] = canvas(256, 256);
  const grd = g.createRadialGradient(128, 128, 4, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.7)');
  grd.addColorStop(0.45, 'rgba(0,0,0,0.32)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}

/** key + rim + fill lights and a soft contact shadow (no shadow-map clipping, works on transparent canvases) */
export function StudioLights({ rim = '#d6ec1f', floorY = -1.32, shadowW = 3.2 }: { rim?: string; floorY?: number; shadowW?: number }) {
  return (
    <>
      <ambientLight intensity={0.12} />
      <directionalLight position={[-3.5, 5, 4]} intensity={2.1} />
      <directionalLight position={[4, 2.5, -3]} intensity={3} color={rim} />
      <directionalLight position={[0, -2, 4]} intensity={0.3} />
      <mesh position={[0.25, floorY + 0.002, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[shadowW * 1.5, shadowW * 0.9]} />
        <meshBasicMaterial map={blob()} transparent depthWrite={false} opacity={0.75} />
      </mesh>
      <mesh position={[0, floorY + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[shadowW * 0.95, shadowW * 0.95]} />
        <meshBasicMaterial map={blob()} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

export const FLOOR_Y: Record<ArtKind, number> = {
  tub: -1.06,
  tubXL: -1.18,
  bottle: -1.16,
  liquid: -1.16,
  pouch: -1.25,
  shaker: -1.16,
  box: -1.1,
  watch: -2.3,
  belt: -1.2,
  straps: -1.5,
};
