// Files' declaration (010-files-app contracts/files-app.md Declaration): both
// shells, nothing from the network, its content the loader of its bundle,
// and the menu items that run through the bundle's controller once it has
// loaded. Before that Files isn't open and its menu isn't shown.
import type { App } from '../index.ts';
import { siteText } from '../../site-text.ts';
import { FilesIcon } from './FilesIcon.tsx';
import { FilesLoader, filesController, onMac } from './loader.tsx';

const words = siteText.files.menu;
const can = (action: Parameters<NonNullable<ReturnType<typeof filesController>>['can']>[0]) => filesController()?.can(action) !== true;

export const filesApp: App = {
  id: 'files',
  name: siteText.os.views.files,
  shells: ['desktop', 'mobile'],
  needsNetwork: false,
  Icon: FilesIcon,
  Content: FilesLoader,
  focusOnOpen: '.files [data-focus-home]',
  menuItems: [
    { key: 'newFolder', label: words.newFolder, 'data-req': '010-files-app-FR-030', disabled: () => can('newFolder'), run: () => filesController()?.newFolder() },
    { key: 'newFile', label: words.newFile, 'data-req': '010-files-app-FR-030', disabled: () => can('newFile'), run: () => filesController()?.newFile() },
    // The keys are research R13's (D16): Enter opens, so Rename is F2.
    { key: 'rename', label: words.rename, shortcut: 'F2', 'data-req': '010-files-app-FR-031 010-files-app-FR-033', disabled: () => can('rename'), run: () => filesController()?.rename() },
    { key: 'remove', label: words.delete, shortcut: 'Delete', 'data-req': '010-files-app-FR-032', separatorAfter: true, disabled: () => can('remove'), run: () => filesController()?.remove() },
    { key: 'up', label: words.up, shortcut: () => (onMac() ? 'Cmd+↑' : 'Alt+↑'), disabled: () => can('up'), run: () => filesController()?.up() },
    { key: 'home', label: words.home, separatorAfter: true, disabled: () => filesController() === null, run: () => filesController()?.home() },
    { key: 'reset', label: words.reset, 'data-req': '010-files-app-FR-026', disabled: () => can('reset'), run: () => filesController()?.reset() },
  ],
  // Unsaved text holds the close while Files asks (FR-016).
  beforeClose: (close) => (filesController()?.canClose(close) === false ? 'wait' : undefined),
  onClose: () => filesController()?.closed(),
};
