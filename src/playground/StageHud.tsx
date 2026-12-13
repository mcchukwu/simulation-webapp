import { useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DesktopDock } from './DesktopDock';
import { HudTitle } from './HudTitle';
import { InfoSheet } from './InfoSheet';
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
        className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-6"
      >
        <HudTitle category={meta.category} title={meta.title} />
        <SystemButtons
          tier={tier}
          onOpenInfo={() => onInfoOpenChange(true)}
          canFullscreen={canFullscreen}
          fullscreen={isFullscreen}
          onToggleFullscreen={onToggleFullscreen}
          infoButtonRef={infoButtonRef}
        />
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

          <p
            data-slot="stage-hint"
            className={cn(
              'stage-hint pointer-events-none absolute left-4 max-w-[calc(100%_-_7rem)] text-sm text-stage-text-dim',
              isDesktop ? 'bottom-4' : 'bottom-[10.75rem]',
            )}
          >
            <span className="hidden lg:inline">Drag to orbit. Click, then scroll to zoom.</span>
            <span className="hidden md:inline lg:hidden">Drag to orbit.</span>
            <span className="md:hidden">Drag to orbit. Pinch to zoom.</span>
          </p>

          <div
            className={cn(
              'pointer-events-none absolute right-4',
              isDesktop ? 'bottom-4' : 'bottom-[10.75rem]',
            )}
          >
            <Button asChild variant="hud" className="pointer-events-auto no-underline">
              <a href="#about-simulation" aria-label="About this simulation">
                <ChevronDown className="size-4" />
                <span className="sm:hidden">About</span>
                <span className="hidden sm:inline">About this simulation</span>
              </a>
            </Button>
          </div>

          {!isDesktop ? (
            <div ref={peekRef} className="absolute inset-x-3 bottom-3">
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

      <InfoSheet
        open={infoOpen}
        onOpenChange={onInfoOpenChange}
        meta={meta}
        side={isDesktop ? 'left' : 'bottom'}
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
