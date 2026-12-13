import { useLayoutEffect, type RefObject } from 'react';

/** Publishes the measured bar height so the full-bleed stage can subtract it. */
export function useHeaderHeight(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const header = ref.current;
    if (!header) return;

    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--header-height', `${header.getBoundingClientRect().height}px`);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);

    return () => {
      observer.disconnect();
      root.style.removeProperty('--header-height');
    };
  }, [ref]);
}
