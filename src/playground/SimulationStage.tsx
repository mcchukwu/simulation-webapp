import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { SITE_NAME } from '../app/site';
import { useDocumentTitle } from '../app/useDocumentTitle';
import { categoryNeighbours } from '../content/registry';
import type { SimulationEntry } from '../content/types';
import { soundBus } from '../engine/audio/bus';
import { playSfx, toggleSound } from '../engine/audio/context';
import { useTheme } from '../theme/useTheme';
import { useMediaQuery } from '../ui/useMediaQuery';
import { usePrefersReducedMotion } from '../ui/usePrefersReducedMotion';
import { ambientAction } from './ambient';
import { StageHud } from './StageHud';
import { StageStatusOverlay } from './StageStatusOverlay';
import { useFullscreen } from './useFullscreen';
import { useHudVisibility } from './useHudVisibility';
import { useSimulationHost } from './useSimulationHost';
import { useStageUi } from './useStageUi';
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
    play,
    pause,
    togglePlay,
    reset,
  } = useSimulationHost(entry, theme, soundBus);
  const stageReady = status === 'ready';
  const ui = useStageUi({
    entry,
    hostReady: stageReady,
    handle,
    playing,
    tier,
    theme,
    params,
    setParam,
    applyPreset,
    play,
    pause,
    togglePlay,
    reset,
  });
  const pageLoading = status === 'loading' || ui.status === 'loading';
  const pageFailed = status === 'failed' || ui.status === 'failed';
  const pageReady = stageReady && (ui.status === 'none' || ui.status === 'ready');
  const displayStatus = pageFailed ? 'failed' : pageReady ? 'ready' : 'loading';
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
    extra: ui.extraInsets,
  });
  const fullscreen = useFullscreen(stageRef);
  const wheel = useWheelGate({ stageRef });
  const navigate = useNavigate();
  const { previous, next } = useMemo(
    () => categoryNeighbours(entry.category, entry.slug),
    [entry.category, entry.slug],
  );
  useDocumentTitle(`${entry.meta.title} | ${SITE_NAME}`);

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

  function onStageAction(action: StageAction) {
    switch (action) {
      case 'toggle-play':
        playSfx('tap');
        togglePlay();
        break;
      case 'reset':
        playSfx('reset');
        reset();
        break;
      case 'info':
        playSfx('tap');
        setInfoOpen(true);
        break;
      case 'toggle-hud':
        playSfx('tap');
        hud.toggle();
        break;
      case 'mute':
        toggleSound();
        break;
    }
  }

  useStageShortcuts({
    modalOpen,
    onAction: onStageAction,
    previousSlug: previous?.slug ?? null,
    nextSlug: next?.slug ?? null,
    onNavigate: (slug) => {
      playSfx('nav');
      navigate(`/sim/${slug}`);
    },
  });

  return (
    <div
      ref={stageRef}
      data-slot="stage"
      data-status={displayStatus}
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
        ready={pageReady}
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
        customUi={ui.customUi}
        hideDefaultControls={ui.hideDefaultControls}
      />

      <StageStatusOverlay
        loading={pageLoading}
        failed={pageFailed}
        hostFailed={status === 'failed'}
      />
    </div>
  );
}
