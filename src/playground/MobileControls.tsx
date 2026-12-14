import { SlidersHorizontal } from 'lucide-react';
import type { Ref } from 'react';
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
import { TooltipProvider } from '@/components/ui/tooltip';
import { SoundControl } from '../app/SoundControl';
import type { ControlSpec, ParamValue } from '../engine/contract';
import type { QualityTier } from '../engine/quality';
import { ParameterDock } from './ParameterDock';
import { TransportControls } from './TransportControls';

interface MobileControlsProps {
  title: string;
  controls: ControlSpec[];
  values: Record<string, ParamValue>;
  onChange: (id: string, value: ParamValue) => void;
  tier: QualityTier;
  playing: boolean;
  onTogglePlay(): void;
  onReset(): void;
  presetCount: number;
  onOpenPresets(): void;
  presetButtonRef?: Ref<HTMLButtonElement>;
  open: boolean;
  onOpenChange(open: boolean): void;
}

/** One bottom tray on phones: transport plus the sheet that holds this simulation's controls. */
export function MobileControls({
  title,
  controls,
  values,
  onChange,
  tier,
  playing,
  onTogglePlay,
  onReset,
  presetCount,
  onOpenPresets,
  presetButtonRef,
  open,
  onOpenChange,
}: MobileControlsProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <TooltipProvider>
        <div
          data-slot="mobile-controls"
          className="glass pointer-events-auto flex max-w-full items-center gap-1 p-1.5"
        >
          <TransportControls
            compact
            playing={playing}
            onTogglePlay={onTogglePlay}
            onReset={onReset}
            presetCount={presetCount}
            onOpenPresets={onOpenPresets}
            presetButtonRef={presetButtonRef}
          />

          <span className="mx-1 h-6 w-px bg-border" aria-hidden="true" />

          <SheetTrigger asChild>
            <Button variant="ghost" aria-label="Parameters" className="min-w-11 px-2.5">
              <SlidersHorizontal />
              <span className="hidden min-[390px]:inline">Parameters</span>
            </Button>
          </SheetTrigger>

          <SoundControl className="ml-auto sm:hidden" />
        </div>
      </TooltipProvider>

      <SheetContent side="bottom" className="max-h-[85dvh]">
        <SheetHeader className="pr-10">
          <Badge variant="neutral" className="w-fit">
            Quality: {tier.shortLabel}
          </Badge>
          <SheetTitle>Parameters</SheetTitle>
          <SheetDescription>Tune {title}. Changes apply while it runs.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <ParameterDock
            controls={controls}
            values={values}
            onChange={onChange}
            showHeader={false}
          />
        </div>
        <SheetFooter className="pb-[calc(1rem_+_env(safe-area-inset-bottom,0px))]">
          <SheetClose asChild>
            <Button variant="secondary">Done</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
