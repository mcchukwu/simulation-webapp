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
  const telemetryRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const transportRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (desktop) {
      const telemetry = telemetryRef.current;
      const panel = panelRef.current;
      const transport = transportRef.current;
      if (!telemetry || !panel || !transport) return;
      const measure = () => {
        reportInsets({
          left: Math.ceil(telemetry.getBoundingClientRect().width + 24),
          right: Math.ceil(panel.getBoundingClientRect().width + 24),
          bottom: Math.ceil(transport.getBoundingClientRect().height + 28),
        });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(telemetry);
      observer.observe(panel);
      observer.observe(transport);
      return () => observer.disconnect();
    }
    const chip = chipRef.current;
    const tray = trayRef.current;
    if (!chip || !tray) return;
    const measure = () => {
      const chipHeight = chip.getBoundingClientRect().height;
      const trayHeight = tray.getBoundingClientRect().height;
      reportInsets({
        top: Math.max(0, Math.ceil(chipHeight + 12 + 8 - 28)),
        bottom: Math.ceil(trayHeight + 32),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(chip);
    observer.observe(tray);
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
        regime={regime}
        playing={playing}
        tier={tier}
        chipRef={chipRef}
        trayRef={trayRef}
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
      telemetryRef={telemetryRef}
      panelRef={panelRef}
      transportRef={transportRef}
      onTogglePlay={togglePlay}
      onReset={handleReset}
      onReseed={handleReseed}
      onParam={handleParam}
      onPreset={applyExperience}
    />
  );
}
