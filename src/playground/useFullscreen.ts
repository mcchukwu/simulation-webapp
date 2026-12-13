import { useCallback, useEffect, useState } from 'react';
import type { RefObject } from 'react';

/** Fullscreen for the stage element, with the browser's own enter and exit paths. */
export function useFullscreen(targetRef: RefObject<HTMLElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen] = useState(
    () => typeof document !== 'undefined' && document.fullscreenEnabled,
  );

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(document.fullscreenElement === targetRef.current);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [targetRef]);

  const toggle = useCallback(async () => {
    const target = targetRef.current;
    if (!target) {
      return;
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await target.requestFullscreen();
      }
    } catch {
      // A browser can refuse fullscreen outside a user gesture. Leave the stage as it is.
    }
  }, [targetRef]);

  return { isFullscreen, canFullscreen, toggle };
}
