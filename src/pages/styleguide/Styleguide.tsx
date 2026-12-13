import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { textLinkClass } from '@/components/ui/nav';
import { useTheme } from '../../theme/useTheme';
import { Page } from '../Page';
import { ButtonsSection, FocusSection } from './Buttons';
import { BadgesSection, ChipsSection, InputsSection } from './Controls';
import { ColourSection, TypeSection } from './Foundations';
import { IndexNav } from './IndexNav';
import { NavigationSection } from './Navigation';
import { DialogSection, SheetSection, TooltipsSection } from './Overlays';
import { SlidersSection } from './Sliders';
import { StatesSection } from './States';
import { CardSection, GlassSection, MotionSection } from './Surfaces';
import { useColourValues, usePrefersReducedMotion } from './hooks';

export function Styleguide() {
  const { theme, toggleTheme } = useTheme();
  const colours = useColourValues(theme);
  const reducedMotion = usePrefersReducedMotion();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <Page eyebrow="Reference" title="Style guide">
      <p className="max-w-[65ch] text-lg text-muted-foreground">
        The controls, surfaces and overlays the lab is built from. Every sample is live, and both
        themes are checked together.
      </p>

      <div className="glass relative overflow-hidden">
        <div
          className="console-grid pointer-events-none absolute inset-0 opacity-70"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-3 p-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold">Reference console</p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
              <span>
                theme <span className="text-foreground">{theme}</span>
              </span>
              <span>
                motion <span className="text-foreground">{reducedMotion ? 'still' : 'active'}</span>
              </span>
              <span>
                text contrast <span className="text-foreground">4.5:1+</span>
              </span>
              <span>
                controls <span className="text-foreground">44 px</span>
              </span>
            </div>
          </div>
          <Button variant="secondary" className="self-start sm:ml-auto" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            Switch to {nextTheme}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
        <IndexNav />

        <div className="grid min-w-0 gap-10">
          <ColourSection colours={colours} />
          <TypeSection />
          <ButtonsSection />
          <FocusSection />
          <NavigationSection />
          <InputsSection />
          <SlidersSection />
          <ChipsSection />
          <BadgesSection />
          <TooltipsSection />
          <StatesSection />
          <CardSection />
          <GlassSection />
          <DialogSection />
          <SheetSection />
          <MotionSection reducedMotion={reducedMotion} />

          <p className="border-t border-border/60 pt-6">
            <a className={textLinkClass} href="#main">
              Back to top
            </a>
          </p>
        </div>
      </div>
    </Page>
  );
}
