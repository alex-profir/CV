// Files' declaration (012-files-app contracts/files-app.md Declaration): both
// shells, nothing from the network, its content the loader of its bundle,
// and the menu items that run through the bundle's controller once it has
// loaded. Before that Files isn't open and its menu isn't shown.
import type { App } from '../index.ts';
import { siteText } from '../../site-text.ts';
import { FilesIcon } from './FilesIcon.tsx';
import { FilesLoader, filesController } from './loader.tsx';

const words = siteText.files.menu;

export const filesApp: App = {
  id: 'files',
  name: siteText.os.views.files,
  shells: ['desktop', 'mobile'],
  needsNetwork: false,
  Icon: FilesIcon,
  Content: FilesLoader,
  focusOnOpen: '.files [data-focus-home]',
  menuItems: [
    { key: 'up', label: words.up, disabled: () => filesController()?.can('up') !== true, run: () => filesController()?.up() },
    { key: 'home', label: words.home, separatorAfter: true, disabled: () => filesController() === null, run: () => filesController()?.home() },
  ],
  onClose: () => filesController()?.closed(),
};
