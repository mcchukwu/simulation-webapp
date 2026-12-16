import { useEffect, useRef } from 'react';
import type { ParamValue, Preset, SimUiProps } from '../../../engine/contract';
import { useMediaQuery } from '../../../ui/useMediaQuery';
import { DesktopTraffic } from './DesktopTraffic';
import { MobileTraffic } from './MobileTraffic';
import { useTrafficReadout } from './useTrafficReadout';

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
  const { speed, slow, history, clearHistory } = useTrafficReadout(read);
  const panelRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (desktop) {
      const node = panelRef.current;
      if (!node) return;
      const measure = () => {
        const rect = node.getBoundingClientRect();
        reportInsets({ right: Math.ceil(rect.width + 24) });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(node);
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
    if (preset.id === 'one-brake-tap') action('brake');
  }

  function handleReset() {
    clearHistory();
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
        history={history}
        playing={playing}
        tier={tier}
        chipRef={chipRef}
        trayRef={trayRef}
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
      history={history}
      playing={playing}
      panelRef={panelRef}
      onTogglePlay={togglePlay}
      onReset={handleReset}
      onBrake={() => action('brake')}
      onParam={handleParam}
      onPreset={applyExperience}
    />
  );
}
