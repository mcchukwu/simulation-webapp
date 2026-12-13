import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Preset } from '../engine/contract';
import { formatPresetParams } from './controls';

interface PresetsDialogProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  presets: Preset[];
  onApply(preset: Preset): void;
  onCloseAutoFocus?(event: Event): void;
}

export function PresetsDialog({
  open,
  onOpenChange,
  presets,
  onApply,
  onCloseAutoFocus,
}: PresetsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Presets</DialogTitle>
          <DialogDescription>
            Start from a known setting. The controls stay editable after you choose.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.id}
              variant="secondary"
              className="h-auto min-h-11 justify-between gap-3 py-2 text-left whitespace-normal"
              onClick={() => {
                onApply(preset);
                onOpenChange(false);
              }}
            >
              <span className="font-semibold">{preset.label}</span>
              <span className="font-mono text-xs font-normal text-muted-foreground">
                {formatPresetParams(preset.params)}
              </span>
            </Button>
          ))}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
