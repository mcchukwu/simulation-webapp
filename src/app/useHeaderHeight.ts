import { useLayoutEffect, type RefObject } from 'react';

/**
 * Publishes the site header height for the ordinary pages. The stage has no
 * site header, so it publishes zero and fills the viewport.
 */
export function useHeaderHeight(ref: RefObject<HTMLElement | null>, routeKey: string): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const header = ref.current;

    if (!header) {
      root.style.setProperty('--header-height', '0px');
      return () => root.style.removeProperty('--header-height');
    }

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
  }, [ref, routeKey]);
}
