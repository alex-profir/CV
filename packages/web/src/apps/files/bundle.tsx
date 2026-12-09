// Files' bundle (012-files-app research R1): its one export, `mount`, fills
// the React shim from the `os` script's React, builds the site's tree, tells
// the store which names are the site's, then gives the component and the
// menu's controller. Nothing here runs React before `mount`.
import { fillReact } from './host-react.ts';
import type { FilesController, FilesHost, FilesProps } from './host.ts';
import { Files, goHome, goUp } from './Files.tsx';
import { siteNamesOf } from './listing.ts';
import { setHost, siteTree } from './site.ts';
import { view } from './view.ts';
import { HOME } from '../../files/kinds.ts';
import './files.css';

export function mount(host: FilesHost): { Files: (props: FilesProps) => unknown; controller: FilesController } {
  fillReact(host.react, host.jsx);
  setHost(host);
  host.store.configure({ site: siteNamesOf(siteTree()) });
  const controller: FilesController = {
    newFolder: () => undefined,
    newFile: () => undefined,
    rename: () => undefined,
    remove: () => undefined,
    up: goUp,
    home: goHome,
    reset: () => undefined,
    can: (action) => action === 'up' && view.get().folder !== HOME,
    canClose: () => true,
    closed: view.reset,
  };
  return { Files, controller };
}
