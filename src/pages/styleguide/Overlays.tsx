import { useState } from 'react';
import { Info, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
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
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { NumberSlider } from '../../ui/NumberSlider';
import { Section } from './Section';

export function DialogSection() {
  const [speed, setSpeed] = useState(1);

  return (
    <Section
      id="sg-dialog"
      title="Dialog"
      description="A modal for decisions that need the visitor's full attention. Focus is trapped inside, Escape closes it and focus returns to the trigger. This one is live."
    >
      <div className="flex flex-wrap gap-3">
        <Dialog>
          <DialogTrigger asChild>
            <Button>Open dialog</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Simulation settings</DialogTitle>
              <DialogDescription>
                Change the pace without leaving the scene. The dialog keeps the same controls as the
                dock.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4">
              <NumberSlider
                label="Speed"
                value={speed}
                min={0.1}
                max={4}
                step={0.1}
                unit="×"
                onChange={setSpeed}
              />
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Auto-rotate</p>
                  <p className="text-xs text-muted-foreground">
                    The camera slowly circles the scene.
                  </p>
                </div>
                <Switch defaultChecked aria-label="Auto-rotate" />
              </div>
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary">Done</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Section>
  );
}

export function SheetSection() {
  return (
    <Section
      id="sg-sheet"
      title="Sheet"
      description="A drawer for text and controls that would crowd the stage. The info button uses a side sheet; the phone parameter dock uses the bottom sheet. Both are real dialogs, so focus and Escape behave."
    >
      <div className="flex flex-wrap gap-3">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="secondary">Open info drawer</Button>
          </SheetTrigger>
          <SheetContent side="left" className="sm:max-w-md">
            <SheetHeader>
              <SheetTitle>About this simulation</SheetTitle>
              <SheetDescription>
                The Lorenz system is three equations for a fluid warmed from below.
              </SheetDescription>
            </SheetHeader>
            <div className="grid gap-3 px-4 text-sm">
              <p>
                It has no randomness, yet it never repeats. Trajectories are drawn toward two
                points, then thrown to the other wing before they settle.
              </p>
              <div className="rounded-lg border border-border/60 bg-surface/60 p-3">
                <p className="font-display text-sm font-semibold">How to play</p>
                <p className="text-muted-foreground">
                  Drag to orbit, then scroll to zoom. Press Space to pause and R to reset.
                </p>
              </div>
            </div>
            <SheetFooter>
              <SheetClose asChild>
                <Button variant="secondary">Close</Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="secondary">Open bottom sheet</Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[70dvh]">
            <SheetHeader>
              <SheetTitle>Parameters</SheetTitle>
              <SheetDescription>
                The phone dock peeks 72 px and expands to this sheet on tap.
              </SheetDescription>
            </SheetHeader>
            <div className="grid gap-4 overflow-y-auto px-4 pb-4">
              <div className="flex gap-2">
                <Button>
                  <Play /> Play
                </Button>
                <Button variant="secondary">
                  <RotateCcw /> Reset
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                The same controls as the desktop dock are built from the simulation's control
                specification.
              </p>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </Section>
  );
}

export function TooltipsSection() {
  return (
    <Section
      id="sg-tooltips"
      title="Tooltips"
      description="Short labels for icon keys. Tooltips open on pointer hover and on keyboard focus, so a control without visible text still has a name."
    >
      <TooltipProvider>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 rounded-xl bg-shadow p-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="hud" size="icon" aria-label="Show info">
                  <Info />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Info <kbd data-slot="kbd">I</kbd>
              </TooltipContent>
            </Tooltip>
            <span className="font-mono text-xs text-stage-text-dim">Hover or focus the key</span>
          </div>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary">Reset the scene</Button>
            </TooltipTrigger>
            <TooltipContent>Restart from the same seed</TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    </Section>
  );
}
