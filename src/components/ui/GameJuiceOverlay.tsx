import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

interface FlyingToken {
  id: number;
  kind: 'coin' | 'star';
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  midX: number;
  midY: number;
  delay: number;
}

interface TapBurst {
  id: number;
  x: number;
  y: number;
}

type CoinFlyEventDetail = {
  kind: 'coin' | 'star';
  x?: number;
  y?: number;
  count?: number;
};

const EVENT_NAME = 'toybox:juice-fly';

let seq = 1;

/**
 * Fires animated glowing coins/stars from either an optional element/point or
 * screen center straight toward the TopHud coin/star counter.
 */
export function emitCoinFly(sourceEl?: HTMLElement | null, count = 4) {
  if (typeof window === 'undefined') return;
  const rect = sourceEl?.getBoundingClientRect();
  const detail: CoinFlyEventDetail = {
    kind: 'coin',
    x: rect ? rect.left + rect.width / 2 : window.innerWidth * 0.5,
    y: rect ? rect.top + rect.height / 2 : window.innerHeight * 0.52,
    count: Math.min(6, Math.max(2, count)),
  };
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail }));
}

export function emitStarFly(sourceEl?: HTMLElement | null, count = 3) {
  if (typeof window === 'undefined') return;
  const rect = sourceEl?.getBoundingClientRect();
  const detail: CoinFlyEventDetail = {
    kind: 'star',
    x: rect ? rect.left + rect.width / 2 : window.innerWidth * 0.5,
    y: rect ? rect.top + rect.height / 2 : window.innerHeight * 0.45,
    count: Math.min(5, Math.max(1, count)),
  };
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail }));
}

const SPARK_OFFSETS = [
  { dx: -18, dy: -16, color: '#FFD13B', size: 6 },
  { dx: 18, dy: -14, color: '#4AA9E6', size: 5 },
  { dx: -14, dy: 16, color: '#7AC943', size: 5 },
  { dx: 16, dy: 15, color: '#F59E0B', size: 6 },
  { dx: 0, dy: -22, color: '#FFFFFF', size: 4 },
];

export function GameJuiceOverlay() {
  const shouldReduceMotion = useReducedMotion();
  const [tokens, setTokens] = useState<FlyingToken[]>([]);
  const [bursts, setBursts] = useState<TapBurst[]>([]);

  useEffect(() => {
    if (shouldReduceMotion) return;

    const onFly = (evt: Event) => {
      const custom = evt as CustomEvent<CoinFlyEventDetail>;
      const detail = custom.detail;
      if (!detail) return;
      const targetSelector =
        detail.kind === 'star' ? '[data-hud-target="stars"]' : '[data-hud-target="coins"]';
      const targetEl = document.querySelector<HTMLElement>(targetSelector);
      const targetRect = targetEl?.getBoundingClientRect();
      const endX = targetRect ? targetRect.left + targetRect.width / 2 : window.innerWidth * 0.25;
      const endY = targetRect ? targetRect.top + targetRect.height / 2 : 28;
      const baseStartX = detail.x ?? window.innerWidth * 0.5;
      const baseStartY = detail.y ?? window.innerHeight * 0.52;
      const count = detail.count ?? 4;

      const created: FlyingToken[] = Array.from({ length: count }, (_, idx) => {
        const jitterX = (idx - (count - 1) / 2) * 26;
        const jitterY = (idx % 2 === 0 ? -1 : 1) * 14;
        const sx = baseStartX + jitterX;
        const sy = baseStartY + jitterY;
        const midX = (sx + endX) / 2 + (idx % 2 === 0 ? -36 : 36);
        const midY = Math.min(sy, endY) - 64 - idx * 8;
        return {
          id: seq++,
          kind: detail.kind,
          startX: sx,
          startY: sy,
          endX,
          endY,
          midX,
          midY,
          delay: idx * 0.055,
        };
      });

      setTokens((prev) => [...prev, ...created]);
      window.setTimeout(() => {
        const ids = new Set(created.map((c) => c.id));
        setTokens((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 1150);
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('button, [role="button"], article');
      if (!interactive) return;
      const id = seq++;
      setBursts((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 480);
    };

    window.addEventListener(EVENT_NAME, onFly);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener(EVENT_NAME, onFly);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [shouldReduceMotion]);

  if (shouldReduceMotion) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      {/* Interactive touch sparkle pops */}
      <AnimatePresence>
        {bursts.map((burst) => (
          <div
            key={burst.id}
            style={{ left: burst.x, top: burst.y }}
            className="fixed -translate-x-1/2 -translate-y-1/2"
          >
            <motion.span
              initial={{ scale: 0.25, opacity: 0.7 }}
              animate={{ scale: 1.9, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.36, ease: 'easeOut' }}
              className="block w-7 h-7 rounded-full border-2 border-[#FFD13B]/90"
            />
            {SPARK_OFFSETS.map((sp, i) => (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                animate={{ x: sp.dx, y: sp.dy, scale: 0.2, opacity: 0 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                style={{
                  width: sp.size,
                  height: sp.size,
                  backgroundColor: sp.color,
                  top: '50%',
                  left: '50%',
                  marginLeft: -sp.size / 2,
                  marginTop: -sp.size / 2,
                }}
                className="absolute rounded-full shadow-xs"
              />
            ))}
          </div>
        ))}
      </AnimatePresence>

      {/* Flying coins & stars arcing smoothly into TopHud */}
      <AnimatePresence>
        {tokens.map((t) => (
          <motion.div
            key={t.id}
            initial={{
              x: t.startX - 14,
              y: t.startY - 14,
              scale: 0.55,
              opacity: 0,
              rotate: -25,
            }}
            animate={{
              x: [t.startX - 14, t.midX - 14, t.endX - 14],
              y: [t.startY - 14, t.midY - 14, t.endY - 14],
              scale: [0.7, 1.3, 0.75],
              opacity: [0, 1, 1, 0],
              rotate: [0, 180, 360],
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.78,
              delay: t.delay,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="fixed top-0 left-0 w-7 h-7 flex items-center justify-center text-xl drop-shadow-[0_3px_6px_rgba(245,158,11,0.55)] select-none"
          >
            {t.kind === 'star' ? '⭐' : '🪙'}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
