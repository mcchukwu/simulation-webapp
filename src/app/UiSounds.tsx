import { useEffect } from 'react';
import { playSfx } from '../engine/audio/context';
import { soundForClick } from '../engine/audio/uiSound';

const TARGETS =
  'a[href], button, [role="button"], [role="menuitem"], [role="option"], [role="switch"], [data-sfx]';

/** One delegated listener gives every internal control the same game-like cue. */
export function UiSounds() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const element = target.closest(TARGETS);
      if (!(element instanceof HTMLElement)) return;

      const kind = soundForClick({
        tagName: element.tagName,
        href: element.getAttribute('href'),
        target: element.getAttribute('target'),
        download: element.hasAttribute('download'),
        dataSfx: element.dataset.sfx ?? null,
        role: element.getAttribute('role'),
        baseUrl: window.location.href,
      });
      if (kind) playSfx(kind);
    }

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
