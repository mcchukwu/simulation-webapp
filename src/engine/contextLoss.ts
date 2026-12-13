/**
 * Shared WebGL context-loss handling. The simulation host and the home hero
 * both stop their loop and hand the calm fallback to the page.
 */
export function observeContextLoss(canvas: HTMLCanvasElement, onLost: () => void): () => void {
  const handler = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', handler);
  return () => canvas.removeEventListener('webglcontextlost', handler);
}
