import { useEffect } from 'react';

/** Sets the page title while mounted and restores the previous one on leave. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
