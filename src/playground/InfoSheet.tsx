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
import type { SimMeta } from '../engine/contract';
import { AboutSimulation } from './AboutSimulation';
import { categoryLabel, sentenceCase } from './labels';

interface InfoSheetProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  meta: SimMeta;
  side: 'left' | 'bottom';
  onCloseAutoFocus?(event: Event): void;
}

export function InfoSheet({ open, onOpenChange, meta, side, onCloseAutoFocus }: InfoSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={side}
        onCloseAutoFocus={onCloseAutoFocus}
        className={
          side === 'bottom'
            ? 'max-h-[85dvh] bg-[color-mix(in_oklch,var(--surface)_94%,transparent)] backdrop-blur-xl'
            : 'bg-[color-mix(in_oklch,var(--surface)_94%,transparent)] backdrop-blur-xl sm:max-w-md'
        }
      >
        <SheetHeader className="pr-10">
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">{categoryLabel(meta.category)}</Badge>
            <Badge variant="neutral">{sentenceCase(meta.difficulty)}</Badge>
          </div>
          <SheetTitle>About this simulation</SheetTitle>
          <SheetDescription>{meta.summary}</SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <AboutSimulation meta={meta} />
        </div>

        <SheetFooter className="pb-[calc(1rem_+_env(safe-area-inset-bottom,0px))]">
          <SheetClose asChild>
            <Button variant="secondary">Close</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
