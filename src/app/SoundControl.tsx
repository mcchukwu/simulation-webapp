import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toggleSound } from '../engine/audio/context';
import { useMuted } from './useMuted';

/** The one mute toggle, shown by the site header or the stage bar, never both. */
export function SoundControl({ className }: { className?: string }) {
  const muted = useMuted();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={muted ? 'Unmute sound' : 'Mute sound'}
      aria-pressed={muted}
      data-sfx="none"
      onClick={toggleSound}
      className={className}
    >
      {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
    </Button>
  );
}
