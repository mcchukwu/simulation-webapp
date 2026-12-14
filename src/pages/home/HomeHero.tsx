import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { usePrefersReducedMotion } from '../../ui/usePrefersReducedMotion';
import { useTheme } from '../../theme/useTheme';
import type { HeroHandle } from '../../home/hero/mount';
import { HeroContent } from './HeroContent';

type HeroStatus = 'poster' | 'live' | 'static';

const DRAG_THRESHOLD_PX = 5;

/**
 * The home hero: a particle galaxy that orbits on a flat rotation curve,
 * shears its arms, and answers the pointer with parallax and novas. The
 * headline is ordinary, readable text above it. Reduced motion, WebGL
 * failure and context loss fall back to the CSS galaxy poster.
 */
export function HomeHero() {
  const { theme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const themeRef = useRef(theme);
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HeroHandle | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: number;
    touch: boolean;
  } | null>(null);
  const [status, setStatus] = useState<HeroStatus>('poster');
  const effectiveStatus: HeroStatus = reducedMotion ? 'static' : status;

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    handleRef.current?.setTheme(theme);
  }, [theme, effectiveStatus]);

  useEffect(() => {
    if (reducedMotion) return;

    const container = hostRef.current;
    if (!container) return;

    let disposed = false;
    let handle: HeroHandle | null = null;
    let idle = 0;

    const start = () => {
      idle = 0;
      void import('../../home/hero/mount').then(async ({ mountHero }) => {
        if (disposed) return;
        try {
          handle = await mountHero(container, {
            theme: themeRef.current,
            onLost: () => setStatus('static'),
          });
        } catch (error) {
          console.error('Hero failed to start', error);
          handle = null;
        }
        if (disposed) {
          handle?.dispose();
          return;
        }
        if (!handle) {
          setStatus('static');
          return;
        }
        handleRef.current = handle;
        setStatus('live');
      });
    };

    // The galaxy starts after first paint, so it never delays reading.
    const requestIdle =
      typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback : null;
    if (requestIdle) {
      idle = requestIdle(start, { timeout: 900 });
    } else {
      idle = window.setTimeout(start, 400);
    }

    return () => {
      disposed = true;
      if (typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idle);
      } else {
        window.clearTimeout(idle);
      }
      handle?.dispose();
      handleRef.current = null;
    };
  }, [reducedMotion]);

  function localPoint(event: ReactPointerEvent<HTMLElement>): [number, number] {
    const rect = event.currentTarget.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  }

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    if ((event.target as Element).closest('a,button')) {
      if (!dragRef.current) handleRef.current?.pointerLeave();
      return;
    }
    const [x, y] = localPoint(event);
    handleRef.current?.setPointer(x, y);

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.moved = Math.max(
      drag.moved,
      Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY),
    );
    if (drag.touch) {
      const totalX = Math.abs(event.clientX - drag.startX);
      const totalY = Math.abs(event.clientY - drag.startY);
      if (totalX > 6 && totalX < totalY) return;
    }
    if (drag.moved >= DRAG_THRESHOLD_PX) handleRef.current?.dragBy(dx, dy);
  }

  function onPointerLeave(event: ReactPointerEvent<HTMLElement>) {
    if (dragRef.current?.pointerId === event.pointerId) return;
    handleRef.current?.pointerLeave();
  }

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if ((event.target as Element).closest('a,button')) return;
    const [x, y] = localPoint(event);
    handleRef.current?.setPointer(x, y);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      moved: 0,
      touch: event.pointerType === 'touch',
    };
    if (event.pointerType !== 'touch') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function finishPointer(event: ReactPointerEvent<HTMLElement>, cancelled: boolean) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!cancelled && drag.moved < DRAG_THRESHOLD_PX) {
      const [x, y] = localPoint(event);
      handleRef.current?.tap(x, y);
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLElement>) {
    finishPointer(event, false);
  }

  function onPointerCancel(event: ReactPointerEvent<HTMLElement>) {
    finishPointer(event, true);
  }

  return (
    <section
      aria-labelledby="home-title"
      data-slot="hero"
      data-status={effectiveStatus}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerLeave={onPointerLeave}
      className="relative isolate cursor-grab touch-pan-y overflow-hidden bg-background active:cursor-grabbing"
    >
      <HeroContent hostRef={hostRef} />
    </section>
  );
}
