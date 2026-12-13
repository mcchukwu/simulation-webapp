import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { StatusCard } from '@/components/ui/status-card';
import { cn } from '@/lib/utils';
import { SITE_NAME } from '../app/site';
import { categoryNeighbours } from '../content/registry';
import type { SimulationEntry } from '../content/types';
import { soundBus } from '../engine/audio/bus';
import { toggleMute } from '../engine/audio/mute';
import { useTheme } from '../theme/useTheme';
import { useMediaQuery } from '../ui/useMediaQuery';
import { usePrefersReducedMotion } from '../ui/usePrefersReducedMotion';
import { ambientAction } from './ambient';
import { StageHud } from './StageHud';
import { useFullscreen } from './useFullscreen';
import { useHudVisibility } from './useHudVisibility';
import { useSimulationHost } from './useSimulationHost';
import { useStageInsets } from './useStageInsets';
import { useStageShortcuts, type StageAction } from './useStageShortcuts';
import { useWheelGate } from './useWheelGate';

export function SimulationStage({ entry }: { entry: SimulationEntry }) {
  const { theme } = useTheme();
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
  } = useSimulationHost(entry, theme, soundBus);
  const isDesktop = useMediaQuery('(min-width: 1100px)');
  const reducedMotion = usePrefersReducedMotion();
  const [infoOpen, setInfoOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const modalOpen = infoOpen || presetsOpen || mobileSheetOpen;
  const hud = useHudVisibility({ enabled: isDesktop && !reducedMotion, blocked: modalOpen });
  const insets = useStageInsets({
    active: status === 'ready',
    desktop: isDesktop,
    topRef,
    dockRef,
    bottomRef,
  });
  const fullscreen = useFullscreen(stageRef);
  const wheel = useWheelGate({ stageRef });
  const navigate = useNavigate();
  const { previous, next } = useMemo(
    () => categoryNeighbours(entry.category, entry.slug),
    [entry.category, entry.slug],
  );

  useEffect(() => {
    handle?.setViewInsets(insets);
  }, [handle, insets]);

  useEffect(() => {
    if (ambientAction(entry.ambient, status === 'ready', playing) === 'start') {
      soundBus.setProfile(entry.ambient ?? 'none');
    } else {
      soundBus.stopAmbient();
    }
    return () => soundBus.stopAmbient();
  }, [entry.ambient, status, playing]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${entry.meta.title} | ${SITE_NAME}`;
    return () => {
      document.title = previousTitle;
    };
  }, [entry.meta.title]);

  function togglePlayWithSound() {
    soundBus.play('tap');
    togglePlay();
  }

  function resetWithSound() {
    soundBus.play('reset');
    reset();
  }

  function onStageAction(action: StageAction) {
    switch (action) {
      case 'toggle-play':
        togglePlayWithSound();
        break;
      case 'reset':
        resetWithSound();
        break;
      case 'info':
        setInfoOpen(true);
        break;
      case 'toggle-hud':
        hud.toggle();
        break;
      case 'mute':
        toggleMute();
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
    <div
      ref={stageRef}
      data-slot="stage"
      data-status={status}
      className={cn(
        'relative w-full overflow-hidden bg-background',
        fullscreen.isFullscreen ? 'h-dvh' : 'stage-height',
        '[&_canvas:focus-visible]:outline-2 [&_canvas:focus-visible]:outline-offset-[-2px] [&_canvas:focus-visible]:outline-focus',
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
        onTogglePlay={togglePlayWithSound}
        onReset={resetWithSound}
        presetsOpen={presetsOpen}
        onPresetsOpenChange={setPresetsOpen}
        onApplyPreset={(preset) => {
          soundBus.play('tap');
          applyPreset(preset);
        }}
        infoOpen={infoOpen}
        onInfoOpenChange={setInfoOpen}
        mobileSheetOpen={mobileSheetOpen}
        onMobileSheetOpenChange={setMobileSheetOpen}
        dockCollapsed={dockCollapsed}
        onDockCollapsedChange={setDockCollapsed}
        isDesktop={isDesktop}
        visible={hud.visible}
        hudRef={hud.hudRef}
        onPointerOver={hud.onPointerOver}
        onPointerOut={hud.onPointerOut}
        topRef={topRef}
        dockRef={dockRef}
        bottomRef={bottomRef}
        canFullscreen={fullscreen.canFullscreen}
        isFullscreen={fullscreen.isFullscreen}
        onToggleFullscreen={fullscreen.toggle}
        previous={previous ? { slug: previous.slug, title: previous.meta.title } : null}
        next={next ? { slug: next.slug, title: next.meta.title } : null}
        onNavigateSimulation={(slug) => navigate(`/sim/${slug}`)}
      />

      {status !== 'ready' ? (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center p-6">
          <StatusCard
            className="pointer-events-auto"
            title={status === 'loading' ? 'Loading' : 'Could not start'}
            description={
              status === 'loading'
                ? 'Loading the simulation...'
                : 'This simulation could not start. WebGL may be unavailable in this browser.'
            }
            action={
              status === 'failed' ? (
                <Button variant="secondary" onClick={() => window.location.reload()}>
                  Reload
                </Button>
              ) : null
            }
          />
        </div>
      ) : null}
    </div>
  );
}
