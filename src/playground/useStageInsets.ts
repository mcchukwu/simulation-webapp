import { useEffect, useMemo, useState } from 'react';
import type { RefObject } from 'react';
import type { ViewInsets } from '../engine/viewInsets';

interface StageInsetsOptions {
  /** Measurements only make sense once the HUD controls have mounted. */
  active: boolean;
  desktop: boolean;
  topRef: RefObject<HTMLElement | null>;
  dockRef: RefObject<HTMLElement | null>;
  bottomRef: RefObject<HTMLElement | null>;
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

  return useMemo(() => {
    if (!active) {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
    if (desktop) {
      return {
        top: sizes.top + 36,
        right: sizes.dock > 0 ? sizes.dock + 24 : 0,
        bottom: sizes.bottom > 0 ? sizes.bottom + 24 : 0,
        left: 0,
      };
    }
    return {
      top: sizes.top + 28,
      right: 0,
      bottom: sizes.bottom > 0 ? sizes.bottom + 32 : 0,
      left: 0,
    };
  }, [active, desktop, sizes]);
}
