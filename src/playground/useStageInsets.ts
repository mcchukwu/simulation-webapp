import { useEffect, useMemo, useState } from 'react';
import type { RefObject } from 'react';
import type { ViewInsets } from '../engine/viewInsets';
import { computeStageInsets, normalizeInsets } from './stageInsets';

interface StageInsetsOptions {
  /** Measurements only make sense once the HUD controls have mounted. */
  active: boolean;
  desktop: boolean;
  topRef: RefObject<HTMLElement | null>;
  dockRef: RefObject<HTMLElement | null>;
  bottomRef: RefObject<HTMLElement | null>;
  /** Extra space reserved by a bespoke simulation interface. */
  extra?: ViewInsets;
}

interface Sizes {
  top: number;
  dock: number;
  bottom: number;
}

const EMPTY: Sizes = { top: 0, dock: 0, bottom: 0 };

/**
 * Measures the stage chrome and the bottom controls, then turns them into
 * camera insets. The bar, dock and bottom tray are measured instead of guessed,
 * so a wrapped title or a collapsed dock keeps the subject in the free area.
 */
export function useStageInsets({
  active,
  desktop,
  topRef,
  dockRef,
  bottomRef,
  extra,
}: StageInsetsOptions): ViewInsets {
  const [sizes, setSizes] = useState<Sizes>(EMPTY);

  useEffect(() => {
    if (!active) {
      return;
    }
    const elements = [topRef.current, dockRef.current, bottomRef.current].filter(
      (element): element is HTMLElement => element !== null,
    );

    const measure = () => {
      setSizes({
        top: topRef.current?.getBoundingClientRect().height ?? 0,
        dock: dockRef.current?.getBoundingClientRect().width ?? 0,
        bottom: bottomRef.current?.getBoundingClientRect().height ?? 0,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    for (const element of elements) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, [active, bottomRef, desktop, dockRef, topRef]);

  return useMemo(
    () => computeStageInsets({ active, desktop, ...sizes }, normalizeInsets(extra)),
    [active, desktop, extra, sizes],
  );
}
