import { describe, expect, it } from 'vitest';
import { MASTER_VOLUME_DB, dBToGain, readStoredMute, storeMute, type SoundStorage } from './prefs';

function memoryStorage(initial: Record<string, string> = {}): SoundStorage & {
  values: Record<string, string>;
} {
  const values = { ...initial };
  return {
    values,
    getItem(key) {
      return values[key] ?? null;
    },
    setItem(key, value) {
      values[key] = value;
    },
  };
}

describe('sound preferences', () => {
  it('starts unmuted', () => {
    expect(readStoredMute(memoryStorage())).toBe(false);
  });

  it('only treats the stored true flag as muted', () => {
    expect(readStoredMute(memoryStorage({ 'twirlab-mute': 'true' }))).toBe(true);
    expect(readStoredMute(memoryStorage({ 'twirlab-mute': 'false' }))).toBe(false);
    expect(readStoredMute(memoryStorage({ 'twirlab-mute': 'yes' }))).toBe(false);
  });

  it('persists the mute choice', () => {
    const storage = memoryStorage();
    storeMute(storage, true);
    expect(storage.values['twirlab-mute']).toBe('true');
    storeMute(storage, false);
    expect(storage.values['twirlab-mute']).toBe('false');
  });

  it('survives storage that throws', () => {
    const blocked: SoundStorage = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    };
    expect(readStoredMute(blocked)).toBe(false);
    expect(() => storeMute(blocked, true)).not.toThrow();
  });

  it('places the ambient bus below full scale but audible on laptop speakers', () => {
    expect(MASTER_VOLUME_DB).toBe(-14);
    expect(dBToGain(0)).toBeCloseTo(1, 6);
    expect(dBToGain(MASTER_VOLUME_DB)).toBeCloseTo(0.1995, 4);
  });
});
