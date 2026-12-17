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
import { ActionRow, ControlFields, PresetList } from './TankControls';
import { TankCompactGauge } from './TankReadout';

interface MobileTankProps {
  title: string;
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  frequency: number;
  energy: number;
  playing: boolean;
  tier: QualityTier;
  gaugeRef: RefObject<HTMLElement | null>;
  stripRef: RefObject<HTMLElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onDrop(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function MobileTank({
  title,
  controls,
  presets,
  params,
  frequency,
  energy,
  playing,
  tier,
  gaugeRef,
  stripRef,
  onTogglePlay,
  onReset,
  onDrop,
  onParam,
  onPreset,
}: MobileTankProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <section
        ref={gaugeRef}
        data-slot="tank-readout"
        className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4rem)] right-4 sm:right-6"
      >
        <TankCompactGauge energy={energy} frequency={frequency} />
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
            onDrop={onDrop}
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
            <SheetTitle>Tank controls</SheetTitle>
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
