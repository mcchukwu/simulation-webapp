import { Button } from '@/components/ui/button';
import { StatusCard } from '@/components/ui/status-card';

interface StageStatusOverlayProps {
  loading: boolean;
  failed: boolean;
  hostFailed: boolean;
}

export function StageStatusOverlay({ loading, failed, hostFailed }: StageStatusOverlayProps) {
  if (!loading && !failed) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center p-6">
      <StatusCard
        className="pointer-events-auto"
        title={failed ? 'Could not start' : 'Loading'}
        description={
          failed
            ? hostFailed
              ? 'This simulation could not start. WebGL may be unavailable in this browser.'
              : 'This simulation interface could not load.'
            : 'Loading the simulation...'
        }
        action={
          failed ? (
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Reload
            </Button>
          ) : null
        }
      />
    </div>
  );
}
