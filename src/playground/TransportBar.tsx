import type { Ref } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { TransportControls } from './TransportControls';

interface TransportBarProps {
  playing: boolean;
  onTogglePlay(): void;
  onReset(): void;
  presetCount?: number;
  onOpenPresets?(): void;
  presetButtonRef?: Ref<HTMLButtonElement>;
}

export function TransportBar({
  playing,
  onTogglePlay,
  onReset,
  presetCount = 0,
  onOpenPresets,
  presetButtonRef,
}: TransportBarProps) {
  return (
    <TooltipProvider>
      <div className="glass pointer-events-auto flex items-center gap-2 p-1.5">
        <TransportControls
          playing={playing}
          onTogglePlay={onTogglePlay}
          onReset={onReset}
          presetCount={presetCount}
          onOpenPresets={onOpenPresets}
          presetButtonRef={presetButtonRef}
        />
      </div>
    </TooltipProvider>
  );
}
