// What the shell lent Settings' bundle at mount, and the one store of the
// page's settings the bundle keeps (012-settings contracts/settings-app.md).
import { useSyncExternalStore } from 'react';
import type { Settings as Values } from '../../settings/core.ts';
import type { SettingsHost, SettingsLayout } from './host.ts';
import { createStore } from './store.ts';
import type { Store } from './store.ts';

let lent: SettingsHost | null = null;
let layout: SettingsLayout | null = null;
let store: Store | null = null;

export function setHost(host: SettingsHost, windows: SettingsLayout): void {
  lent = host;
  layout = windows;
}
export const host = (): SettingsHost => lent!;

// How many windows the kept layout holds, kept in step (FR-079).
export const useKeptWindows = (): number => useSyncExternalStore(layout!.follow, layout!.windows);
export const settingsStore = (): Store => (store ??= createStore());

export function useSettings(): Values {
  const kept = settingsStore();
  return useSyncExternalStore(kept.subscribe, kept.get);
}

// A media query's answer, kept in step while the visit lasts.
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (changed) => {
      const list = matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    () => matchMedia(query).matches,
  );
}

// An attribute of the root, kept in step (the wallpaper starter's
// `data-wallpaper-available`, contracts/wallpaper.md).
export function useRootData(name: string): string | undefined {
  return useSyncExternalStore(
    (changed) => {
      const watch = new MutationObserver(changed);
      watch.observe(document.documentElement, { attributes: true, attributeFilter: [`data-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`] });
      return () => watch.disconnect();
    },
    () => document.documentElement.dataset[name],
  );
}
