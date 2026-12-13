import { useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue, Preset, SimMeta } from '../../engine/contract';
import { QUALITY_TIERS } from '../../engine/quality';
import { HudTitle } from '../../playground/HudTitle';
import { InfoPanel } from '../../playground/InfoPanel';
import { ParameterDock } from '../../playground/ParameterDock';
import { PresetsDialog } from '../../playground/PresetsDialog';
import { SystemButtons } from '../../playground/SystemButtons';
import { TransportBar } from '../../playground/TransportBar';
import { initialParams, withPreset } from '../../playground/controls';

const SAMPLE_CONTROLS = [
  {
    kind: 'range',
    id: 'trail',
    label: 'Trail length',
    min: 200,
    max: 4000,
    step: 100,
    default: 1800,
  },
  {
    kind: 'choice',
    id: 'detail',
    label: 'Detail',
    options: [
      { value: 'high', label: 'High' },
      { value: 'medium', label: 'Medium' },
      { value: 'low', label: 'Low' },
    ],
    default: 'high',
  },
  { kind: 'toggle', id: 'rotate', label: 'Auto-rotate', default: true },
  { kind: 'range', id: 'speed', label: 'Speed', min: 0.2, max: 4, step: 0.1, default: 1 },
] satisfies ControlSpec[];

const SAMPLE_PRESETS = [
  { id: 'classic', label: 'Classic', params: { trail: 1800, speed: 1, rotate: true } },
  { id: 'still', label: 'Still frame', params: { trail: 800, speed: 0.3, rotate: false } },
] satisfies Preset[];

const SAMPLE_META: SimMeta = {
  slug: 'lorenz',
  title: 'Lorenz attractor',
  summary: 'Six paths that begin a thousandth apart, then split into two swirling wings.',
  category: 'chaos',
  difficulty: 'intermediate',
  about:
    'A sample of the written material that sits behind the info button and the reading column.',
  howToPlay: 'Drag to orbit, then scroll to zoom. The controls stay live while the scene runs.',
  assumptions: ['A sample assumption, shown in the info dialog.'],
};

export function HudSample() {
  const [params, setParams] = useState<Record<string, ParamValue>>(() =>
    initialParams(SAMPLE_CONTROLS),
  );
  const [playing, setPlaying] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const infoButtonRef = useRef<HTMLButtonElement>(null);
  const presetsButtonRef = useRef<HTMLButtonElement>(null);
  const tier = QUALITY_TIERS[0]!;

  function setParam(id: string, value: ParamValue) {
    setParams((current) => ({ ...current, [id]: value }));
  }

  function applyPreset(preset: Preset) {
    setParams((current) => withPreset(current, preset));
  }

  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-surface p-3 sm:p-6">
      <div className="relative grid gap-4">
        <div className="glass flex items-center justify-between gap-3 p-2 sm:p-3">
          <HudTitle category="Chaos" title="Lorenz attractor" heading="p" />
          <SystemButtons
            tier={tier}
            onOpenInfo={() => setInfoOpen(true)}
            infoButtonRef={infoButtonRef}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px] md:items-start">
          <div className="grid gap-4">
            <TransportBar
              playing={playing}
              onTogglePlay={() => setPlaying((current) => !current)}
              onReset={() => {
                setParams(initialParams(SAMPLE_CONTROLS));
                setPlaying(true);
              }}
              presetCount={SAMPLE_PRESETS.length}
              onOpenPresets={() => setPresetsOpen(true)}
              presetButtonRef={presetsButtonRef}
            />
            <p className="max-w-[46ch] text-sm text-muted-foreground">
              The transport, the system strip and the dock are the same components the simulation
              page mounts. The dock below is live: change a value, collapse it, or open the presets.
            </p>
          </div>

          <div className="glass flex min-h-[240px] flex-col p-4">
            {collapsed ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Show parameters"
                onClick={() => setCollapsed(false)}
              >
                <ChevronLeft />
              </Button>
            ) : (
              <ParameterDock
                controls={SAMPLE_CONTROLS}
                values={params}
                onChange={setParam}
                onCollapse={() => setCollapsed(true)}
              />
            )}
          </div>
        </div>
      </div>

      <PresetsDialog
        open={presetsOpen}
        onOpenChange={setPresetsOpen}
        presets={SAMPLE_PRESETS}
        onApply={applyPreset}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          presetsButtonRef.current?.focus();
        }}
      />
      <InfoPanel
        open={infoOpen}
        onOpenChange={setInfoOpen}
        meta={SAMPLE_META}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          infoButtonRef.current?.focus();
        }}
      />
    </div>
  );
}
