import { useCallback, useState } from 'react';
import type { SimulationEntry } from '../content/types';
import type {
  ColorScheme,
  ParamValue,
  Preset,
  SimUiComponent,
  SimUiProps,
} from '../engine/contract';
import type { SimHostHandle } from '../engine/host';
import type { QualityTier } from '../engine/quality';
import type { ViewInsets } from '../engine/viewInsets';
import { EMPTY_INSETS, normalizeInsets, sameInsets } from './stageInsets';
import { useSimulationUi, type SimulationUiStatus } from './useSimulationUi';

export interface StageUiOptions {
  entry: SimulationEntry;
  hostReady: boolean;
  handle: SimHostHandle | null;
  playing: boolean;
  tier: QualityTier;
  theme: ColorScheme;
  params: Record<string, ParamValue>;
  setParam(id: string, value: ParamValue): void;
  applyPreset(preset: Preset): void;
  play(): void;
  pause(): void;
  togglePlay(): void;
  reset(): void;
}

export interface StageUi {
  status: SimulationUiStatus;
  extraInsets: ViewInsets;
  customUi: { Component: SimUiComponent; props: SimUiProps } | null;
  hideDefaultControls: boolean;
}

/** Loads an optional ui.tsx and builds the props bridge for it. */
export function useStageUi({
  entry,
  hostReady,
  handle,
  playing,
  tier,
  theme,
  params,
  setParam,
  applyPreset,
  play,
  pause,
  togglePlay,
  reset,
}: StageUiOptions): StageUi {
  const ui = useSimulationUi(entry);
  const [extraInsets, setExtraInsets] = useState<ViewInsets>(() => ({ ...EMPTY_INSETS }));

  const reportInsets = useCallback((next: Partial<ViewInsets>) => {
    const normalized = normalizeInsets(next);
    setExtraInsets((current) => (sameInsets(current, normalized) ? current : normalized));
  }, []);
  const action = useCallback(
    (id: string, payload?: unknown) => handle?.action(id, payload),
    [handle],
  );
  const read = useCallback(() => handle?.read() ?? {}, [handle]);

  const props: SimUiProps = {
    meta: entry.meta,
    controls: entry.controls,
    presets: entry.presets ?? [],
    params,
    setParam,
    applyPreset,
    playing,
    play,
    pause,
    togglePlay,
    reset,
    action,
    read,
    theme,
    tier,
    reportInsets,
  };
  const customUi =
    hostReady && ui.status === 'ready' && ui.Component ? { Component: ui.Component, props } : null;

  return {
    status: ui.status,
    extraInsets,
    customUi,
    hideDefaultControls: ui.status !== 'none',
  };
}
