import { ArrowUpRight, Play, RotateCcw, Volume2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Section } from './Section';

export function CardSection() {
  return (
    <Section
      id="sg-cards"
      title="Cards"
      description="A content card for the catalogue. It is a real link target, keeps the text in charge and uses one accent line rather than a wash of colour."
    >
      <div className="max-w-[440px]">
        <Card className="group relative overflow-hidden border border-border/55 bg-surface/80 transition-transform duration-200 hover:-translate-y-0.5">
          <span
            className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--accent),transparent)]"
            aria-hidden="true"
          />
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">Chaos</Badge>
              <Badge variant="neutral">Intermediate</Badge>
            </div>
            <CardTitle className="text-xl">Lorenz attractor</CardTitle>
            <CardDescription>
              Six paths that begin a thousandth apart, then split into two swirling wings. Chaos you
              can watch.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-muted-foreground">6.05 kB lazy</span>
            <Button size="sm" variant="secondary">
              Open
              <ArrowUpRight />
            </Button>
          </CardContent>
        </Card>
      </div>
    </Section>
  );
}

export function GlassSection() {
  return (
    <Section
      id="sg-glass"
      title="Glass and HUD panels"
      description="The surface that floats over the scene: a translucent fill, a thin border, a top sheen and corner brackets. The stage stays dark in both themes, so these panels use the stage roles rather than the page text colours."
    >
      <div className="relative overflow-hidden rounded-xl bg-shadow p-4 sm:p-6">
        <div
          className="console-grid pointer-events-none absolute inset-0 opacity-60"
          aria-hidden="true"
        />
        <div className="relative grid gap-3">
          <div className="glass-overlay hud-frame flex flex-wrap items-center justify-between gap-3 p-4 pl-6">
            <div>
              <p className="font-display text-xs font-semibold tracking-[0.14em] text-stage-accent uppercase">
                Chaos
              </p>
              <p className="font-display text-xl text-stage-text">Lorenz attractor</p>
            </div>
            <div className="flex gap-2">
              <Button variant="hud" size="icon" aria-label="Pause">
                <Play />
              </Button>
              <Button variant="hud" size="icon" aria-label="Reset">
                <RotateCcw />
              </Button>
              <Button variant="hud" size="icon" aria-label="Sound">
                <Volume2 />
              </Button>
            </div>
          </div>

          <div className="glass-overlay flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="grid gap-1">
              <p className="text-sm text-stage-text">Every panel uses the same two roles.</p>
              <p className="font-mono text-xs text-stage-text-dim">
                --stage-glass / --stage-border / --stage-accent
              </p>
            </div>
            <Button variant="hud">Presets</Button>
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
