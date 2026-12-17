import { Expand, Info, Minimize } from 'lucide-react';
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
  infoButtonRef?: Ref<HTMLButtonElement>;
}

export function SystemButtons({
  tier,
  onOpenInfo,
  canFullscreen = false,
  fullscreen = false,
  onToggleFullscreen,
  infoButtonRef,
}: SystemButtonsProps) {
  return (
    <TooltipProvider>
      <div className="pointer-events-auto flex items-center gap-2">
        <span
          data-slot="quality"
          role="status"
          className="hidden h-7 min-w-[6.5rem] items-center justify-center gap-1.5 rounded-full border border-border bg-surface/60 px-2.5 font-mono text-[11px] text-muted-foreground sm:flex"
          aria-label={`Quality: ${tier.label}`}
        >
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          {tier.shortLabel}
        </span>

        {canFullscreen && onToggleFullscreen ? (
          <HudTooltip label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              aria-pressed={fullscreen}
              onClick={onToggleFullscreen}
              className="hidden sm:inline-flex"
            >
              {fullscreen ? <Minimize /> : <Expand />}
            </Button>
          </HudTooltip>
        ) : null}

        <HudTooltip label="Info" shortcut="I">
          <Button
            ref={infoButtonRef}
            variant="ghost"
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
