import { useEffect, useRef } from 'react';
import type { ParamValue, Preset, SimUiProps } from '../../../engine/contract';
import { useSimulationReadout } from '../../../playground/useSimulationReadout';
import { useMediaQuery } from '../../../ui/useMediaQuery';
import { DesktopTraffic } from './DesktopTraffic';
import { MobileTraffic } from './MobileTraffic';
import { readTrafficSnapshot } from './readout';

export default function PhantomTrafficInterface({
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
  const { speed, slow, cars } = readTrafficSnapshot(() => snapshot);
  const dashRef = useRef<HTMLElement>(null);
  const rulesRef = useRef<HTMLElement>(null);
  const chipRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (desktop) {
      const dash = dashRef.current;
      const rules = rulesRef.current;
      if (!dash || !rules) return;
      const measure = () => {
        const open = rules.dataset.open === 'true';
        reportInsets({
          right: open ? Math.ceil(rules.getBoundingClientRect().width + 24) : 0,
          bottom: Math.ceil(dash.getBoundingClientRect().height + 28),
        });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(dash);
      observer.observe(rules);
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
    if (preset.id === 'one-brake-tap') action('brake');
  }

  function handleReset() {
    reset();
  }

  function handleParam(id: string, value: ParamValue) {
    setParam(id, value);
  }

  if (!desktop) {
    return (
      <MobileTraffic
        title={meta.title}
        controls={controls}
        presets={presets}
        params={params}
        speed={speed}
        slow={slow}
        playing={playing}
        tier={tier}
        chipRef={chipRef}
        stripRef={stripRef}
        onTogglePlay={togglePlay}
        onReset={handleReset}
        onBrake={() => action('brake')}
        onParam={handleParam}
        onPreset={applyExperience}
      />
    );
  }

  return (
    <DesktopTraffic
      controls={controls}
      presets={presets}
      params={params}
      speed={speed}
      slow={slow}
      cars={cars}
      playing={playing}
      dashRef={dashRef}
      rulesRef={rulesRef}
      onTogglePlay={togglePlay}
      onReset={handleReset}
      onBrake={() => action('brake')}
      onParam={handleParam}
      onPreset={applyExperience}
    />
  );
}
