import { useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue, Preset, SimMeta } from '../../engine/contract';
import { QUALITY_TIERS } from '../../engine/quality';
import { InfoPanel } from '../../playground/InfoPanel';
import { MobileControls } from '../../playground/MobileControls';
import { ParameterDock } from '../../playground/ParameterDock';
import { PresetsDialog } from '../../playground/PresetsDialog';
import { StageEdgeNav } from '../../playground/StageEdgeNav';
import { StageTopBar } from '../../playground/StageTopBar';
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
  about: 'A sample of the written material that sits behind the info button and the phone sheet.',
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
  const [mobileOpen, setMobileOpen] = useState(false);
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
    <div className="relative overflow-hidden rounded-lg border border-border bg-surface">
      <div className="relative">
        <StageTopBar
          category="chaos"
          title="Lorenz attractor"
          summary={SAMPLE_META.summary}
          heading="p"
          backTo="/category/chaos"
          tier={tier}
          canFullscreen={false}
          isFullscreen={false}
          onToggleFullscreen={() => {}}
          onOpenInfo={() => setInfoOpen(true)}
          infoButtonRef={infoButtonRef}
        />
        <StageEdgeNav
          previous={null}
          next={{ slug: 'wave-collapse', title: 'Wave Function Collapse' }}
          onNavigate={() => {}}
          className="absolute inset-x-0 top-full px-4 pt-3 sm:px-6"
        />
      </div>

      <div className="grid gap-4 px-4 pt-[5.5rem] pb-6 sm:px-6 md:grid-cols-[minmax(0,1fr)_320px] md:items-start">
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
            The stage bar, edge navigation, transport and dock are the same components the
            simulation page mounts. Hover or focus the next key to see its neighbour; the previous
            key stays disabled when there is none. The dock below is live: change a value, collapse
            it, or open the presets.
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

      <div className="grid gap-3 border-t border-border px-4 pt-5 pb-6 sm:px-6">
        <div className="grid gap-1">
          <p className="text-sm font-semibold">Phone tray</p>
          <p className="max-w-[52ch] text-sm text-muted-foreground">
            One card holds the transport and the Parameters button. The button opens the same
            controls in a rounded bottom sheet. It replaces the desktop dock below 1100 px.
          </p>
        </div>
        <div className="w-full max-w-[390px]">
          <MobileControls
            title={SAMPLE_META.title}
            controls={SAMPLE_CONTROLS}
            values={params}
            onChange={setParam}
            tier={tier}
            playing={playing}
            onTogglePlay={() => setPlaying((current) => !current)}
            onReset={() => {
              setParams(initialParams(SAMPLE_CONTROLS));
              setPlaying(true);
            }}
            presetCount={SAMPLE_PRESETS.length}
            onOpenPresets={() => setPresetsOpen(true)}
            open={mobileOpen}
            onOpenChange={setMobileOpen}
          />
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
