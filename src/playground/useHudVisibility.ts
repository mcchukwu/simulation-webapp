import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

/** Time without input before the desktop HUD fades. */
export const HUD_HIDE_MS = 4000;

interface HudVisibilityOptions {
  /** Auto-hide is desktop only. */
  enabled: boolean;
  /** A modal is open, so the HUD must stay out of its way and remain visible. */
  blocked: boolean;
}

/**
 * Owns the stage HUD's auto-fade. While the HUD is auto-visible, pointer or key
 * input brings it back. H hides it until H is pressed again or keyboard focus
 * moves inside, and pointer movement does not undo that.
 */
export function useHudVisibility({ enabled, blocked }: HudVisibilityOptions) {
  const [shown, setShown] = useState(true);
  const visible = !enabled || blocked || shown;
  const hudRef = useRef<HTMLDivElement | null>(null);
  const timer = useRef<number | null>(null);
  const pointerInside = useRef(false);
  const manualHidden = useRef(false);

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const focusInside = useCallback(
    () => Boolean(hudRef.current && hudRef.current.contains(document.activeElement)),
    [],
  );

  const schedule = useCallback(() => {
    clearTimer();
    if (!enabled || blocked || manualHidden.current || pointerInside.current || focusInside()) {
      return;
    }
    timer.current = window.setTimeout(() => {
      timer.current = null;
      if (manualHidden.current || pointerInside.current || focusInside()) {
        return;
      }
      setShown(false);
    }, HUD_HIDE_MS);
  }, [blocked, clearTimer, enabled, focusInside]);

  const reveal = useCallback(() => {
    if (manualHidden.current) {
      return;
    }
    setShown(true);
    schedule();
  }, [schedule]);

  const toggle = useCallback(() => {
    if (!enabled || blocked) {
      return;
    }
    if (shown) {
      if (focusInside()) {
        return;
      }
      manualHidden.current = true;
      clearTimer();
      setShown(false);
      return;
    }
    manualHidden.current = false;
    setShown(true);
    schedule();
  }, [blocked, clearTimer, enabled, focusInside, schedule, shown]);

  useEffect(() => {
    if (!enabled) {
      clearTimer();
      return;
    }
    schedule();
    return clearTimer;
  }, [clearTimer, enabled, schedule]);

  useEffect(() => {
    if (blocked) {
      clearTimer();
      return;
    }
    schedule();
  }, [blocked, clearTimer, schedule]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const onPointerMove = () => reveal();
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat) {
        reveal();
      }
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enabled, reveal]);

  useEffect(() => {
    const node = hudRef.current;
    if (!node) {
      return;
    }
    const onFocusIn = () => {
      manualHidden.current = false;
      clearTimer();
      setShown(true);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && node.contains(event.relatedTarget)) {
        return;
      }
      schedule();
    };
    node.addEventListener('focusin', onFocusIn);
    node.addEventListener('focusout', onFocusOut);
    return () => {
      node.removeEventListener('focusin', onFocusIn);
      node.removeEventListener('focusout', onFocusOut);
    };
  }, [clearTimer, schedule]);

  const onPointerOver = useCallback(() => {
    if (manualHidden.current) {
      return;
    }
    pointerInside.current = true;
    clearTimer();
    setShown(true);
  }, [clearTimer]);

  const onPointerOut = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (
        event.relatedTarget instanceof Node &&
        event.currentTarget.contains(event.relatedTarget)
      ) {
        return;
      }
      pointerInside.current = false;
      schedule();
    },
    [schedule],
  );

  return { visible, toggle, hudRef, onPointerOver, onPointerOut };
}
