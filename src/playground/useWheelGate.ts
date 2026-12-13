import { useEffect, useRef } from 'react';
import type { FocusEvent as ReactFocusEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { RefObject } from 'react';

interface WheelGateTarget {
  stageRef: RefObject<HTMLElement | null>;
}

/**
 * Keeps the page scrolling until the visitor has clicked or focused the canvas.
 * OrbitControls listens on the canvas, so stopping the wheel in the capture
 * phase on the stage keeps the first wheel for the page.
 */
export function useWheelGate({ stageRef }: WheelGateTarget) {
  const unlocked = useRef(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }
    const onWheel = (event: WheelEvent) => {
      if (!unlocked.current) {
        event.stopPropagation();
      }
    };
    stage.addEventListener('wheel', onWheel, { capture: true });
    return () => stage.removeEventListener('wheel', onWheel, { capture: true });
  }, [stageRef]);

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.target instanceof HTMLCanvasElement) {
      unlocked.current = true;
    }
  };

  const onFocus = (event: ReactFocusEvent<HTMLElement>) => {
    if (event.target instanceof HTMLCanvasElement) {
      unlocked.current = true;
    }
  };

  return { onPointerDown, onFocus };
}
