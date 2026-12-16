import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { DesktopDock } from './DesktopDock';
import { InfoPanel } from './InfoPanel';
import { MobileControls } from './MobileControls';
import { PresetsDialog } from './PresetsDialog';
import { StageEdgeNav } from './StageEdgeNav';
import type { StageHudProps } from './StageHud.types';
import { StageTopBar } from './StageTopBar';
import { TransportBar } from './TransportBar';

export function StageHud({
  entry,
  ready,
  tier,
  playing,
  params,
  onParamChange,
  onTogglePlay,
  onReset,
  presetsOpen,
  onPresetsOpenChange,
  onApplyPreset,
  infoOpen,
  onInfoOpenChange,
  mobileSheetOpen,
  onMobileSheetOpenChange,
  dockCollapsed,
  onDockCollapsedChange,
  isDesktop,
  visible,
  hudRef,
  onPointerOver,
  onPointerOut,
  topRef,
  dockRef,
  bottomRef,
  canFullscreen,
  isFullscreen,
  onToggleFullscreen,
  previous,
  next,
  onNavigateSimulation,
  customUi,
  hideDefaultControls,
}: StageHudProps) {
  const meta = entry.meta;
  const presets = entry.presets ?? [];
  const CustomUi = customUi?.Component ?? null;
  const infoButtonRef = useRef<HTMLButtonElement>(null);
  const presetsButtonRef = useRef<HTMLButtonElement>(null);
  const modalOpen = infoOpen || presetsOpen || mobileSheetOpen;
  const [barHeight, setBarHeight] = useState(56);

  useEffect(() => {
    const bar = topRef.current;
    if (!bar) return;
    const update = () => setBarHeight(bar.getBoundingClientRect().height);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [topRef]);

  const stageStyle = { '--stage-bar-height': `${barHeight}px` } as CSSProperties;

  return (
    <div
      ref={hudRef}
      data-hud-visible={visible}
      style={stageStyle}
      className="pointer-events-none absolute inset-0 z-10"
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      <div ref={topRef} className="pointer-events-none absolute inset-x-0 top-0 z-20">
        <StageTopBar
          category={meta.category}
          title={meta.title}
          summary={meta.summary}
          backTo={`/category/${meta.category}`}
          tier={tier}
          canFullscreen={canFullscreen}
          isFullscreen={isFullscreen}
          onToggleFullscreen={onToggleFullscreen}
          onOpenInfo={() => onInfoOpenChange(true)}
          infoButtonRef={infoButtonRef}
        />
        {!modalOpen ? (
          <StageEdgeNav
            previous={previous}
            next={next}
            onNavigate={onNavigateSimulation}
            className="absolute inset-x-0 top-full px-4 pt-3 sm:px-6"
          />
        ) : null}
      </div>

      <div
        data-hud-controls
        className={cn(
          'pointer-events-none absolute inset-0 transition-opacity duration-300',
          visible ? 'opacity-100' : 'hud-hidden opacity-0',
        )}
      >
        {CustomUi && customUi ? (
          <div data-slot="sim-ui" className="pointer-events-none absolute inset-0">
            <CustomUi {...customUi.props} />
          </div>
        ) : null}

        {!hideDefaultControls && ready && isDesktop ? (
          <DesktopDock
            containerRef={dockRef}
            controls={entry.controls}
            values={params}
            onChange={onParamChange}
            collapsed={dockCollapsed}
            onCollapsedChange={onDockCollapsedChange}
          />
        ) : null}

        {!hideDefaultControls && ready ? (
          <>
            {isDesktop ? (
              <div
                ref={bottomRef}
                className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center"
              >
                <TransportBar
                  playing={playing}
                  onTogglePlay={onTogglePlay}
                  onReset={onReset}
                  presetCount={presets.length}
                  onOpenPresets={() => onPresetsOpenChange(true)}
                  presetButtonRef={presetsButtonRef}
                />
              </div>
            ) : null}

            {isDesktop ? (
              <p
                data-slot="stage-hint"
                className="stage-hint pointer-events-none absolute bottom-[2.25rem] left-4 max-w-[calc(100%_-_7rem)] text-sm text-muted-foreground sm:left-6"
              >
                Drag to orbit. Click, then scroll to zoom.
              </p>
            ) : null}

            {!isDesktop ? (
              <div
                ref={bottomRef}
                className="absolute inset-x-4 bottom-3 sm:inset-x-6 sm:flex sm:justify-center"
              >
                <MobileControls
                  title={meta.title}
                  controls={entry.controls}
                  values={params}
                  onChange={onParamChange}
                  tier={tier}
                  playing={playing}
                  onTogglePlay={onTogglePlay}
                  onReset={onReset}
                  presetCount={presets.length}
                  onOpenPresets={() => onPresetsOpenChange(true)}
                  presetButtonRef={presetsButtonRef}
                  open={mobileSheetOpen}
                  onOpenChange={onMobileSheetOpenChange}
                />
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      <InfoPanel
        open={infoOpen}
        onOpenChange={onInfoOpenChange}
        meta={meta}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          infoButtonRef.current?.focus();
        }}
      />
      {!hideDefaultControls ? (
        <PresetsDialog
          open={presetsOpen}
          onOpenChange={onPresetsOpenChange}
          presets={presets}
          onApply={onApplyPreset}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            presetsButtonRef.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
}
