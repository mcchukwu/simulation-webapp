import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { useMediaQuery } from '../ui/useMediaQuery';
import { AboutSimulation } from './AboutSimulation';
import { categoryLabel, sentenceCase } from './labels';

interface InfoPanelProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  meta: SimMeta;
  onCloseAutoFocus?(event: Event): void;
}

/** The written material in a scrollable dialog, or a rounded bottom sheet on small screens. */
export function InfoPanel({ open, onOpenChange, meta, onCloseAutoFocus }: InfoPanelProps) {
  const wide = useMediaQuery('(min-width: 768px)');
  const badges = (
    <div className="flex flex-wrap gap-2">
      <Badge variant="accent">{categoryLabel(meta.category)}</Badge>
      <Badge variant="neutral">{sentenceCase(meta.difficulty)}</Badge>
    </div>
  );

  if (wide) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl"
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <DialogHeader>
            {badges}
            <DialogTitle className="text-xl">About this simulation</DialogTitle>
            <DialogDescription>{meta.summary}</DialogDescription>
          </DialogHeader>
          <AboutSimulation meta={meta} />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] rounded-t-lg"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <SheetHeader className="pr-10">
          {badges}
          <SheetTitle className="text-xl">About this simulation</SheetTitle>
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
