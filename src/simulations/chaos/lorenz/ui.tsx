import { useEffect, useRef } from 'react';
import type { ParamValue, Preset, SimUiProps } from '../../../engine/contract';
import { useSimulationReadout } from '../../../playground/useSimulationReadout';
import { useMediaQuery } from '../../../ui/useMediaQuery';
import { DesktopLorenz } from './DesktopLorenz';
import { MobileLorenz } from './MobileLorenz';
import { readLorenzSnapshot } from './readout';

export default function LorenzInterface({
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
  const { spread, flow, regime } = readLorenzSnapshot(() => snapshot);
  const stripRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const measure = () => {
      reportInsets({
        bottom: Math.ceil(strip.getBoundingClientRect().height + (desktop ? 28 : 32)),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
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

  function handleReseed() {
    action('reseed');
  }

  function handleParam(id: string, value: ParamValue) {
    setParam(id, value);
  }

  if (!desktop) {
    return (
      <MobileLorenz
        title={meta.title}
        controls={controls}
        presets={presets}
        params={params}
        spread={spread}
        flow={flow}
        regime={regime}
        playing={playing}
        tier={tier}
        stripRef={stripRef}
        onTogglePlay={togglePlay}
        onReset={handleReset}
        onReseed={handleReseed}
        onParam={handleParam}
        onPreset={applyExperience}
      />
    );
  }

  return (
    <DesktopLorenz
      controls={controls}
      presets={presets}
      params={params}
      spread={spread}
      flow={flow}
      regime={regime}
      playing={playing}
      stripRef={stripRef}
      onTogglePlay={togglePlay}
      onReset={handleReset}
      onReseed={handleReseed}
      onParam={handleParam}
      onPreset={applyExperience}
    />
  );
}
