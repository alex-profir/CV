// Files' bundle (012-files-app research R1): its one export, `mount`, fills
// the React shim from the `os` script's React, then gives the component and
// the menu's controller. Nothing here runs React before `mount`.
import { fillReact } from './host-react.ts';
import type { FilesController, FilesHost, FilesProps } from './host.ts';
import './files.css';

export function mount(host: FilesHost): { Files: (props: FilesProps) => unknown; controller: FilesController } {
  fillReact(host.react, host.jsx);
  const controller: FilesController = {
    newFolder: () => undefined,
    newFile: () => undefined,
    rename: () => undefined,
    remove: () => undefined,
    up: () => undefined,
    home: () => undefined,
    reset: () => undefined,
    can: () => false,
    canClose: () => true,
  };
  return { Files: () => <div className="files" />, controller };
}
