import { ChevronUp, SlidersHorizontal } from 'lucide-react';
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
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue } from '../engine/contract';
import type { QualityTier } from '../engine/quality';
import { ParameterDock } from './ParameterDock';

interface MobileDockProps {
  controls: ControlSpec[];
  values: Record<string, ParamValue>;
  onChange: (id: string, value: ParamValue) => void;
  tier: QualityTier;
  open: boolean;
  onOpenChange(open: boolean): void;
}

export function MobileDock({
  controls,
  values,
  onChange,
  tier,
  open,
  onOpenChange,
}: MobileDockProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="glass pointer-events-auto flex min-h-[72px] w-full cursor-pointer items-center gap-3 px-4 text-left text-foreground"
        >
          <span className="grid size-10 place-items-center rounded-md border border-border bg-surface/60">
            <SlidersHorizontal className="size-5" />
          </span>
          <span className="grid min-w-0 flex-1">
            <span className="font-display text-sm font-semibold">Parameters</span>
            <span className="font-mono text-xs text-muted-foreground">{tier.shortLabel}</span>
          </span>
          <ChevronUp className="size-5 text-muted-foreground" />
        </button>
      </SheetTrigger>

      <SheetContent side="bottom" className="max-h-[85dvh]">
        <SheetHeader>
          <SheetTitle>Parameters</SheetTitle>
          <SheetDescription>
            The same controls as the desktop dock, built from this simulation's controls.
          </SheetDescription>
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
