import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@/components/ui/button';
import { HudTooltip } from './HudTooltip';

interface TransportControlsProps {
  playing: boolean;
  onTogglePlay(): void;
  onReset(): void;
  presetCount?: number;
  onOpenPresets?(): void;
  presetButtonRef?: Ref<HTMLButtonElement>;
  compact?: boolean;
}

/** The transport keys without a container, so desktop and phone can share them. */
export function TransportControls({
  playing,
  onTogglePlay,
  onReset,
  presetCount = 0,
  onOpenPresets,
  presetButtonRef,
  compact = false,
}: TransportControlsProps) {
  return (
    <>
      <HudTooltip label={playing ? 'Pause' : 'Play'} shortcut="Space">
        <Button size="icon-lg" aria-label={playing ? 'Pause' : 'Play'} onClick={onTogglePlay}>
          {playing ? <Pause /> : <Play />}
        </Button>
      </HudTooltip>

      <HudTooltip label="Reset" shortcut="R">
        <Button variant="ghost" size="icon" data-sfx="reset" aria-label="Reset" onClick={onReset}>
          <RotateCcw />
        </Button>
      </HudTooltip>

      {onOpenPresets && presetCount > 0 ? (
        <HudTooltip label="Presets">
          <Button
            ref={presetButtonRef}
            variant="ghost"
            aria-label="Presets"
            onClick={onOpenPresets}
          >
            <Sparkles />
            {compact ? null : 'Presets'}
          </Button>
        </HudTooltip>
      ) : null}
    </>
  );
}
