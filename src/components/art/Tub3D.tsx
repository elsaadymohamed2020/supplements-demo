'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_Y, loadLabelFont, ProductModel, StudioEnv, StudioLights, type ModelSpec } from './three/models';

/* Hero 3D product: the same photoreal tub model as the baked renders, lit by a studio environment,
   with drifting powder particles. Drag to spin (with fling); it settles on the front label and sways. */

export type TubSpec = { accent: string; word: string; sub: string; spec: string; body?: 'black' | 'white'; xl?: boolean };
type Drag = { v: number; delta: number; dragging: boolean };

function Particles({ color }: { color: string }) {
  const ref = useRef<THREE.Points>(null);
  const N = 140;
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(N * 3);
    const speeds = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const r = 1.6 + Math.random() * 1.6;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = -1.4 + Math.random() * 3.4;
      positions[i * 3 + 2] = Math.sin(a) * r - 0.4;
      speeds[i] = 0.08 + Math.random() * 0.22;
    }
    return { positions, speeds };
  }, []);
  const mat = useMemo(() => new THREE.PointsMaterial({ size: 0.045, transparent: true, opacity: 0.75, depthWrite: false, sizeAttenuation: true }), []);
  useEffect(() => void mat.color.set(color), [color, mat]);
  useFrame((_, dt) => {
    const p = ref.current;
    if (!p) return;
    const arr = (p.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    for (let i = 0; i < N; i++) {
      arr[i * 3 + 1] += speeds[i] * dt;
      if (arr[i * 3 + 1] > 2.1) arr[i * 3 + 1] = -1.4;
    }
    p.geometry.attributes.position.needsUpdate = true;
    p.rotation.y += dt * 0.05;
  });
  return (
    <points ref={ref} material={mat}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
    </points>
  );
}

function Tub({ spec, dragRef }: { spec: TubSpec; dragRef: React.MutableRefObject<Drag> }) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const [shown, setShown] = useState(spec);
  const swap = useRef<{ start: number; next: TubSpec } | null>(null);
  const model: ModelSpec = useMemo(() => ({ kind: shown.xl ? 'tubXL' : 'tub', accent: shown.accent, word: shown.word, sub: shown.sub, spec: shown.spec, body: shown.body }), [shown]);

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
    let base: number = s.userData.base ?? 0;
    if (swap.current) {
      const sw = swap.current;
      if (sw.start < 0) {
        sw.start = t;
        s.userData.from = base;
      }
      const p = Math.min(1, (t - sw.start) / 0.9);
      const e = 1 - Math.pow(1 - p, 3);
      base = s.userData.from + e * Math.PI * 2;
      if (p > 0.45 && shown !== sw.next) setShown(sw.next);
      if (p >= 1) swap.current = null;
    } else {
      base += d.delta;
      d.delta = 0;
      if (!d.dragging) {
        d.v *= Math.pow(0.05, dt);
        if (Math.abs(d.v) > 0.35) base += d.v * dt;
        else {
          const front = Math.round(base / (Math.PI * 2)) * Math.PI * 2;
          base += (front - 0.32 + Math.sin(t * 0.55) * 0.4 - base) * Math.min(1, dt * 2);
        }
      }
    }
    s.userData.base = base;
    s.rotation.y = base;
  });

  return (
    <group ref={group}>
      <StudioLights rim={shown.accent} floorY={FLOOR_Y[model.kind] - 0.02} shadowW={3.4} />
      <group ref={spin} rotation={[0.06, 0, 0]}>
        <ProductModel s={model} />
      </group>
      <Particles color={shown.accent} />
    </group>
  );
}

function Rig() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    camera.position.set(0, 0.55, aspect < 0.8 ? 9 : aspect < 1.3 ? 8 : 7);
    camera.lookAt(0, 0.12, 0);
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
    loadLabelFont().finally(() => setFontReady(true));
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
          gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
          camera={{ fov: 26, position: [0, 0.55, 7] }}
          onCreated={() => onReady?.()}
        >
          <Rig />
          <StudioEnv intensity={0.9} />
          <Tub spec={spec} dragRef={drag} />
        </Canvas>
      )}
    </div>
  );
}
