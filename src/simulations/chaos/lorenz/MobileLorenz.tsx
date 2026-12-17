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
import { ActionRow, PresetList, SliderList } from './LorenzFields';
import type { LorenzRegime } from './model';

const REGIME_LABEL: Record<LorenzRegime, string> = {
  origin: 'Origin',
  settling: 'Settling',
  chaos: 'Chaos',
};

interface MobileLorenzProps {
  title: string;
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  spread: number;
  regime: LorenzRegime;
  playing: boolean;
  tier: QualityTier;
  chipRef: RefObject<HTMLDivElement | null>;
  trayRef: RefObject<HTMLDivElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onReseed(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function MobileLorenz({
  title,
  controls,
  presets,
  params,
  spread,
  regime,
  playing,
  tier,
  chipRef,
  trayRef,
  onTogglePlay,
  onReset,
  onReseed,
  onParam,
  onPreset,
}: MobileLorenzProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <div
        ref={chipRef}
        data-slot="lorenz-readout"
        className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_0.75rem)] left-1/2 flex h-11 -translate-x-1/2 items-center gap-2.5 rounded-full border border-border/70 bg-background/85 px-3.5 whitespace-nowrap shadow-sm backdrop-blur-md"
      >
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        <span className="font-display text-base leading-none tabular-nums">
          {spread.toFixed(1)}
          <span className="ml-1 text-[0.6875rem] font-normal text-muted-foreground">u</span>
        </span>
        <span className="h-4 w-px bg-border" aria-hidden="true" />
        <span className="text-[0.6875rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
          {REGIME_LABEL[regime]}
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
          <ActionRow
            playing={playing}
            compact
            onTogglePlay={onTogglePlay}
            onReset={onReset}
            onReseed={onReseed}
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
                <SheetTitle>Lorenz controls</SheetTitle>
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
