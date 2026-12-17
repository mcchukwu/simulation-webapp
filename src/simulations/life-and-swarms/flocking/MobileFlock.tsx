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
import { ActionRow, ControlFields, PresetList } from './FlockFields';
import { OrderDial } from './OrderDial';

interface MobileFlockProps {
  title: string;
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  order: number;
  spread: number;
  playing: boolean;
  tier: QualityTier;
  chipRef: RefObject<HTMLElement | null>;
  stripRef: RefObject<HTMLElement | null>;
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
  stripRef,
  onTogglePlay,
  onReset,
  onStartle,
  onParam,
  onPreset,
}: MobileFlockProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <section
        ref={chipRef}
        data-slot="flock-readout"
        role="group"
        aria-label="Live flock"
        className="glass pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_0.75rem)] left-[4.5rem] flex items-center gap-2 px-2 py-1.5 sm:left-[8rem]"
      >
        <OrderDial order={order} compact />
        <div className="grid gap-0.5 whitespace-nowrap">
          <p className="text-[0.625rem] leading-none font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Spread
          </p>
          <p className="font-display text-lg leading-none tabular-nums">
            {spread.toFixed(1)}
            <span className="ml-0.5 text-[0.6875rem] font-normal text-muted-foreground">u</span>
          </p>
        </div>
      </section>

      <section
        ref={stripRef}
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
      </section>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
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
    </>
  );
}
