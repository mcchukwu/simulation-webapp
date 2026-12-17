import { useEffect, useRef } from 'react';
import type { ParamValue, Preset, SimUiProps } from '../../../engine/contract';
import { useSimulationReadout } from '../../../playground/useSimulationReadout';
import { useMediaQuery } from '../../../ui/useMediaQuery';
import { DesktopOrbit } from './DesktopOrbit';
import { MobileOrbit } from './MobileOrbit';
import { readOrbitSnapshot } from './readout';

export default function OrbitSandboxInterface({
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
  const { altitude, speed, period, status } = readOrbitSnapshot(() => snapshot);
  const missionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const chipRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (desktop) {
      const mission = missionRef.current;
      const rail = railRef.current;
      if (!mission || !rail) return;
      const measure = () => {
        reportInsets({
          left: Math.ceil(mission.getBoundingClientRect().width + 24),
          bottom: Math.ceil(rail.getBoundingClientRect().height + 28),
        });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(mission);
      observer.observe(rail);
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

  function handleLaunch() {
    action('launch');
  }

  function handleParam(id: string, value: ParamValue) {
    setParam(id, value);
  }

  if (!desktop) {
    return (
      <MobileOrbit
        title={meta.title}
        controls={controls}
        presets={presets}
        params={params}
        altitude={altitude}
        speed={speed}
        status={status}
        playing={playing}
        tier={tier}
        chipRef={chipRef}
        stripRef={stripRef}
        onTogglePlay={togglePlay}
        onReset={handleReset}
        onLaunch={handleLaunch}
        onParam={handleParam}
        onPreset={applyExperience}
      />
    );
  }

  return (
    <DesktopOrbit
      controls={controls}
      presets={presets}
      params={params}
      altitude={altitude}
      speed={speed}
      period={period}
      status={status}
      playing={playing}
      missionRef={missionRef}
      railRef={railRef}
      onTogglePlay={togglePlay}
      onReset={handleReset}
      onLaunch={handleLaunch}
      onParam={handleParam}
      onPreset={applyExperience}
    />
  );
}
