import { useCallback, useEffect, useRef, useState } from 'react';
import type { ParamValue, Preset } from '../engine/contract';
import type { ColorScheme } from '../engine/contract';
import type { AudioIntensity, SimHostHandle } from '../engine/host';
import { QUALITY_TIERS, type QualityTier } from '../engine/quality';
import type { SimulationEntry } from '../content/types';
import { initialParams, withPreset } from './controls';

export type SimulationStatus = 'loading' | 'ready' | 'failed';

/** Mounts a simulation into its container and owns the values the HUD edits. */
export function useSimulationHost(
  entry: SimulationEntry,
  theme: ColorScheme,
  audio?: AudioIntensity,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  const audioRef = useRef(audio);
  const [status, setStatus] = useState<SimulationStatus>('loading');
  const [handle, setHandle] = useState<SimHostHandle | null>(null);
  const [playing, setPlaying] = useState(false);
  const [tier, setTier] = useState<QualityTier>(QUALITY_TIERS[0]!);
  const [params, setParams] = useState<Record<string, ParamValue>>(() =>
    initialParams(entry.controls),
  );

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    audioRef.current = audio;
  }, [audio]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let disposed = false;
    let mounted: SimHostHandle | null = null;
    const target = container;

    async function start() {
      try {
        const [host, definition] = await Promise.all([import('../engine/host'), entry.load()]);
        if (disposed) {
          return;
        }
        const next = await host.mount(target, definition, {
          canvasLabel: entry.meta.title,
          theme: themeRef.current,
          audio: audioRef.current,
          onTierChange: (value) => {
            if (!disposed) setTier(value);
          },
          onPlaybackChange: (value) => {
            if (!disposed) setPlaying(value);
          },
          onContextLost: () => {
            if (!disposed) setStatus('failed');
          },
        });
        if (disposed) {
          next.dispose();
          return;
        }
        mounted = next;
        setHandle(next);
        setStatus('ready');
      } catch (error) {
        console.error('Simulation failed to start', error);
        if (!disposed) {
          setStatus('failed');
        }
      }
    }

    void start();

    return () => {
      disposed = true;
      mounted?.dispose();
    };
  }, [entry]);

  useEffect(() => {
    handle?.setTheme(theme);
  }, [handle, theme]);

  const setParam = useCallback(
    (id: string, value: ParamValue) => {
      setParams((current) => ({ ...current, [id]: value }));
      handle?.setParam(id, value);
    },
    [handle],
  );

  const applyPreset = useCallback(
    (preset: Preset) => {
      setParams((current) => withPreset(current, preset));
      for (const [id, value] of Object.entries(preset.params)) {
        handle?.setParam(id, value);
      }
    },
    [handle],
  );

  const play = useCallback(() => {
    handle?.start();
  }, [handle]);

  const pause = useCallback(() => {
    handle?.pause();
  }, [handle]);

  const togglePlay = useCallback(() => {
    if (!handle) {
      return;
    }
    if (playing) {
      handle.pause();
    } else {
      handle.start();
    }
  }, [handle, playing]);

  const reset = useCallback(() => {
    handle?.reset();
  }, [handle]);

  return {
    containerRef,
    status,
    handle,
    playing,
    tier,
    params,
    setParam,
    applyPreset,
    play,
    pause,
    togglePlay,
    reset,
  };
}
