import { Expand, Info, Minimize, Volume2, VolumeX } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { QualityTier } from '../engine/quality';
import { HudTooltip } from './HudTooltip';

interface SystemButtonsProps {
  tier: QualityTier;
  onOpenInfo(): void;
  canFullscreen?: boolean;
  fullscreen?: boolean;
  onToggleFullscreen?(): void;
  soundReady?: boolean;
  muted?: boolean;
  onToggleMute?(): void;
  infoButtonRef?: Ref<HTMLButtonElement>;
}

export function SystemButtons({
  tier,
  onOpenInfo,
  canFullscreen = false,
  fullscreen = false,
  onToggleFullscreen,
  soundReady = false,
  muted = false,
  onToggleMute,
  infoButtonRef,
}: SystemButtonsProps) {
  return (
    <TooltipProvider>
      <div className="glass-overlay pointer-events-auto flex items-center gap-1 p-1">
        {soundReady && onToggleMute ? (
          <HudTooltip label={muted ? 'Unmute' : 'Mute'} shortcut="M">
            <Button
              variant="hud"
              size="icon"
              aria-label={muted ? 'Unmute' : 'Mute'}
              aria-pressed={muted}
              onClick={onToggleMute}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
          </HudTooltip>
        ) : (
          <Button
            variant="hud"
            size="icon"
            aria-label="Sound, coming soon"
            title="Sound is coming soon"
            disabled
          >
            <Volume2 />
          </Button>
        )}

        <span
          data-slot="quality"
          className="hidden h-11 items-center gap-2 rounded-lg border border-stage-border/70 px-3 font-mono text-xs text-stage-text-dim sm:flex"
          title={`Quality: ${tier.label}`}
        >
          <span className="size-1.5 rounded-full bg-stage-accent" aria-hidden="true" />
          {tier.shortLabel}
        </span>

        {canFullscreen && onToggleFullscreen ? (
          <HudTooltip label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
            <Button
              variant="hud"
              size="icon"
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              aria-pressed={fullscreen}
              onClick={onToggleFullscreen}
            >
              {fullscreen ? <Minimize /> : <Expand />}
            </Button>
          </HudTooltip>
        ) : null}

        <HudTooltip label="Info" shortcut="I">
          <Button
            ref={infoButtonRef}
            variant="hud"
            size="icon"
            aria-label="Info"
            onClick={onOpenInfo}
          >
            <Info />
          </Button>
        </HudTooltip>
      </div>
    </TooltipProvider>
  );
}
