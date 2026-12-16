// Settings' store (012-settings contracts/keeping.md The store), with only
// the storage and other tabs' events faked.
import { describe, expect, test } from 'vitest';
import { createStore } from '../../../src/apps/settings/store.ts';

const DEFAULTS = { palette: 'graphite', wallpaper: 'moving', motion: 'system', transparency: 'system', text: 'default' };

// A storage that refuses writes once `full` is set.
function storage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const fake = {
    full: false,
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      if (fake.full) throw new DOMException('full', 'QuotaExceededError');
      items.set(key, value);
    },
    removeItem: (key: string) => void items.delete(key),
  };
  return fake;
}

const place = (store = storage()) => ({ storage: store, root: { dataset: {} as DOMStringMap }, events: new EventTarget() });
const tabEvent = (key: string | null, newValue: string | null) => Object.assign(new Event('storage'), { key, newValue });

describe('012-settings-FR-016 012-settings-FR-063 012-settings-FR-064: the store keeps, applies and follows', () => {
  test('set writes the whole record and applies the five attributes', () => {
    const where = place();
    const store = createStore(where);
    store.set({ palette: 'ocean' });
    expect(JSON.parse(where.storage.items.get('cv-settings')!)).toEqual({ format: 1, ...DEFAULTS, palette: 'ocean' });
    expect({ ...where.root.dataset }).toEqual({ ...DEFAULTS, palette: 'ocean' });
    expect(store.kept()).toBe(true);
  });

  test('a refused write puts the old value back, keeps the choice for the visit and is no longer kept', () => {
    const old = JSON.stringify({ format: 1, ...DEFAULTS, text: 'larger' });
    const where = place(storage({ 'cv-settings': old }));
    const store = createStore(where);
    where.storage.full = true;
    store.set({ palette: 'violet' });
    expect(where.storage.items.get('cv-settings')).toBe(old);
    expect(store.get()).toEqual({ ...DEFAULTS, text: 'larger', palette: 'violet' });
    expect(where.root.dataset['palette']).toBe('violet');
    expect(store.kept()).toBe(false);
  });

  test('reset removes the key and applies the defaults', () => {
    const where = place(storage({ 'cv-settings': JSON.stringify({ format: 1, ...DEFAULTS, palette: 'ember' }) }));
    const store = createStore(where);
    store.reset();
    expect(where.storage.items.has('cv-settings')).toBe(false);
    expect({ ...where.root.dataset }).toEqual(DEFAULTS);
  });

  test("another tab's change is applied and told to subscribers; a damaged one gives the defaults", () => {
    const where = place();
    const store = createStore(where);
    const seen: string[] = [];
    store.subscribe((settings) => seen.push(settings.palette));
    where.events.dispatchEvent(tabEvent('cv-settings', JSON.stringify({ format: 1, palette: 'forest' })));
    expect(where.root.dataset['palette']).toBe('forest');
    where.events.dispatchEvent(tabEvent('cv-files:x', '{}'));
    where.events.dispatchEvent(tabEvent('cv-settings', '{"format":1,"pal'));
    expect(seen).toEqual(['forest', 'graphite']);
    expect(store.get()).toEqual(DEFAULTS);
  });
});
