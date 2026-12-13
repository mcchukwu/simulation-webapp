import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePrefersReducedMotion } from '../../ui/usePrefersReducedMotion';
import type { HeroHandle } from '../../home/hero/mount';

type HeroStatus = 'poster' | 'live' | 'static';

const secondaryButton =
  'border-[var(--hero-border)] bg-[color-mix(in_srgb,var(--hero-text)_7%,transparent)] text-[var(--hero-text)] hover:bg-[color-mix(in_srgb,var(--hero-text)_13%,transparent)]';

/**
 * The home hero: a particle galaxy that orbits on a flat rotation curve,
 * shears its arms, and answers the pointer with parallax and novas. The
 * headline is ordinary, readable text above it. Reduced motion, WebGL
 * failure and context loss fall back to the CSS galaxy poster.
 */
export function HomeHero() {
  const reducedMotion = usePrefersReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HeroHandle | null>(null);
  const [status, setStatus] = useState<HeroStatus>('poster');
  const effectiveStatus: HeroStatus = reducedMotion ? 'static' : status;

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
          handle = await mountHero(container, { onLost: () => setStatus('static') });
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

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    if ((event.target as Element).closest('a,button')) {
      handleRef.current?.pointerLeave();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    handleRef.current?.setPointer(event.clientX - rect.left, event.clientY - rect.top);
  }

  function onPointerLeave() {
    handleRef.current?.pointerLeave();
  }

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if ((event.target as Element).closest('a,button')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    handleRef.current?.tap(event.clientX - rect.left, event.clientY - rect.top);
  }

  return (
    <section
      aria-labelledby="home-title"
      data-slot="hero"
      data-status={effectiveStatus}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerLeave={onPointerLeave}
      className="relative isolate overflow-hidden border-b border-[var(--hero-border)] bg-[var(--hero-bg)]"
    >
      <div aria-hidden className="hero-poster absolute inset-0" />
      <div ref={hostRef} aria-hidden className="absolute inset-0" />
      <div
        aria-hidden
        className="hero-scrim pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
      />

      <div className="page-gutter relative z-10 mx-auto flex min-h-[clamp(520px,88dvh,840px)] w-full max-w-[var(--content-width)] flex-col justify-end pt-24 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1
            id="home-title"
            className="text-balance font-display text-[clamp(2.35rem,5.4vw,4rem)] font-semibold leading-[1.05] tracking-tight text-[var(--hero-text)]"
          >
            Play with how the world works.
          </h1>
          <p className="mx-auto mt-4 max-w-[54ch] text-base text-[var(--hero-text-dim)] sm:text-lg">
            A free, open source library of interactive 3D simulations, from galaxies to ripples.
            Move through the sky, then step inside.
          </p>
          <p className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link to="/explore">Explore simulations</Link>
            </Button>
            <Button asChild variant="outline" className={secondaryButton}>
              <Link to="/sim/lorenz">Try the Lorenz attractor</Link>
            </Button>
          </p>
        </div>
      </div>
    </section>
  );
}
