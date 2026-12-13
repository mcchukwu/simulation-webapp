import { useRef } from 'react';
import { cn } from '@/lib/utils';
import { DesktopDock } from './DesktopDock';
import { HudTitle } from './HudTitle';
import { InfoPanel } from './InfoPanel';
import { MobileDock } from './MobileDock';
import { PresetsDialog } from './PresetsDialog';
import type { StageHudProps } from './StageHud.types';
import { SystemButtons } from './SystemButtons';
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
  mobileDockOpen,
  onMobileDockOpenChange,
  dockCollapsed,
  onDockCollapsedChange,
  isDesktop,
  visible,
  hudRef,
  onPointerOver,
  onPointerOut,
  topRef,
  dockRef,
  transportRef,
  peekRef,
  canFullscreen,
  isFullscreen,
  onToggleFullscreen,
}: StageHudProps) {
  const meta = entry.meta;
  const presets = entry.presets ?? [];
  const infoButtonRef = useRef<HTMLButtonElement>(null);
  const presetsButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <div
      ref={hudRef}
      data-hud-visible={visible}
      className={cn(
        'pointer-events-none absolute inset-0 z-10 transition-opacity duration-300',
        visible ? 'opacity-100' : 'hud-hidden opacity-0',
      )}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      <div
        ref={topRef}
        data-slot="hud-top"
        className="glass pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between gap-3 p-2 sm:inset-x-6 sm:top-6 sm:p-3"
      >
        <HudTitle category={meta.category} title={meta.title} />
        <div className="pointer-events-auto">
          <SystemButtons
            tier={tier}
            onOpenInfo={() => onInfoOpenChange(true)}
            canFullscreen={canFullscreen}
            fullscreen={isFullscreen}
            onToggleFullscreen={onToggleFullscreen}
            infoButtonRef={infoButtonRef}
          />
        </div>
      </div>

      {ready && isDesktop ? (
        <DesktopDock
          containerRef={dockRef}
          controls={entry.controls}
          values={params}
          onChange={onParamChange}
          collapsed={dockCollapsed}
          onCollapsedChange={onDockCollapsedChange}
        />
      ) : null}

      {ready ? (
        <>
          <div
            ref={transportRef}
            className={cn(
              'pointer-events-none absolute inset-x-0 flex justify-center',
              isDesktop ? 'bottom-4' : 'bottom-24',
            )}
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

          {isDesktop ? (
            <p
              data-slot="stage-hint"
              className="stage-hint pointer-events-none absolute bottom-[2.125rem] left-4 max-w-[calc(100%_-_7rem)] text-sm text-muted-foreground sm:left-6"
            >
              Drag to orbit. Click, then scroll to zoom.
            </p>
          ) : null}

          {!isDesktop ? (
            <div ref={peekRef} className="absolute inset-x-4 bottom-4">
              <MobileDock
                controls={entry.controls}
                values={params}
                onChange={onParamChange}
                tier={tier}
                open={mobileDockOpen}
                onOpenChange={onMobileDockOpenChange}
              />
            </div>
          ) : null}
        </>
      ) : null}

      <InfoPanel
        open={infoOpen}
        onOpenChange={onInfoOpenChange}
        meta={meta}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          infoButtonRef.current?.focus();
        }}
      />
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
    </div>
  );
}
