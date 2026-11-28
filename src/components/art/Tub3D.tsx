'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

/* A real 3D supplement tub: cylinder with a printed label texture, ribbed lid, studio lights,
   soft floor shadow. Drag to spin; it idles with a slow turn and swaps labels with a quick spin. */

export type TubSpec = { accent: string; word: string; sub: string; spec: string; body?: 'black' | 'white' };

let fontFamily = 'Impact, sans-serif';
const isLightHex = (hex: string) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 150;
};

function drawLabel(s: TubSpec) {
  const W = 2048;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const white = s.body === 'white';
  g.fillStyle = white ? '#ecebe6' : '#151515';
  g.fillRect(0, 0, W, H);
  // label band
  const bt = H * 0.2;
  const bb = H * 0.8;
  g.fillStyle = s.accent;
  g.fillRect(0, bt, W, bb - bt);
  g.fillStyle = 'rgba(0,0,0,0.13)';
  g.beginPath();
  g.moveTo(0, bb - 120);
  g.lineTo(W, bb - 260);
  g.lineTo(W, bb);
  g.lineTo(0, bb);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(0, bt, W, 6);
  g.fillRect(0, bb - 6, W, 6);

  const ink = isLightHex(s.accent) ? '#0a0a0a' : '#ffffff';
  const cx = W / 2;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  // brand line with bolt mark
  g.fillStyle = ink;
  g.font = `400 54px ${fontFamily}`;
  const brand = 'F O R M E T A K';
  g.fillText(brand, cx + 32, bt + 105);
  const bw = g.measureText(brand).width;
  const mx = cx + 32 - bw / 2 - 64;
  g.beginPath();
  g.moveTo(mx + 8, bt + 50);
  g.lineTo(mx + 50, bt + 50);
  g.lineTo(mx + 44, bt + 62);
  g.lineTo(mx + 26, bt + 62);
  g.lineTo(mx + 24, bt + 69);
  g.lineTo(mx + 42, bt + 69);
  g.lineTo(mx + 36, bt + 81);
  g.lineTo(mx + 20, bt + 81);
  g.lineTo(mx + 14, bt + 105);
  g.lineTo(mx + 4, bt + 105);
  g.lineTo(mx + 18, bt + 62);
  g.lineTo(mx + 4, bt + 62);
  g.closePath();
  g.fill();
  // product word
  const fs = Math.min(280, 640 / (s.word.length * 0.5));
  g.font = `400 ${fs}px ${fontFamily}`;
  g.fillText(s.word, cx, bt + 140 + fs * 0.86);
  g.globalAlpha = 0.82;
  g.font = `700 44px ${fontFamily}`;
  g.fillText(s.sub.split('').join(' '), cx, bt + 210 + fs * 0.86);
  g.globalAlpha = 1;
  // spec under the label
  g.fillStyle = white ? '#666' : '#9b9b9b';
  g.font = `400 40px ${fontFamily}`;
  g.fillText(s.spec, cx, bb + 120);
  // back panel: facts + repeated wordmark
  for (const x of [W * 0.1, W * 0.9]) {
    g.fillStyle = ink;
    g.globalAlpha = 0.9;
    g.font = `400 46px ${fontFamily}`;
    g.fillText('SUPPLEMENT FACTS', x, bt + 110);
    g.globalAlpha = 0.5;
    for (let i = 0; i < 7; i++) g.fillRect(x - 200, bt + 150 + i * 46, 400, 4);
    g.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function ribTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 8;
  const g = c.getContext('2d')!;
  for (let x = 0; x < 512; x += 8) {
    g.fillStyle = '#888';
    g.fillRect(x, 0, 4, 8);
    g.fillStyle = '#222';
    g.fillRect(x + 4, 0, 4, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(10, 1);
  return t;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.75)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

type Drag = { v: number; delta: number; dragging: boolean };
function Tub({ spec, dragRef }: { spec: TubSpec; dragRef: React.MutableRefObject<Drag> }) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const [shown, setShown] = useState(spec);
  const swap = useRef<{ start: number; next: TubSpec } | null>(null);
  const tex = useMemo(() => drawLabel(shown), [shown]);
  const rib = useMemo(() => ribTexture(), []);
  const shadow = useMemo(() => shadowTexture(), []);
  const rim = useRef<THREE.DirectionalLight>(null);
  const softbox = useRef<THREE.RectAreaLight>(null);
  const white = shown.body === 'white';
  useEffect(() => softbox.current?.lookAt(0, 0, 0), []);

  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => {
    if (spec.word === shown.word && spec.accent === shown.accent) return;
    swap.current = { start: -1, next: spec };
  }, [spec, shown]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (group.current) group.current.position.y = Math.sin(t * 1.1) * 0.06;
    const s = spin.current;
    if (!s) return;
    const d = dragRef.current;
    if (swap.current) {
      const sw = swap.current;
      if (sw.start < 0) sw.start = t;
      const p = Math.min(1, (t - sw.start) / 0.9);
      const e = 1 - Math.pow(1 - p, 3);
      s.rotation.y = (s.userData.base ?? 0) + e * Math.PI * 2;
      if (p > 0.45 && shown !== sw.next) setShown(sw.next);
      if (p >= 1) {
        s.userData.base = (s.userData.base ?? 0) + Math.PI * 2;
        swap.current = null;
      }
    } else {
      let base: number = s.userData.base ?? 0;
      base += d.delta;
      d.delta = 0;
      if (!d.dragging) {
        d.v *= Math.pow(0.05, dt); // fling decays
        if (Math.abs(d.v) > 0.35) base += d.v * dt;
        else {
          // settle on the front label with a gentle sway
          const front = Math.round(base / (Math.PI * 2)) * Math.PI * 2;
          base += (front + Math.sin(t * 0.55) * 0.42 - base) * Math.min(1, dt * 2);
        }
      }
      s.userData.base = base;
      s.rotation.y = base;
    }
    if (rim.current) rim.current.color.set(shown.accent);
  });

  return (
    <group ref={group}>
      <rectAreaLight ref={softbox} position={[-2.4, 0.6, 2.6]} width={0.9} height={4.2} intensity={7} />
      <directionalLight ref={rim} position={[3.5, 1.5, -2.5]} intensity={4} />
      <group ref={spin} rotation={[0.08, 0, 0]}>
        {/* body */}
        <mesh>
          <cylinderGeometry args={[1, 1, 2.1, 128, 1, true, Math.PI, Math.PI * 2]} />
          <meshPhysicalMaterial map={tex} roughness={0.36} clearcoat={0.6} clearcoatRoughness={0.25} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1, 96]} />
          <meshStandardMaterial color={white ? '#dddcd6' : '#0e0e0e'} />
        </mesh>
        {/* lid */}
        <mesh position={[0, 1.27, 0]}>
          <cylinderGeometry args={[1.06, 1.06, 0.46, 128]} />
          <meshStandardMaterial color={white ? '#f4f3ef' : '#0c0c0c'} roughness={0.5} bumpMap={rib} bumpScale={2} />
        </mesh>
        <mesh position={[0, 1.501, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.06, 96]} />
          <meshPhysicalMaterial color={white ? '#ffffff' : '#1d1d1d'} roughness={0.32} clearcoat={0.5} />
        </mesh>
      </group>
      <mesh position={[0, -1.32, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.6, 3.6]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function Rig() {
  const { camera, size } = useThree();
  useEffect(() => {
    // pull back a touch on narrow (portrait) canvases so the lid never clips
    const aspect = size.width / size.height;
    camera.position.set(0, 0.35, aspect < 0.8 ? 8.4 : aspect < 1.3 ? 7.6 : 6.6);
    camera.lookAt(0, 0.05, 0);
  }, [camera, size]);
  return null;
}

export default function Tub3D({ spec, className, onReady }: { spec: TubSpec; className?: string; onReady?: () => void }) {
  const drag = useRef<Drag>({ v: 0, delta: 0, dragging: false });
  const last = useRef(0);
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [fontReady, setFontReady] = useState(false);

  useEffect(() => {
    RectAreaLightUniformsLib.init();
    const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-anton').trim();
    if (fam) fontFamily = fam;
    document.fonts.load(`400 100px ${fontFamily}`).finally(() => setFontReady(true));
  }, []);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={wrap}
      className={className}
      style={{ touchAction: 'pan-y', cursor: 'grab' }}
      onPointerDown={(e) => {
        drag.current.dragging = true;
        last.current = e.clientX;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current.dragging) return;
        const dx = e.clientX - last.current;
        last.current = e.clientX;
        drag.current.delta += dx * 0.012;
        drag.current.v = dx * 0.9;
      }}
      onPointerUp={() => (drag.current.dragging = false)}
      onPointerCancel={() => (drag.current.dragging = false)}
    >
      {fontReady && (
        <Canvas
          frameloop={visible ? 'always' : 'never'}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
          camera={{ fov: 30, position: [0, 0.35, 6.4] }}
          onCreated={() => onReady?.()}
        >
          <Rig />
          <ambientLight intensity={0.35} />
          <directionalLight position={[-3, 4, 5]} intensity={1.6} />
          <pointLight position={[2.5, -1, 4]} intensity={6} distance={12} />
          <Tub spec={spec} dragRef={drag} />
        </Canvas>
      )}
    </div>
  );
}
