import { useEffect, useMemo, useState } from 'react';
import type { RefObject } from 'react';
import type { ViewInsets } from '../engine/viewInsets';

interface StageInsetsOptions {
  /** Measurements only make sense once the HUD controls have mounted. */
  active: boolean;
  desktop: boolean;
  topRef: RefObject<HTMLElement | null>;
  dockRef: RefObject<HTMLElement | null>;
  transportRef: RefObject<HTMLElement | null>;
  peekRef: RefObject<HTMLElement | null>;
}

interface Sizes {
  top: number;
  dock: number;
  transport: number;
  peek: number;
}

const EMPTY: Sizes = { top: 0, dock: 0, transport: 0, peek: 0 };

/**
 * Measures the overlays and turns them into the camera insets. The top row,
 * dock, transport and phone peek are measured instead of guessed, so a wrapped
 * title or a collapsed dock keeps the subject in the free area.
 */
export function useStageInsets({
  active,
  desktop,
  topRef,
  dockRef,
  transportRef,
  peekRef,
}: StageInsetsOptions): ViewInsets {
  const [sizes, setSizes] = useState<Sizes>(EMPTY);

  useEffect(() => {
    if (!active) {
      return;
    }
    const elements = [
      topRef.current,
      dockRef.current,
      transportRef.current,
      peekRef.current,
    ].filter((element): element is HTMLElement => element !== null);

    const measure = () => {
      setSizes({
        top: topRef.current?.getBoundingClientRect().height ?? 0,
        dock: dockRef.current?.getBoundingClientRect().width ?? 0,
        transport: transportRef.current?.getBoundingClientRect().height ?? 0,
        peek: peekRef.current?.getBoundingClientRect().height ?? 0,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    for (const element of elements) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, [active, desktop, dockRef, peekRef, topRef, transportRef]);

  return useMemo(() => {
    if (!active) {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
    if (desktop) {
      return {
        top: sizes.top + 36,
        right: sizes.dock > 0 ? sizes.dock + 24 : 0,
        bottom: sizes.transport > 0 ? sizes.transport + 24 : 0,
        left: 0,
      };
    }
    return {
      top: sizes.top + 28,
      right: 0,
      bottom: sizes.transport + sizes.peek + 36,
      left: 0,
    };
  }, [active, desktop, sizes]);
}
