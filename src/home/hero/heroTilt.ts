/** Follows the device tilt where the browser needs no permission prompt. */
export function observeTilt(onPointer: (x: number, y: number) => void): () => void {
  const TiltEvent = window.DeviceOrientationEvent;
  // iOS keeps asking for permission, so it is skipped rather than interrupting the hero.
  if (typeof TiltEvent === 'undefined' || 'requestPermission' in TiltEvent) {
    return () => {};
  }

  const handler = (event: DeviceOrientationEvent): void => {
    const gamma = typeof event.gamma === 'number' ? event.gamma : 0;
    const beta = typeof event.beta === 'number' ? event.beta : 45;
    onPointer(
      Math.min(1, Math.max(-1, gamma / 25)) * 0.8,
      Math.min(1, Math.max(-1, (beta - 45) / 22)) * 0.6,
    );
  };
  window.addEventListener('deviceorientation', handler as EventListener);
  return () => window.removeEventListener('deviceorientation', handler as EventListener);
}
