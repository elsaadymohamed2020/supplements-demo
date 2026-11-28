'use client';

import { useId, useState, type CSSProperties } from 'react';
import { renderKey } from './three/spec';
import type { Product } from '@/data/catalog';
import { accentOf, artOf, hexToHsl, hsl, isLight, type Art } from '@/data/art';

/* Rendered product packaging (pure SVG). Every product gets the same studio treatment:
   cylinder/pouch shading, a flavour-coloured label, the FORMETAK mark and a soft floor shadow. */

const ANTON: CSSProperties = { fontFamily: 'var(--font-anton), Impact, "Arial Narrow", sans-serif' };
const BODY: CSSProperties = { fontFamily: 'var(--font-body), system-ui, sans-serif', fontWeight: 800 };

type Props = { p: Product; flavor?: string; className?: string; style?: CSSProperties };

/** Studio render baked from the 3D models (public/renders); falls back to the vector art if missing. */
export function ProductArt({ p, flavor, className, style }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) return <ProductArtSvg p={p} flavor={flavor} className={className} style={style} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/renders/${renderKey(p, flavor)}.webp`}
      alt=""
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      style={{ objectFit: 'contain', ...style }}
    />
  );
}

export function ProductArtSvg({ p, flavor, className, style }: Props) {
  const uid = useId().replace(/:/g, '');
  const art = artOf(p);
  const accent = accentOf(p, flavor);
  const inner = (() => {
    switch (art.kind) {
      case 'tub':
        return <Tub id={uid} art={art} accent={accent} x={56} w={128} top={92} bottom={262} lidTop={60} />;
      case 'tubXL':
        return <Tub id={uid} art={art} accent={accent} x={40} w={160} top={84} bottom={266} lidTop={50} />;
      case 'pouch':
        return <Pouch id={uid} art={art} accent={accent} />;
      case 'bottle':
        return <Bottle id={uid} art={art} accent={accent} />;
      case 'liquid':
        return <Liquid id={uid} art={art} accent={accent} />;
      case 'shaker':
        return <Shaker id={uid} accent={flavor === 'volt' ? '#d6ec1f' : '#151515'} />;
      case 'box':
        return <Box id={uid} art={art} accent={accent} />;
      case 'watch':
        return <Watch id={uid} accent={flavor === 'orange' ? '#f97316' : '#1b1b1b'} />;
      case 'belt':
        return <Belt id={uid} />;
      case 'straps':
        return <Straps id={uid} accent={accent} />;
    }
  })();
  return (
    <svg viewBox="0 0 240 300" className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id={`${uid}-floor`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-cyl`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.62" />
          <stop offset="0.1" stopColor="#000" stopOpacity="0.2" />
          <stop offset="0.27" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.33" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="0.62" stopColor="#000" stopOpacity="0.04" />
          <stop offset="0.86" stopColor="#000" stopOpacity="0.32" />
          <stop offset="1" stopColor="#000" stopOpacity="0.66" />
        </linearGradient>
        <linearGradient id={`${uid}-soft`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.4" />
          <stop offset="0.25" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.42" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="276" rx="92" ry="13" fill={`url(#${uid}-floor)`} />
      {inner}
    </svg>
  );
}

/* ---------- label text block ---------- */
function LabelText({ art, cx, top, w, ink }: { art: Art; cx: number; top: number; w: number; ink: string }) {
  const fs = Math.min(44, (w - 22) / (art.word.length * 0.47));
  return (
    <g fill={ink} textAnchor="middle">
      <g transform={`translate(${cx - 31}, ${top + 6})`}>
        <path d="M2 0h11l-1.6 3H6.7l-.5 1.6h4.7l-1.6 2.9H5.3L3.8 14.5H1.2L5 4.5H2.1z" />
        <text x="16" y="11" textAnchor="start" fontSize="10" letterSpacing="2.2" style={ANTON}>
          FORMETAK
        </text>
      </g>
      <text x={cx} y={top + 24 + fs * 0.86} fontSize={fs} style={ANTON}>
        {art.word}
      </text>
      <text x={cx} y={top + 24 + fs * 0.86 + 15} fontSize="8.5" letterSpacing="1.6" style={BODY} opacity="0.8">
        {art.sub}
      </text>
    </g>
  );
}

/* ---------- tub ---------- */
function Tub({ id, art, accent, x, w, top, bottom, lidTop }: { id: string; art: Art; accent: string; x: number; w: number; top: number; bottom: number; lidTop: number }) {
  const white = art.body === 'white';
  const body = white ? '#ecebe6' : '#141414';
  const ry = w * 0.085;
  const cx = x + w / 2;
  const shape = `M${x},${top} L${x},${bottom} A${w / 2},${ry} 0 0 0 ${x + w},${bottom} L${x + w},${top} Z`;
  const lTop = top + (bottom - top) * 0.2;
  const lBot = top + (bottom - top) * 0.78;
  const ink = isLight(accent) ? '#0a0a0a' : '#ffffff';
  const lidH = top - lidTop + 8;
  return (
    <g>
      <clipPath id={`${id}-clip`}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill={body} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={x} y={lTop} width={w} height={lBot - lTop} fill={accent} />
        <rect x={x} y={lTop} width={w} height="3" fill="#000" opacity="0.18" />
        <rect x={x} y={lBot - 3} width={w} height="3" fill="#000" opacity="0.18" />
        <path d={`M${x},${lBot - 26} L${x + w},${lBot - 52} L${x + w},${lBot} L${x},${lBot} Z`} fill="#000" opacity="0.12" />
        <LabelText art={art} cx={cx} top={lTop} w={w} ink={ink} />
        <text x={cx} y={bottom - 6} textAnchor="middle" fontSize="7" letterSpacing="1.4" fill={white ? '#555' : '#9a9a9a'} style={BODY}>
          {art.spec}
        </text>
        <path d={shape} fill={`url(#${id.replace(/-.*/, '')}-cyl)`} />
      </g>
      {/* lid */}
      <rect x={x - 4} y={lidTop} width={w + 8} height={lidH} rx="5" fill={white ? '#f6f5f1' : '#0b0b0b'} />
      <rect x={x - 4} y={lidTop} width={w + 8} height={lidH} rx="5" fill={`url(#${id.replace(/-.*/, '')}-cyl)`} />
      {Array.from({ length: Math.floor((w + 8) / 7) }).map((_, i) => (
        <rect key={i} x={x - 1 + i * 7} y={lidTop + 6} width="1.2" height={lidH - 12} fill={white ? '#000' : '#fff'} opacity="0.07" />
      ))}
      <ellipse cx={cx} cy={lidTop} rx={w / 2 + 4} ry={ry * 0.9} fill={white ? '#ffffff' : '#222'} />
      <ellipse cx={cx - w * 0.12} cy={lidTop - 1} rx={w * 0.26} ry={ry * 0.35} fill="#fff" opacity={white ? 0.6 : 0.08} />
    </g>
  );
}

/* ---------- pouch ---------- */
function Pouch({ id, art, accent }: { id: string; art: Art; accent: string }) {
  const white = art.body === 'white';
  const shape = 'M54,52 Q120,40 186,52 L194,252 Q120,270 46,252 Z';
  const ink = isLight(accent) ? '#0a0a0a' : '#ffffff';
  const base = id.replace(/-.*/, '');
  return (
    <g>
      <clipPath id={`${id}-pc`}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill={white ? '#efeee9' : '#121212'} />
      <g clipPath={`url(#${id}-pc)`}>
        <rect x="40" y="40" width="160" height="22" fill="#000" opacity="0.25" />
        <path d="M50,74 Q120,66 190,74" stroke={white ? '#000' : '#fff'} strokeOpacity="0.15" strokeWidth="2" fill="none" />
        <rect x="40" y="104" width="160" height="112" fill={accent} />
        <path d="M40,190 L200,160 L200,216 L40,216 Z" fill="#000" opacity="0.12" />
        <LabelText art={art} cx={120} top={104} w={150} ink={ink} />
        <text x="120" y="244" textAnchor="middle" fontSize="7" letterSpacing="1.4" fill={white ? '#555' : '#9a9a9a'} style={BODY}>
          {art.spec}
        </text>
        <path d={shape} fill={`url(#${base}-soft)`} />
        <path d="M78,64 Q74,160 84,248" stroke="#fff" strokeOpacity="0.12" strokeWidth="6" fill="none" />
        <path d="M160,70 Q170,150 158,244" stroke="#000" strokeOpacity="0.18" strokeWidth="5" fill="none" />
      </g>
      <circle cx="120" cy="49" r="4.5" fill="#000" opacity="0.35" />
    </g>
  );
}

/* ---------- pill bottle ---------- */
function Bottle({ id, art, accent }: { id: string; art: Art; accent: string }) {
  const white = art.body === 'white';
  const shape = 'M72,132 Q72,110 92,108 L148,108 Q168,110 168,132 L168,256 Q168,266 156,266 L84,266 Q72,266 72,256 Z';
  const ink = isLight(accent) ? '#0a0a0a' : '#ffffff';
  const base = id.replace(/-.*/, '');
  return (
    <g>
      <clipPath id={`${id}-bc`}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill={white ? '#f2f1ec' : '#161616'} />
      <g clipPath={`url(#${id}-bc)`}>
        <rect x="72" y="140" width="96" height="98" fill={accent} />
        <LabelText art={{ ...art, word: art.word.length > 7 ? art.word.slice(0, 8) : art.word }} cx={120} top={140} w={96} ink={ink} />
        <text x="120" y="256" textAnchor="middle" fontSize="6.5" letterSpacing="1.2" fill={white ? '#666' : '#9a9a9a'} style={BODY}>
          {art.spec}
        </text>
        <path d={shape} fill={`url(#${base}-cyl)`} />
      </g>
      <rect x="82" y="74" width="76" height="38" rx="6" fill={white ? '#141414' : '#0a0a0a'} />
      <rect x="82" y="74" width="76" height="38" rx="6" fill={`url(#${base}-cyl)`} />
      {Array.from({ length: 10 }).map((_, i) => (
        <rect key={i} x={86 + i * 7.2} y="80" width="1.4" height="26" fill="#fff" opacity="0.09" />
      ))}
      <ellipse cx="120" cy="74" rx="38" ry="5" fill="#2a2a2a" />
    </g>
  );
}

/* ---------- liquid bottle ---------- */
function Liquid({ id, art, accent }: { id: string; art: Art; accent: string }) {
  const shape = 'M84,128 Q84,104 104,96 L104,78 L136,78 L136,96 Q156,104 156,128 L156,258 Q156,268 146,268 L94,268 Q84,268 84,258 Z';
  const ink = isLight(accent) ? '#0a0a0a' : '#ffffff';
  const base = id.replace(/-.*/, '');
  return (
    <g>
      <clipPath id={`${id}-lc`}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill="#151515" />
      <g clipPath={`url(#${id}-lc)`}>
        <rect x="84" y="140" width="72" height="104" fill={accent} />
        <LabelText art={{ ...art, word: art.word.slice(0, 9) }} cx={120} top={140} w={84} ink={ink} />
        <path d={shape} fill={`url(#${base}-cyl)`} />
      </g>
      <rect x="100" y="50" width="40" height="30" rx="4" fill="#0b0b0b" />
      <rect x="100" y="50" width="40" height="30" rx="4" fill={`url(#${base}-cyl)`} />
      <ellipse cx="120" cy="50" rx="20" ry="3.4" fill="#2a2a2a" />
    </g>
  );
}

/* ---------- shaker ---------- */
function Shaker({ id, accent }: { id: string; accent: string }) {
  const base = id.replace(/-.*/, '');
  const shape = 'M68,98 L172,98 L162,262 Q161,270 152,270 L88,270 Q79,270 78,262 Z';
  const light = isLight(accent);
  return (
    <g>
      <path d={shape} fill="#ffffff" opacity="0.14" />
      <path d={shape} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M74,190 L166,190 L162,262 Q161,270 152,270 L88,270 Q79,270 78,262 Z" fill="#e9dcc8" opacity="0.55" />
      {Array.from({ length: 7 }).map((_, i) => (
        <g key={i}>
          <rect x="146" y={118 + i * 20} width="12" height="1.5" fill="#fff" opacity="0.5" />
          <text x="142" y={121 + i * 20} textAnchor="end" fontSize="6" fill="#fff" opacity="0.5" style={BODY}>
            {700 - i * 100}
          </text>
        </g>
      ))}
      <text x="104" y="216" textAnchor="middle" fontSize="20" fill={light ? accent : '#d6ec1f'} transform="rotate(-90 104 216)" letterSpacing="3" style={ANTON}>
        FORMETAK
      </text>
      <path d={shape} fill={`url(#${base}-soft)`} opacity="0.7" />
      <rect x="62" y="70" width="116" height="34" rx="6" fill={accent} />
      <rect x="62" y="70" width="116" height="34" rx="6" fill={`url(#${base}-cyl)`} />
      <path d="M92,70 Q92,50 120,48 Q148,50 148,70 Z" fill={accent} />
      <path d="M92,70 Q92,50 120,48 Q148,50 148,70 Z" fill={`url(#${base}-cyl)`} />
      <path d="M150,62 q18,-6 22,10" stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round" />
      <ellipse cx="120" cy="70" rx="58" ry="5" fill="#000" opacity="0.25" />
    </g>
  );
}

/* ---------- gift box ---------- */
function Box({ id, art, accent }: { id: string; art: Art; accent: string }) {
  const ink = isLight(accent) ? '#0a0a0a' : '#ffffff';
  const fs = Math.min(36, 120 / (art.word.length * 0.5));
  return (
    <g>
      {/* side */}
      <path d="M178,118 L206,100 L206,236 L178,262 Z" fill="#0c0c0c" />
      <path d="M190,111 L196,107 L196,244 L190,249 Z" fill={accent} opacity="0.85" />
      {/* front */}
      <rect x="34" y="118" width="144" height="144" fill="#161616" />
      <rect x="34" y="118" width="144" height="144" fill={`url(#${id.replace(/-.*/, '')}-soft)`} opacity="0.6" />
      <rect x="98" y="118" width="16" height="144" fill={accent} />
      <rect x="34" y="176" width="144" height="40" fill={accent} />
      <text x="106" y={196 + fs * 0.3} textAnchor="middle" fontSize={fs} fill={ink} style={ANTON}>
        {art.word}
      </text>
      <text x="106" y="244" textAnchor="middle" fontSize="7" letterSpacing="2" fill="#bdbdbd" style={BODY}>
        FORMETAK {art.sub}
      </text>
      {/* lid (lifted) */}
      <path d="M26,92 L184,92 L214,72 L58,72 Z" fill="#232323" />
      <path d="M26,92 L184,92 L184,112 L26,112 Z" fill="#101010" />
      <path d="M184,92 L214,72 L214,92 L184,112 Z" fill="#070707" />
      <path d="M98,92 L114,92 L144,72 L128,72 Z" fill={accent} />
      <rect x="98" y="92" width="16" height="20" fill={accent} />
      {/* bow */}
      <path d="M120,80 q-30,-26 -34,-6 q-2,12 34,6 Z" fill={accent} />
      <path d="M122,80 q30,-26 34,-6 q2,12 -34,6 Z" fill={accent} />
      <path d="M120,80 q-30,-26 -34,-6 q-2,12 34,6 Z M122,80 q30,-26 34,-6 q2,12 -34,6 Z" fill="#000" opacity="0.15" />
      <circle cx="121" cy="79" r="6" fill={accent} />
    </g>
  );
}

/* ---------- smartwatch ---------- */
function Watch({ id, accent }: { id: string; accent: string }) {
  const base = id.replace(/-.*/, '');
  return (
    <g>
      <rect x="88" y="30" width="64" height="80" rx="18" fill={accent} />
      <rect x="88" y="190" width="64" height="86" rx="18" fill={accent} />
      <rect x="88" y="30" width="64" height="246" rx="18" fill={`url(#${base}-soft)`} opacity="0.6" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx="120" cy={212 + i * 14} r="3" fill="#000" opacity="0.35" />
      ))}
      <rect x="62" y="86" width="116" height="128" rx="34" fill="#2b2b2b" />
      <rect x="68" y="92" width="104" height="116" rx="28" fill="#050505" />
      <rect x="176" y="126" width="8" height="26" rx="3" fill="#3a3a3a" />
      <text x="120" y="146" textAnchor="middle" fontSize="34" fill="#fff" style={ANTON}>
        13:38
      </text>
      <path d="M84,168 h16 l5,-10 l6,20 l6,-26 l6,16 h33" stroke="#d6ec1f" strokeWidth="2.6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <text x="120" y="194" textAnchor="middle" fontSize="9" fill="#d6ec1f" style={BODY}>
        ♥ 128 BPM
      </text>
      <rect x="62" y="86" width="116" height="128" rx="34" fill={`url(#${base}-soft)`} opacity="0.5" />
    </g>
  );
}

/* ---------- lifting belt ---------- */
function Belt({ id }: { id: string }) {
  const base = id.replace(/-.*/, '');
  return (
    <g>
      <ellipse cx="120" cy="170" rx="92" ry="58" fill="none" stroke="#5a341c" strokeWidth="44" />
      <ellipse cx="120" cy="170" rx="92" ry="58" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="44" strokeDasharray="0 300 400" />
      <ellipse cx="120" cy="170" rx="108" ry="72" fill="none" stroke="#d9b48c" strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="4 4" />
      <ellipse cx="120" cy="170" rx="76" ry="44" fill="none" stroke="#d9b48c" strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="4 4" />
      <rect x="96" y="196" width="48" height="52" rx="6" fill="none" stroke="#cfd3da" strokeWidth="7" />
      <rect x="96" y="196" width="48" height="52" rx="6" fill={`url(#${base}-soft)`} opacity="0.5" />
      <rect x="116" y="190" width="7" height="64" rx="3" fill="#e6e9ee" />
      <text x="120" y="130" textAnchor="middle" fontSize="20" fill="#d6ec1f" letterSpacing="3" style={ANTON}>
        FORMETAK
      </text>
    </g>
  );
}

/* ---------- lifting straps ---------- */
function Straps({ id, accent }: { id: string; accent: string }) {
  const base = id.replace(/-.*/, '');
  return (
    <g>
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${120 + s * 42} 160) rotate(${s * 14})`}>
          <path d="M-20,-110 h40 v170 a20,20 0 0 1 -40,0 Z" fill={accent} />
          <path d="M-20,-110 h40 v170 a20,20 0 0 1 -40,0 Z" fill={`url(#${base}-soft)`} opacity="0.7" />
          <rect x="-26" y="10" width="52" height="58" rx="14" fill="#111" />
          <text x="0" y="-20" textAnchor="middle" fontSize="15" fill={isLight(accent) ? '#111' : '#fff'} transform="rotate(-90 0 -20)" letterSpacing="2" style={ANTON}>
            FORMETAK
          </text>
          <path d="M-14,-104 h28" stroke="#000" strokeOpacity="0.25" strokeDasharray="3 3" />
        </g>
      ))}
    </g>
  );
}

/** Coloured studio "stage" behind a product, with the art floating on it */
export function stageStyle(accent: string): CSSProperties {
  const [h, s, l] = hexToHsl(accent);
  // dark packaging must always read, so stages stay mid-to-light; near-greys get a hint of volt
  const sat = s < 0.08 ? 0.05 : Math.min(0.8, s);
  const base = Math.min(0.64, Math.max(0.46, l));
  return {
    background: `radial-gradient(110% 85% at 50% 22%, ${hsl(h, sat, base + 0.14)} 0%, ${hsl(h, sat, base)} 46%, ${hsl(h, sat * 0.9, base - 0.18)} 100%)`,
  };
}
