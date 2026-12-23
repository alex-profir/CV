// Another tab's change of settings, applied in a tab where Settings was never
// opened (settings contracts/keeping.md The store, SETTINGS-064): the `os`
// script's few bytes beside the bundle's store, with the inline script's own
// reading. A removed key, or storage cleared, reads as the defaults.
import { KEY, applySettings, parseSettings } from './core.ts';

export function followTabs(): void {
  addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) applySettings(parseSettings(event.newValue));
  });
}
