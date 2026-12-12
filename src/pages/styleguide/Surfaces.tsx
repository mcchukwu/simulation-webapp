import { Button } from '@/components/ui/button';
import { Section } from './Section';

export function GlassSection() {
  return (
    <Section
      id="sg-glass"
      title="Glass panel"
      description="The surface behind HUD docks and drawers: a translucent fill, a thin border and a backdrop blur. It must stay readable over the busiest scene."
    >
      <div className="glass-stage grid min-h-[260px] place-items-center overflow-hidden rounded-xl p-6">
        <div className="glass grid w-full max-w-[420px] gap-3 p-6">
          <p className="text-xs font-semibold text-primary">HUD panel</p>
          <h3 className="text-xl">Trail length</h3>
          <p className="text-sm text-muted-foreground">
            A panel floats over the scene without hiding it. Text and controls keep their contrast
            against whatever is behind.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button>Play</Button>
            <Button variant="secondary">Reset</Button>
          </div>
        </div>
      </div>
    </Section>
  );
}

export function MotionSection({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <Section
      id="sg-motion"
      title="Motion"
      description="Motion uses the duration and easing tokens and animates transform and opacity only. The demo loops; with reduced motion on, it stays still."
    >
      <div
        className="@container relative h-16 overflow-hidden rounded-lg border border-border/60 bg-surface/65"
        aria-hidden="true"
      >
        <span className="absolute top-1/2 left-0 -mt-3 size-6 animate-[sg-slide_2.8s_var(--ease-in-out)_infinite_alternate] rounded-full bg-primary shadow-[0_0_28px_var(--accent)] motion-reduce:animate-none" />
      </div>
      <p className="max-w-[70ch] text-sm text-muted-foreground">
        Reduced motion is {reducedMotion ? 'on' : 'off'}. Fast: 140 ms, base: 240 ms, slow: 420 ms.
      </p>
    </Section>
  );
}
