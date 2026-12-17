import { useState, type RefObject } from 'react';
import { CircleStop, Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { SoundControl } from '../../../app/SoundControl';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import type { QualityTier } from '../../../engine/quality';
import { PresetList, SliderList } from './TrafficControls';

interface MobileTrafficProps {
  title: string;
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  speed: number;
  slow: number;
  playing: boolean;
  tier: QualityTier;
  chipRef: RefObject<HTMLDivElement | null>;
  trayRef: RefObject<HTMLDivElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onBrake(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function MobileTraffic({
  title,
  controls,
  presets,
  params,
  speed,
  slow,
  playing,
  tier,
  chipRef,
  trayRef,
  onTogglePlay,
  onReset,
  onBrake,
  onParam,
  onPreset,
}: MobileTrafficProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <div
        ref={chipRef}
        data-slot="traffic-readout"
        className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_0.75rem)] left-1/2 flex h-11 -translate-x-1/2 items-center gap-2.5 rounded-full border border-border/70 bg-background/85 px-3.5 whitespace-nowrap shadow-sm backdrop-blur-md"
      >
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        <span className="font-display text-base leading-none tabular-nums">
          {Math.round(speed)}
          <span className="ml-1 text-[0.6875rem] font-normal text-muted-foreground">km/h</span>
        </span>
        <span className="h-4 w-px bg-border" aria-hidden="true" />
        <span className="text-[0.6875rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
          Slow
        </span>
        <span
          className={
            slow > 0
              ? 'text-sm font-semibold text-warning tabular-nums'
              : 'text-sm font-semibold tabular-nums'
          }
        >
          {slow}
        </span>
      </div>

      <div
        ref={trayRef}
        className="pointer-events-none absolute inset-x-4 bottom-3 sm:inset-x-6 sm:flex sm:justify-center"
      >
        <div
          data-slot="mobile-controls"
          className="glass pointer-events-auto flex max-w-full items-center gap-1 p-1.5"
        >
          <Button
            type="button"
            variant="secondary"
            size="icon-lg"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={onTogglePlay}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-sfx="reset"
            aria-label="Reset"
            onClick={onReset}
          >
            <RotateCcw />
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            aria-label="Brake a car"
            className="px-2.5"
            onClick={onBrake}
          >
            <CircleStop />
            <span className="hidden min-[390px]:inline">Brake</span>
          </Button>
          <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                aria-label="Controls"
                className="min-w-11 px-2.5"
              >
                <SlidersHorizontal />
                <span className="hidden min-[390px]:inline">Controls</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[85dvh]">
              <SheetHeader className="pr-10">
                <Badge variant="neutral" className="w-fit">
                  Quality: {tier.shortLabel}
                </Badge>
                <SheetTitle>Traffic controls</SheetTitle>
                <SheetDescription>Tune {title}. Changes apply while it runs.</SheetDescription>
              </SheetHeader>
              <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto px-4 pb-4">
                <SliderList controls={controls} params={params} onParam={onParam} />
                <PresetList presets={presets} onPreset={onPreset} />
              </div>
              <SheetFooter className="pb-[calc(1rem_+_env(safe-area-inset-bottom,0px))]">
                <SheetClose asChild>
                  <Button variant="secondary">Done</Button>
                </SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
          <SoundControl className="ml-auto sm:hidden" />
        </div>
      </div>
    </>
  );
}
