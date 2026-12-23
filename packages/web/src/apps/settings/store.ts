// The settings as Settings keeps them (settings research R7,
// settings contracts/keeping.md The store): one record in `cv-settings`, written whole
// on each change and put back when the write is refused; the five attributes
// on the root set after the write attempt, so the page shows what a reload
// would, and a refused write still changes them for the visit; another tab's
// change applied as one made here.
import { KEY, applySettings, defaults, parseSettings } from '../../settings/core.ts';
import type { Settings } from '../../settings/core.ts';

export type Store = {
  get(): Settings;
  set(patch: Partial<Settings>): void;
  reset(): void;
  subscribe(listener: (settings: Settings) => void): () => void;
  // False once a write or a read has been refused (SETTINGS-063).
  kept(): boolean;
};

// What the store works on: the page's storage, root and window by default;
// a test gives its own storage and its own source of other tabs' events.
export type Place = {
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  root: { dataset: DOMStringMap };
  events: Pick<EventTarget, 'addEventListener'>;
};

const pagePlace = (): Place => {
  let storage: Place['storage'] = null;
  try {
    storage = localStorage;
  } catch {}
  return { storage, root: document.documentElement, events: window };
};

export function createStore(place: Place = pagePlace()): Store {
  const listeners = new Set<(settings: Settings) => void>();
  let kept = place.storage !== null;
  let current: Settings;
  try {
    current = parseSettings(place.storage?.getItem(KEY) ?? null);
  } catch {
    kept = false;
    current = defaults();
  }
  const show = (settings: Settings) => {
    current = settings;
    applySettings(settings, place.root as HTMLElement);
    for (const listener of [...listeners]) listener(settings);
  };
  // Another tab's change, or its reset (a removed key reads as the defaults).
  place.events.addEventListener('storage', (event) => {
    const { key, newValue } = event as StorageEvent;
    if (key === KEY || key === null) show(parseSettings(newValue));
  });
  return {
    get: () => current,
    set(patch) {
      const next = { ...current, ...patch };
      const before = (() => {
        try {
          return place.storage?.getItem(KEY) ?? null;
        } catch {
          return null;
        }
      })();
      try {
        if (place.storage === null) throw new Error('no storage');
        place.storage.setItem(KEY, JSON.stringify({ format: 1, ...next }));
      } catch {
        kept = false;
        try {
          if (before === null) place.storage?.removeItem(KEY);
          else place.storage?.setItem(KEY, before);
        } catch {}
      }
      show(next);
    },
    reset() {
      try {
        if (place.storage === null) throw new Error('no storage');
        place.storage.removeItem(KEY);
      } catch {
        kept = false;
      }
      show(defaults());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    kept: () => kept,
  };
}
