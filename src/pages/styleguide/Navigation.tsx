import { navItemClass, textLinkClass } from '@/components/ui/nav';
import { BottomNav } from '../../app/BottomNav';
import { Section } from './Section';

export function NavigationSection() {
  return (
    <Section
      id="sg-navigation"
      title="Navigation"
      description="The header uses these items on wide screens; below 768 px the primary items move to one floating bar above the safe area. The current route gets a soft accent tint and a 12 px indicator, never an inset underline or a pill. The profile is a coming-soon placeholder until accounts exist."
    >
      <div className="grid gap-5">
        <div className="grid gap-2">
          <p className="text-sm font-semibold">Header item</p>
          <div className="flex flex-wrap items-center gap-2">
            <a className={navItemClass} href="#sg-navigation">
              Explore
            </a>
            <a className={navItemClass} href="#sg-navigation" aria-current="page">
              Current section
            </a>
          </div>
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-semibold">Text link</p>
          <p>
            <a className={textLinkClass} href="#sg-navigation">
              Browse every simulation
            </a>
          </p>
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-semibold">Floating bar (preview)</p>
          <div className="rounded-lg border border-border/40 bg-surface/40 p-4">
            <BottomNav preview previewSection="explore" label="Primary navigation preview" />
          </div>
        </div>
      </div>
    </Section>
  );
}
