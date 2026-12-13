import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PAGE_COLUMN } from '../app/pageColumn';
import { findSimulation } from '../content/registry';
import type { SimHostHandle } from '../engine/host';
import { Page } from './Page';

type Status = 'loading' | 'ready' | 'failed';

export function Simulation() {
  const { slug = '' } = useParams();
  const entry = useMemo(() => findSimulation(slug), [slug]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    const container = containerRef.current;
    if (!entry || !container) return;

    let disposed = false;
    let teardown: (() => void) | undefined;
    setStatus('loading');

    async function start() {
      try {
        const [host, definition] = await Promise.all([import('../engine/host'), entry!.load()]);
        if (disposed) return;
        const handle: SimHostHandle = await host.mount(container!, definition);
        if (disposed) {
          handle.dispose();
          return;
        }
        teardown = () => handle.dispose();
        setStatus('ready');
      } catch (error) {
        console.error('Simulation failed to start', error);
        if (!disposed) setStatus('failed');
      }
    }

    void start();

    return () => {
      disposed = true;
      teardown?.();
    };
  }, [entry]);

  if (!entry) {
    return (
      <div className={PAGE_COLUMN}>
        <Page eyebrow="Simulation" title="Simulation not found">
          <p className="max-w-[60ch] text-lg text-muted-foreground">
            There is no simulation with the address <code>{slug || '(empty)'}</code>.
          </p>
          <p>
            <Link to="/explore">Browse every simulation</Link>
          </p>
        </Page>
      </div>
    );
  }

  return (
    <div className="stage-height relative w-full overflow-hidden bg-shadow">
      <div ref={containerRef} className="absolute inset-0" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 sm:p-6">
        <div className="glass-overlay pointer-events-auto px-4 py-3">
          <p className="font-display text-xs font-semibold tracking-[0.14em] text-stage-accent uppercase">
            {entry.category.replace(/-/g, ' ')}
          </p>
          <h1 className="text-xl text-stage-text">{entry.meta.title}</h1>
        </div>
        <Link
          className="glass-overlay pointer-events-auto inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-stage-text no-underline transition-colors hover:text-stage-accent"
          to="/explore"
        >
          Explore
        </Link>
      </div>

      <p className="stage-hint stage-bottom pointer-events-none absolute inset-x-0 text-center text-sm text-stage-text-dim">
        Drag to orbit. Scroll to zoom.
      </p>

      {status !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center p-6">
          <p className="glass-overlay max-w-[38ch] px-5 py-4 text-center text-sm text-stage-text-dim">
            {status === 'loading'
              ? 'Loading the attractor...'
              : 'This simulation could not start. WebGL may be unavailable in this browser.'}
          </p>
        </div>
      )}
    </div>
  );
}
