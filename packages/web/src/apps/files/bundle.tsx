// Files' bundle (010-files-app research R1): its one export, `mount`, fills
// the React shim from the `os` script's React, builds the site's tree, tells
// the store which names are the site's, then gives the component and the
// menu's controller. Nothing here runs React before `mount`.
import { fillReact } from './host-react.ts';
import type { FilesController, FilesHost, FilesProps } from './host.ts';
import { Files } from './Files.tsx';
import { askDelete, askReset, canClose, canMakeIn, goHome, goUp, isVisitor, make, startRename } from './actions.ts';
import { siteNamesOf } from './listing.ts';
import { setHost, siteTree } from './site.ts';
import { view } from './view.ts';
import { followStore } from './follow.ts';
import { HOME } from '../../files/kinds.ts';
import './files.css';

export function mount(host: FilesHost): { Files: (props: FilesProps) => unknown; controller: FilesController } {
  fillReact(host.react, host.jsx);
  setHost(host);
  host.store.configure({ site: siteNamesOf(siteTree()) });
  followStore(host.store);
  const controller: FilesController = {
    newFolder: () => make('folder'),
    newFile: () => make('file'),
    rename: () => startRename(),
    remove: () => askDelete(),
    up: goUp,
    home: goHome,
    reset: askReset,
    can(action) {
      const { folder, selected, dialog } = view.get();
      if (dialog !== null) return false;
      if (action === 'newFolder' || action === 'newFile') return canMakeIn(folder);
      if (action === 'rename' || action === 'remove') return isVisitor(selected);
      if (action === 'up') return folder !== HOME;
      return true;
    },
    canClose,
    closed: view.reset,
  };
  return { Files, controller };
}
