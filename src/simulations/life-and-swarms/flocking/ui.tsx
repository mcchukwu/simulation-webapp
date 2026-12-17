import { useEffect, useRef } from 'react';
import type { ParamValue, Preset, SimUiProps } from '../../../engine/contract';
import { useSimulationReadout } from '../../../playground/useSimulationReadout';
import { useMediaQuery } from '../../../ui/useMediaQuery';
import { DesktopFlock } from './DesktopFlock';
import { MobileFlock } from './MobileFlock';
import { readFlockSnapshot } from './readout';

export default function FlockingInterface({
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
  const { order, spread, birds } = readFlockSnapshot(() => snapshot);
  const rulesRef = useRef<HTMLElement>(null);
  const compassRef = useRef<HTMLElement>(null);
  const chipRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (desktop) {
      const rules = rulesRef.current;
      const compass = compassRef.current;
      if (!rules || !compass) return;
      const measure = () => {
        reportInsets({
          left: Math.ceil(rules.getBoundingClientRect().width + 24),
          right: Math.ceil(compass.getBoundingClientRect().width + 24),
        });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(rules);
      observer.observe(compass);
      return () => observer.disconnect();
    }
    const chip = chipRef.current;
    const strip = stripRef.current;
    if (!chip || !strip) return;
    const measure = () => {
      const chipHeight = chip.getBoundingClientRect().height;
      const stripHeight = strip.getBoundingClientRect().height;
      reportInsets({
        top: Math.max(0, Math.ceil(chipHeight + 12 + 8 - 28)),
        bottom: Math.ceil(stripHeight + 32),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(chip);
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
      <MobileFlock
        title={meta.title}
        controls={controls}
        presets={presets}
        params={params}
        order={order}
        spread={spread}
        playing={playing}
        tier={tier}
        chipRef={chipRef}
        stripRef={stripRef}
        onTogglePlay={togglePlay}
        onReset={handleReset}
        onStartle={() => action('startle')}
        onParam={handleParam}
        onPreset={applyExperience}
      />
    );
  }

  return (
    <DesktopFlock
      controls={controls}
      presets={presets}
      params={params}
      order={order}
      spread={spread}
      birds={birds}
      playing={playing}
      rulesRef={rulesRef}
      compassRef={compassRef}
      onTogglePlay={togglePlay}
      onReset={handleReset}
      onStartle={() => action('startle')}
      onParam={handleParam}
      onPreset={applyExperience}
    />
  );
}
