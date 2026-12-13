import { navItemClass, textLinkClass } from '@/components/ui/nav';
import { Section } from './Section';

export function NavigationSection() {
  return (
    <Section
      id="sg-navigation"
      title="Navigation"
      description="The header and footer use these shared pieces. The current route gets a soft accent tint and a hairline accent border, never an inset underline. Text links share one class, so the footer and inline links stay in step."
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
      </div>
    </Section>
  );
}
