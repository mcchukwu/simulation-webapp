import { useEffect, useRef } from 'react';
import type { ParamValue, Preset, SimUiProps } from '../../../engine/contract';
import { useMediaQuery } from '../../../ui/useMediaQuery';
import { DesktopLorenz } from './DesktopLorenz';
import { MobileLorenz } from './MobileLorenz';
import { useLorenzReadout } from './useLorenzReadout';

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
  const { spread, flow, regime, history, clearHistory } = useLorenzReadout(read);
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
    clearHistory();
    applyPreset(preset);
    reset();
  }

  function handleReset() {
    clearHistory();
    reset();
  }

  function handleReseed() {
    clearHistory();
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
      history={history}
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
