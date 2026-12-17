import { useEffect, useRef } from 'react';
import type { ParamValue, Preset, SimUiProps } from '../../../engine/contract';
import { useSimulationReadout } from '../../../playground/useSimulationReadout';
import { useMediaQuery } from '../../../ui/useMediaQuery';
import { DesktopTank } from './DesktopTank';
import { MobileTank } from './MobileTank';
import { readTankSnapshot } from './readout';

export default function RippleTankInterface({
  meta,
  controls,
  presets,
  params,
  setParam,
  applyPreset,
  playing,
  togglePlay,
  reset,
  action,
  read,
  reportInsets,
  tier,
}: SimUiProps) {
  const desktop = useMediaQuery('(min-width: 1100px)');
  const snapshot = useSimulationReadout(read, { hz: 8 });
  const { frequency, energy, drops } = readTankSnapshot(() => snapshot);
  const benchRef = useRef<HTMLElement>(null);
  const gaugeRef = useRef<HTMLElement>(null);
  const mobileGaugeRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (desktop) {
      const bench = benchRef.current;
      const gauge = gaugeRef.current;
      if (!bench || !gauge) return;
      const measure = () => {
        reportInsets({
          right: Math.ceil(gauge.getBoundingClientRect().width + 24),
          bottom: Math.ceil(bench.getBoundingClientRect().height + 28),
        });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(bench);
      observer.observe(gauge);
      return () => observer.disconnect();
    }
    const gauge = mobileGaugeRef.current;
    const strip = stripRef.current;
    if (!gauge || !strip) return;
    const measure = () => {
      reportInsets({
        right: Math.ceil(gauge.getBoundingClientRect().width + 24),
        bottom: Math.ceil(strip.getBoundingClientRect().height + 32),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(gauge);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [desktop, reportInsets]);

  function applyExperience(preset: Preset) {
    applyPreset(preset);
    reset();
  }

  function handleReset() {
    reset();
  }

  function handleParam(id: string, value: ParamValue) {
    setParam(id, value);
  }

  if (!desktop) {
    return (
      <MobileTank
        title={meta.title}
        controls={controls}
        presets={presets}
        params={params}
        frequency={frequency}
        energy={energy}
        playing={playing}
        tier={tier}
        gaugeRef={mobileGaugeRef}
        stripRef={stripRef}
        onTogglePlay={togglePlay}
        onReset={handleReset}
        onDrop={() => action('drop')}
        onParam={handleParam}
        onPreset={applyExperience}
      />
    );
  }

  return (
    <DesktopTank
      controls={controls}
      presets={presets}
      params={params}
      frequency={frequency}
      energy={energy}
      drops={drops}
      playing={playing}
      benchRef={benchRef}
      gaugeRef={gaugeRef}
      onTogglePlay={togglePlay}
      onReset={handleReset}
      onDrop={() => action('drop')}
      onParam={handleParam}
      onPreset={applyExperience}
    />
  );
}
