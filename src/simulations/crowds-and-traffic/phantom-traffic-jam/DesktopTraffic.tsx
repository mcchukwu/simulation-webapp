import type { RefObject } from 'react';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import { ActionRow, PresetList, SliderList } from './TrafficControls';
import { TrafficReadout } from './TrafficReadout';

interface DesktopTrafficProps {
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  speed: number;
  slow: number;
  history: readonly number[];
  playing: boolean;
  panelRef: RefObject<HTMLDivElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onBrake(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function DesktopTraffic({
  controls,
  presets,
  params,
  speed,
  slow,
  history,
  playing,
  panelRef,
  onTogglePlay,
  onReset,
  onBrake,
  onParam,
  onPreset,
}: DesktopTrafficProps) {
  return (
    <div className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] right-6 bottom-[5.5rem]">
      <div
        ref={panelRef}
        data-slot="parameter-dock"
        className="glass pointer-events-auto flex h-fit max-h-full w-[320px] flex-col gap-2 overflow-y-auto p-2.5"
      >
        <TrafficReadout speed={speed} slow={slow} history={history} />
        <p className="text-xs leading-snug text-muted-foreground">
          Click a car to tap its brakes. Watch the slow cluster drift backwards.
        </p>
        <SliderList controls={controls} params={params} onParam={onParam} />
        <PresetList presets={presets} onPreset={onPreset} />
        <ActionRow
          playing={playing}
          onTogglePlay={onTogglePlay}
          onReset={onReset}
          onBrake={onBrake}
        />
      </div>
    </div>
  );
}
