'use client';

/* DEV-ONLY tool: bakes a studio render of every product × flavour into /public/renders/*.webp.
   Run 
pm run dev, open /render-studio, press "Render all". Re-run after changing products or brand colours.
   In production builds this page renders nothing and /api/render-save answers 404. */

import { useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CUSTOM_BOX, PRODUCTS } from '@/data/catalog';
import { FLOOR_Y, loadLabelFont, ProductModel, StudioEnv, StudioLights, type ModelSpec } from '@/components/art/three/models';
import { allRenderJobs, specOf } from '@/components/art/three/spec';

const W = 960;
const H = 1200;
const SCALE: Partial<Record<ModelSpec['kind'], number>> = {
  watch: 0.68, belt: 0.95, straps: 0.88, box: 0.86, tubXL: 0.94, shaker: 0.98,
  tee: 0.84, tank: 0.88, hoodie: 0.82, shorts: 1.15, joggers: 0.92, leggings: 0.95,
  gloves: 0.95, wraps: 1.2, sleeve: 1.05, bands: 1.0, rope: 1.0, bag: 0.92, jug: 1.0,
};
const TURN: Partial<Record<ModelSpec['kind'], number>> = { box: -0.55, watch: -0.32, belt: 0, straps: 0, gloves: -0.15, bag: -0.45, bands: 0, rope: 0, wraps: -0.2, sleeve: -0.2 };

function LookAt() {
  const { camera } = useThree();
  useEffect(() => {
    camera.lookAt(0, 0.22, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function Grabber({ onGl }: { onGl: (gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    onGl(gl, scene, camera);
  }, [gl, scene, camera, onGl]);
  return null;
}

export default function RenderStudioPage() {
  if (process.env.NODE_ENV === 'production') return <p className="p-10 text-ink">Dev tool only.</p>;
  return <RenderStudio />;
}

function RenderStudio() {
  const [fontOk, setFontOk] = useState(false);
  const [spec, setSpec] = useState<ModelSpec>(() => specOf(PRODUCTS[0]));
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const ctx = useRef<{ gl: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.Camera } | null>(null);

  useEffect(() => {
    loadLabelFont().then(() => setFontOk(true));
  }, []);

  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const run = async () => {
    setBusy(true);
    // ?only=tee-pump,hoodie limits the run to those products
    const only = new URLSearchParams(window.location.search).get('only')?.split(',');
    const all = [...PRODUCTS, CUSTOM_BOX];
    const jobs = allRenderJobs(only ? all.filter((p) => only.includes(p.id)) : all);
    for (const j of jobs) {
      setSpec(specOf(j.p, j.flavor));
      await frame();
      await frame();
      await new Promise((r) => setTimeout(r, 120));
      const c = ctx.current;
      if (!c) break;
      c.gl.render(c.scene, c.cam);
      const data = c.gl.domElement.toDataURL('image/webp', 0.9);
      const res = await fetch('/api/render-save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: j.key, data }) });
      const js = await res.json();
      setLog((l) => [...l, `${j.key} ${res.ok ? 'ok ' + Math.round(js.bytes / 1024) + 'KB' : 'FAIL'}`]);
    }
    setBusy(false);
    (window as unknown as { __renderDone?: boolean }).__renderDone = true;
  };

  return (
    <div className="flex min-h-screen gap-6 bg-[#777] p-6" dir="ltr">
      <div style={{ width: W / 2, height: H / 2 }} className="shrink-0 bg-[repeating-conic-gradient(#888_0_25%,#999_0_50%)] [background-size:24px_24px]">
        {fontOk && (
          <Canvas
            dpr={2}
            style={{ width: W / 2, height: H / 2 }}
            gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }}
            camera={{ fov: 24, position: [0, 1.1, 9.6], near: 0.1, far: 100 }}
            onCreated={({ gl, camera }) => {
              camera.lookAt(0, -0.05, 0);
            }}
          >
            <LookAt />
            <Grabber onGl={(gl, scene, cam) => (ctx.current = { gl, scene, cam })} />
            <StudioEnv intensity={0.85} />
            <StudioLights floorY={FLOOR_Y[spec.kind] * (SCALE[spec.kind] ?? 1)} rim="#ffffff" />
            <group rotation={[0, TURN[spec.kind] ?? -0.28, 0]} scale={SCALE[spec.kind] ?? 1}>
              <ProductModel s={spec} />
            </group>
          </Canvas>
        )}
      </div>
      <div className="text-sm text-black">
        <button type="button" disabled={!fontOk || busy} onClick={run} className="rounded bg-black px-4 py-2 font-bold text-white disabled:opacity-40" id="render-all">
          {busy ? 'Rendering…' : 'Render all'}
        </button>
        <pre className="mt-4 max-h-[80vh] overflow-auto text-xs">{log.join('\n')}</pre>
      </div>
    </div>
  );
}
