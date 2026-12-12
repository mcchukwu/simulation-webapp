import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '../../theme/useTheme';
import { Page } from '../Page';
import { BadgesSection, ButtonsSection, ChipsSection, FocusSection } from './Controls';
import { ColourSection, TypeSection } from './Foundations';
import { SlidersSection } from './Sliders';
import { GlassSection, MotionSection } from './Surfaces';
import { useColourValues, usePrefersReducedMotion } from './hooks';

export function Styleguide() {
  const { theme, toggleTheme } = useTheme();
  const colours = useColourValues(theme);
  const reducedMotion = usePrefersReducedMotion();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <Page eyebrow="Reference" title="Style guide">
      <p className="max-w-[60ch] text-lg text-muted-foreground">
        Every colour, type size and control in the interface, drawn from the same tokens the app
        uses. Change the theme and the whole page follows.
      </p>

      <div className="glass flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="min-w-0 flex-1 basis-[260px]">
          <p className="font-display text-lg font-semibold">Viewing the {theme} theme</p>
          <p className="max-w-[56ch] text-sm text-muted-foreground">
            The main text pairs are checked at 4.5:1 in both themes. Switch here, or from the top
            bar, and the header stays in step.
          </p>
        </div>
        <Button variant="secondary" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          Switch to {nextTheme}
        </Button>
      </div>

      <ColourSection colours={colours} />
      <TypeSection />
      <ButtonsSection />
      <FocusSection />
      <ChipsSection />
      <BadgesSection />
      <GlassSection />
      <MotionSection reducedMotion={reducedMotion} />
      <SlidersSection />
    </Page>
  );
}
