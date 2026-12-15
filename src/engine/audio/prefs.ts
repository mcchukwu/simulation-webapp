/** Must match the key the sound controls read and write. */
export const MUTE_STORAGE_KEY = 'twirlab-mute';

/** Ambient sits about 14 dB below full scale by default, quiet but audible on laptop speakers. */
export const MASTER_VOLUME_DB = -14;

/** The subset of Storage the sound preferences need, so tests can pass a fake. */
export interface SoundStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function dBToGain(db: number): number {
  return 10 ** (db / 20);
}

/** Sound is on by default. Only an explicit stored true mutes it. */
export function readStoredMute(storage: SoundStorage): boolean {
  try {
    return storage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function storeMute(storage: SoundStorage, muted: boolean): void {
  try {
    storage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // Private browsing and blocked storage are not worth breaking the page over.
  }
}
