// Settings' declaration (012-settings contracts/settings-app.md Declaration):
// both shells, nothing from the network, its content the loader of its
// bundle, focus on the section's heading when it opens. Its controls are in
// its window; it adds no menu items of its own.
import type { App } from '../index.ts';
import { siteText } from '../../site-text.ts';
import { SettingsIcon } from './SettingsIcon.tsx';
import { SettingsLoader } from './loader.tsx';

export const settingsApp: App = {
  id: 'settings',
  name: siteText.os.views.settings,
  shells: ['desktop', 'mobile'],
  needsNetwork: false,
  Icon: SettingsIcon,
  Content: SettingsLoader,
  focusOnOpen: '.settings [data-focus-first]',
};
