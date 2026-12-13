import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SITE_NAME } from '../app/site';
import { neighbours } from '../content/registry';
import type { SimulationEntry } from '../content/types';
import { useMediaQuery } from '../ui/useMediaQuery';
import { usePrefersReducedMotion } from '../ui/usePrefersReducedMotion';
import { AboutSection } from './AboutSection';
import { StageHud } from './StageHud';
import { useFullscreen } from './useFullscreen';
import { useHudVisibility } from './useHudVisibility';
import { useSimulationHost } from './useSimulationHost';
import { useStageInsets } from './useStageInsets';
import { useStageShortcuts, type StageAction } from './useStageShortcuts';
import { useWheelGate } from './useWheelGate';

export function SimulationStage({ entry }: { entry: SimulationEntry }) {
  const {
    containerRef,
    status,
    handle,
    playing,
    tier,
    params,
    setParam,
    applyPreset,
    togglePlay,
    reset,
  } = useSimulationHost(entry);
  const isDesktop = useMediaQuery('(min-width: 1100px)');
  const reducedMotion = usePrefersReducedMotion();
  const [infoOpen, setInfoOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [mobileDockOpen, setMobileDockOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const transportRef = useRef<HTMLDivElement>(null);
  const peekRef = useRef<HTMLDivElement>(null);

  const modalOpen = infoOpen || presetsOpen || mobileDockOpen;
  const hud = useHudVisibility({ enabled: isDesktop && !reducedMotion, blocked: modalOpen });
  const insets = useStageInsets({
    active: status === 'ready',
    desktop: isDesktop,
    topRef,
    dockRef,
    transportRef,
    peekRef,
  });
  const fullscreen = useFullscreen(stageRef);
  const wheel = useWheelGate({ stageRef });
  const navigate = useNavigate();
  const { previous, next } = useMemo(() => neighbours(entry.slug), [entry.slug]);

  useEffect(() => {
    handle?.setViewInsets(insets);
  }, [handle, insets]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${entry.meta.title} | ${SITE_NAME}`;
    return () => {
      document.title = previousTitle;
    };
  }, [entry.meta.title]);

  function onStageAction(action: StageAction) {
    switch (action) {
      case 'toggle-play':
        togglePlay();
        break;
      case 'reset':
        reset();
        break;
      case 'info':
        setInfoOpen(true);
        break;
      case 'toggle-hud':
        hud.toggle();
        break;
      case 'mute':
        // The audio engine and the shared mute preference arrive in the next step.
        break;
    }
  }

  useStageShortcuts({
    modalOpen,
    onAction: onStageAction,
    previousSlug: previous?.slug ?? null,
    nextSlug: next?.slug ?? null,
    onNavigate: (slug) => navigate(`/sim/${slug}`),
  });

  return (
    <>
      <div
        ref={stageRef}
        className={cn(
          'relative w-full overflow-hidden bg-shadow',
          fullscreen.isFullscreen ? 'h-dvh' : 'stage-height',
          '[&_canvas:focus-visible]:outline-2 [&_canvas:focus-visible]:outline-offset-[-2px] [&_canvas:focus-visible]:outline-stage-accent',
        )}
        onPointerDown={wheel.onPointerDown}
        onFocus={wheel.onFocus}
      >
        <div ref={containerRef} className="absolute inset-0" />

        <StageHud
          entry={entry}
          ready={status === 'ready'}
          tier={tier}
          playing={playing}
          params={params}
          onParamChange={setParam}
          onTogglePlay={togglePlay}
          onReset={reset}
          presetsOpen={presetsOpen}
          onPresetsOpenChange={setPresetsOpen}
          onApplyPreset={applyPreset}
          infoOpen={infoOpen}
          onInfoOpenChange={setInfoOpen}
          mobileDockOpen={mobileDockOpen}
          onMobileDockOpenChange={setMobileDockOpen}
          dockCollapsed={dockCollapsed}
          onDockCollapsedChange={setDockCollapsed}
          isDesktop={isDesktop}
          visible={hud.visible}
          hudRef={hud.hudRef}
          onPointerOver={hud.onPointerOver}
          onPointerOut={hud.onPointerOut}
          topRef={topRef}
          dockRef={dockRef}
          transportRef={transportRef}
          peekRef={peekRef}
          canFullscreen={fullscreen.canFullscreen}
          isFullscreen={fullscreen.isFullscreen}
          onToggleFullscreen={fullscreen.toggle}
        />

        {status !== 'ready' ? (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center p-6">
            <div className="glass-overlay pointer-events-auto grid max-w-[38ch] justify-items-center gap-3 px-5 py-4 text-center">
              <p className="text-sm text-stage-text-dim">
                {status === 'loading'
                  ? 'Loading the simulation...'
                  : 'This simulation could not start. WebGL may be unavailable in this browser.'}
              </p>
              {status === 'failed' ? (
                <Button variant="hud" onClick={() => window.location.reload()}>
                  Reload
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <AboutSection meta={entry.meta} />
    </>
  );
}
