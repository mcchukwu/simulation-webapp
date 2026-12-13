import { Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { HudTooltip } from './HudTooltip';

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
      <div className="glass-overlay pointer-events-auto flex items-center gap-1 p-1">
        <HudTooltip label={playing ? 'Pause' : 'Play'} shortcut="Space">
          <Button
            size="icon-lg"
            className="rounded-full"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={onTogglePlay}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
        </HudTooltip>

        <HudTooltip label="Reset" shortcut="R">
          <Button variant="hud" size="icon" aria-label="Reset" onClick={onReset}>
            <RotateCcw />
          </Button>
        </HudTooltip>

        {onOpenPresets && presetCount > 0 ? (
          <Button ref={presetButtonRef} variant="hud" onClick={onOpenPresets}>
            <SlidersHorizontal /> Presets
          </Button>
        ) : null}
      </div>
    </TooltipProvider>
  );
}
