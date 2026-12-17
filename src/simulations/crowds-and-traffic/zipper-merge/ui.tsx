import { useEffect, useRef, useState } from 'react';
import type { ParamValue, Preset, SimUiProps } from '../../../engine/contract';
import { useMediaQuery } from '../../../ui/useMediaQuery';
import { DesktopMerge } from './DesktopMerge';
import { MobileMerge } from './MobileMerge';
import { useMergeReadout } from './useMergeReadout';

function numberParam(params: Readonly<Record<string, ParamValue>>, id: string, fallback: number) {
  const value = params[id];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function booleanParam(params: Readonly<Record<string, ParamValue>>, id: string, fallback: boolean) {
  const value = params[id];
  return typeof value === 'boolean' ? value : fallback;
}

export default function ZipperMergeInterface({
  meta,
  tier,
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
}: SimUiProps) {
  const desktop = useMediaQuery('(min-width: 1100px)');
  const reading = useMergeReadout(read);
  const flow = numberParam(params, 'flow', 48);
  const takeTurns = booleanParam(params, 'takeTurns', true);
  const [mergeAt, setMergeAt] = useState(() => numberParam(params, 'mergeAt', 100));
  const signRef = useRef<HTMLElement>(null);
  const consoleRef = useRef<HTMLElement>(null);
  const controlsRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reading.live) setMergeAt(reading.mergeAt);
  }, [reading.live, reading.mergeAt]);

  useEffect(() => {
    if (desktop) {
      const sign = signRef.current;
      const consoleElement = consoleRef.current;
      const controls = controlsRef.current;
      if (!sign || !consoleElement || !controls) return;
      const measure = () => {
        const signHeight = sign.getBoundingClientRect().height;
        const consoleHeight = consoleElement.getBoundingClientRect().height;
        const controlsOpen = controls.dataset.open === 'true';
        reportInsets({
          top: Math.max(0, Math.ceil(signHeight - 12)),
          right: controlsOpen ? Math.ceil(controls.getBoundingClientRect().width + 24) : 0,
          bottom: Math.ceil(consoleHeight + 32),
          left: 0,
        });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(sign);
      observer.observe(consoleElement);
      observer.observe(controls);
      return () => observer.disconnect();
    }
    const strip = stripRef.current;
    if (!strip) return;
    const measure = () => {
      reportInsets({
        top: 0,
        right: 0,
        bottom: Math.ceil(strip.getBoundingClientRect().height + 32),
        left: 0,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [desktop, reportInsets]);

  const activePreset =
    presets.find((preset) =>
      Object.entries(preset.params).every(([id, value]) => {
        if (id === 'mergeAt') return value === mergeAt;
        return params[id] === value;
      }),
    )?.id ?? null;

  function handleFlow(value: number) {
    setParam('flow', value);
  }

  function handleMergeAt(value: number) {
    setMergeAt(value);
    setParam('mergeAt', value);
  }

  function handleTakeTurns(value: boolean) {
    setParam('takeTurns', value);
  }

  function applyExperience(preset: Preset) {
    applyPreset(preset);
    reset();
    const nextMerge = preset.params.mergeAt;
    if (typeof nextMerge === 'number') setMergeAt(nextMerge);
  }

  const shared = {
    controls,
    presets,
    activePreset,
    flow,
    delay: reading.delay,
    conflicts: reading.conflicts,
    mergeAt,
    takeTurns,
    playing,
    onTogglePlay: togglePlay,
    onReset: reset,
    onWave: () => action('wave'),
    onFlow: handleFlow,
    onMergeAt: handleMergeAt,
    onTakeTurns: handleTakeTurns,
    onPreset: applyExperience,
  };

  if (!desktop) {
    return <MobileMerge {...shared} title={meta.title} tier={tier} stripRef={stripRef} />;
  }

  return (
    <DesktopMerge {...shared} signRef={signRef} consoleRef={consoleRef} controlsRef={controlsRef} />
  );
}
