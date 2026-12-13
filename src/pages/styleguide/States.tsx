import { Button } from '@/components/ui/button';
import { StatusCard } from '@/components/ui/status-card';
import { TextLink } from '@/components/ui/nav';
import { Section } from './Section';

export function StatesSection() {
  return (
    <Section
      id="sg-states"
      title="States"
      description="Loading, failure and empty states share one card. The simulation page uses loading and failure; listing pages will use the empty state when a filter matches nothing."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <StatusCard title="Loading" description="Setting up the simulation." />
        <StatusCard
          title="Could not start"
          description="WebGL is unavailable in this browser."
          action={
            <Button variant="secondary" size="sm">
              Reload
            </Button>
          }
        />
        <StatusCard
          title="Nothing here yet"
          description="No simulations match this filter."
          action={<TextLink to="/explore">Browse every simulation</TextLink>}
        />
      </div>
    </Section>
  );
}
