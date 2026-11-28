'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

type Fly = { id: number; x: number; y: number; tx: number; ty: number; color: string };

/** Fire from any button: a coloured dot arcs from the button into the header cart. */
export function flyToCart(from: Element, color: string) {
  const a = from.getBoundingClientRect();
  const cart = document.getElementById('cart-btn');
  if (!cart) return;
  const b = cart.getBoundingClientRect();
  window.dispatchEvent(
    new CustomEvent('fly-to-cart', {
      detail: { x: a.left + a.width / 2, y: a.top + a.height / 2, tx: b.left + b.width / 2, ty: b.top + b.height / 2, color },
    }),
  );
}

export function FlyLayer() {
  const [items, setItems] = useState<Fly[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as Omit<Fly, 'id'>;
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { ...d, id }]);
      setTimeout(() => {
        setItems((x) => x.filter((i) => i.id !== id));
        window.dispatchEvent(new Event('cart-bump'));
      }, 720);
    };
    window.addEventListener('fly-to-cart', on);
    return () => window.removeEventListener('fly-to-cart', on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-0 z-[140]" aria-hidden>
      <AnimatePresence>
        {items.map((f) => (
          <motion.span
            key={f.id}
            className="absolute h-5 w-5 rounded-full shadow-[0_0_24px_currentColor] ring-2 ring-white/70"
            style={{ background: f.color, color: f.color, left: -10, top: -10 }}
            initial={{ x: f.x, y: f.y, scale: 1, opacity: 1 }}
            animate={{ x: [f.x, (f.x + f.tx) / 2, f.tx], y: [f.y, Math.min(f.y, f.ty) - 120, f.ty], scale: [1, 1.3, 0.4], opacity: [1, 1, 0.6] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.5, 0, 0.3, 1] }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
