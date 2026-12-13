import { Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** The disabled mute key shown until the audio engine arrives. */
export function SoundKey({ className }: { className?: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Sound, coming soon"
      className={className}
      disabled
    >
      <Volume2 className="size-5" />
    </Button>
  );
}
