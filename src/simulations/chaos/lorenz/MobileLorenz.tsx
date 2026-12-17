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
  flow: number;
  regime: LorenzRegime;
  playing: boolean;
  tier: QualityTier;
  stripRef: RefObject<HTMLElement | null>;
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
  flow,
  regime,
  playing,
  tier,
  stripRef,
  onTogglePlay,
  onReset,
  onReseed,
  onParam,
  onPreset,
}: MobileLorenzProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <section
      ref={stripRef}
      className="pointer-events-none absolute inset-x-4 bottom-3 sm:inset-x-6 sm:flex sm:justify-center"
    >
      <div
        data-slot="mobile-controls"
        className="glass pointer-events-auto flex w-full max-w-md flex-col gap-2 p-2 sm:w-auto sm:min-w-[320px]"
      >
        <div
          data-slot="lorenz-readout"
          role="group"
          aria-label="Live flow"
          className="flex items-center gap-2.5 px-1 whitespace-nowrap"
        >
          <span className="relative flex size-2 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex size-2 rounded-full bg-accent" />
          </span>
          <span className="font-display text-xl leading-none tabular-nums">
            {spread.toFixed(1)}
            <span className="ml-0.5 text-[0.6875rem] font-normal text-muted-foreground">u</span>
          </span>
          <span className="h-4 w-px bg-border" aria-hidden="true" />
          <span className="text-[0.6875rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            {REGIME_LABEL[regime]}
          </span>
          <span className="ml-auto text-xs text-muted-foreground tabular-nums">
            {Math.round(flow)} u/s
          </span>
        </div>

        <div className="flex items-center gap-1">
          <ActionRow
            playing={playing}
            compact
            onTogglePlay={onTogglePlay}
            onReset={onReset}
            onReseed={onReseed}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Controls"
            onClick={() => setSheetOpen(true)}
          >
            <SlidersHorizontal />
          </Button>
          <SoundControl className="ml-auto sm:hidden" />
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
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
    </section>
  );
}
