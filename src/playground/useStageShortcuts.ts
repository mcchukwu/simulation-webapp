import { useEffect, useRef } from 'react';
import { shortcutFor, type ShortcutAction } from './shortcuts';

export type StageAction = Exclude<ShortcutAction, 'previous' | 'next'>;

interface ShortcutOptions {
  modalOpen: boolean;
  onAction: (action: StageAction) => void;
  previousSlug: string | null;
  nextSlug: string | null;
  onNavigate: (slug: string) => void;
}

function isOwnedByControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.isContentEditable ||
    target.closest(
      'button, a, input, textarea, select, [role="slider"], [role="switch"], [role="combobox"]',
    ) !== null
  );
}

/** Binds the stage keys for as long as the simulation page is mounted. */
export function useStageShortcuts({
  modalOpen,
  onAction,
  previousSlug,
  nextSlug,
  onNavigate,
}: ShortcutOptions) {
  const callbacks = useRef({ onAction, onNavigate });
  useEffect(() => {
    callbacks.current = { onAction, onNavigate };
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (modalOpen) {
        return;
      }
      const action = shortcutFor({
        key: event.key,
        blocked: isOwnedByControl(event.target),
        modifier: event.metaKey || event.ctrlKey || event.altKey,
        repeat: event.repeat,
      });
      if (!action) {
        return;
      }

      event.preventDefault();
      if (action === 'previous') {
        if (previousSlug) callbacks.current.onNavigate(previousSlug);
        return;
      }
      if (action === 'next') {
        if (nextSlug) callbacks.current.onNavigate(nextSlug);
        return;
      }
      callbacks.current.onAction(action);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, nextSlug, previousSlug]);
}
