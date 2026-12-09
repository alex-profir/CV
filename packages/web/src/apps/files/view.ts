// Files' view state (012-files-app data-model.md Files view): one per page,
// outside React, so minimizing, Show specs and a shell switch keep where the
// visitor was. In the bundle, read with `useSyncExternalStore`.
import { HOME, parentOf } from '../../files/kinds.ts';

export type Preview = { readonly path: string };

export type FilesView = {
  readonly folder: string;
  readonly selected: string | null;
  readonly preview: Preview | null;
};

const INITIAL: FilesView = { folder: HOME, selected: null, preview: null };

let state: FilesView = INITIAL;
const listeners = new Set<() => void>();

function set(next: FilesView): void {
  state = next;
  for (const listener of [...listeners]) listener();
}

export const view = {
  get: (): FilesView => state,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  // A folder shown, with nothing selected, or a file in the preview, selected
  // in its folder.
  open(folder: string, file?: string): void {
    set(file === undefined ? { folder, selected: null, preview: null } : { folder, selected: file, preview: { path: file } });
  },
  // One folder up, the folder just left selected; nothing above home (FR-003).
  up(): void {
    if (state.folder === HOME) return;
    set({ folder: parentOf(state.folder), selected: state.folder, preview: null });
  },
  home(): void {
    set({ folder: HOME, selected: null, preview: null });
  },
  select(path: string | null): void {
    if (path !== state.selected) set({ ...state, selected: path });
  },
  closePreview(): void {
    if (state.preview !== null) set({ ...state, preview: null });
  },
  // Files closed: the next open starts at home.
  reset(): void {
    set(INITIAL);
  },
};
