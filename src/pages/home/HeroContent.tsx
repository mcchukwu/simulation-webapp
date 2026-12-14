import type { RefObject } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { allCategories, allSimulations } from '../../content/registry';
import { catalogueSummary } from '../../catalogue/counts';

const metricsLine = catalogueSummary(allSimulations().length, allCategories().length);

export function HeroContent({ hostRef }: { hostRef: RefObject<HTMLDivElement | null> }) {
  return (
    <>
      <div aria-hidden className="hero-poster absolute inset-0" />
      <div ref={hostRef} aria-hidden className="absolute inset-0 select-none" />
      <div
        aria-hidden
        className="hero-scrim pointer-events-none absolute inset-x-0 bottom-0 h-[70%]"
      />

      <div className="page-gutter hero-frame relative z-10 mx-auto flex w-full max-w-[var(--content-width)] flex-col justify-end">
        <div className="mx-auto max-w-3xl text-center">
          <p className="font-display text-[0.7rem] font-semibold tracking-[0.16em] text-foreground/80 uppercase">
            {metricsLine}
          </p>
          <h1
            id="home-title"
            className="mt-4 text-balance font-display text-[clamp(2.8rem,7vw,5.2rem)] font-semibold leading-[0.98] tracking-tight text-foreground"
          >
            Poke the <span className="headline-shimmer">universe.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[46ch] text-base text-muted-foreground sm:text-lg">
            An open-source lab of simulations for the systems behind everyday life.
          </p>
          <p className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild className="button-loop">
              <Link to="/explore">Enter the lab</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/sim/lorenz">See chaos unfold</Link>
            </Button>
          </p>
        </div>
      </div>
    </>
  );
}
