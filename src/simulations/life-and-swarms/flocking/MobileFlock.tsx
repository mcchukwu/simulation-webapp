import { useState, type RefObject } from 'react';
import { SlidersHorizontal } from 'lucide-react';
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
import { ActionRow, ControlFields, PresetList } from './FlockFields';

interface MobileFlockProps {
  title: string;
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  order: number;
  spread: number;
  playing: boolean;
  tier: QualityTier;
  chipRef: RefObject<HTMLDivElement | null>;
  trayRef: RefObject<HTMLDivElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onStartle(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function MobileFlock({
  title,
  controls,
  presets,
  params,
  order,
  spread,
  playing,
  tier,
  chipRef,
  trayRef,
  onTogglePlay,
  onReset,
  onStartle,
  onParam,
  onPreset,
}: MobileFlockProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const percent = Math.round(order * 100);

  return (
    <>
      <div
        ref={chipRef}
        data-slot="flock-readout"
        className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_0.75rem)] left-1/2 flex h-11 -translate-x-1/2 items-center gap-2.5 rounded-full border border-border/70 bg-background/85 px-3.5 whitespace-nowrap shadow-sm backdrop-blur-md"
      >
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        <span className="font-display text-base leading-none tabular-nums">
          {percent}
          <span className="ml-0.5 text-[0.6875rem] font-normal text-muted-foreground">%</span>
        </span>
        <span className="h-4 w-px bg-border" aria-hidden="true" />
        <span className="text-[0.6875rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
          Spread
        </span>
        <span className="text-sm font-semibold tabular-nums">{spread.toFixed(1)}</span>
      </div>

      <div
        ref={trayRef}
        className="pointer-events-none absolute inset-x-4 bottom-3 sm:inset-x-6 sm:flex sm:justify-center"
      >
        <div
          data-slot="mobile-controls"
          className="glass pointer-events-auto flex max-w-full items-center gap-1 p-1.5"
        >
          <ActionRow
            playing={playing}
            compact
            onTogglePlay={onTogglePlay}
            onReset={onReset}
            onStartle={onStartle}
          />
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
                <SheetTitle>Flock controls</SheetTitle>
                <SheetDescription>Tune {title}. Changes apply while it runs.</SheetDescription>
              </SheetHeader>
              <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto px-4 pb-4">
                <ControlFields controls={controls} params={params} onParam={onParam} />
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
