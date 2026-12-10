// Files' view state (010-files-app data-model.md Files view): one per page,
// outside React, so minimizing, Show specs and a shell switch keep where the
// visitor was, the name being typed, the draft and the question asked. In the
// bundle, read with `useSyncExternalStore`.
import { HOME, parentOf } from '../../files/kinds.ts';
import type { Refusal } from '../../files/store.ts';

// The open file: `draft` is the editor's text when it differs from the
// file's, null otherwise (FR-016). `gone`: deleted elsewhere, its text kept as
// the draft, unsaved with no file; `path` is then where it was (FR-017).
export type Preview = { readonly path: string; readonly draft: string | null; readonly gone?: true };

// The name field: the entry named, the name typed, why it was refused, and
// whether it is a new file, whose editor takes focus once it is named.
export type Naming = { readonly path: string; readonly typed: string; readonly refusal: Refusal | null; readonly made: boolean };

export type Dialog = { readonly kind: 'delete'; readonly path: string } | { readonly kind: 'reset' } | { readonly kind: 'unsaved' } | { readonly kind: 'save-as' };

// One notice at a time, under the toolbar (design D10 to D15).
export type Notice =
  | { readonly kind: 'saved'; readonly name: string }
  | { readonly kind: 'full' }
  | { readonly kind: 'site'; readonly name: string }
  | { readonly kind: 'renamed'; readonly name: string; readonly newName: string }
  | { readonly kind: 'notKept' }
  | { readonly kind: 'unreadable' }
  // The open file changed or went elsewhere (D12, D11), and the folder shown (D21).
  | { readonly kind: 'changed'; readonly name: string }
  | { readonly kind: 'gone'; readonly name: string }
  | { readonly kind: 'folderGone'; readonly name: string; readonly place: string };

export type FilesView = {
  readonly folder: string;
  readonly selected: string | null;
  readonly preview: Preview | null;
  readonly naming: Naming | null;
  readonly dialog: Dialog | null;
  readonly notice: Notice | null;
  // Notices the visitor dismissed, not shown again this visit.
  readonly dismissed: readonly Notice['kind'][];
  // The move an unsaved question holds back, run after Save or Don't save.
  readonly pending: (() => void) | null;
};

const INITIAL: FilesView = { folder: HOME, selected: null, preview: null, naming: null, dialog: null, notice: null, dismissed: [], pending: null };

let state: FilesView = INITIAL;
const listeners = new Set<() => void>();

function set(next: Partial<FilesView>): void {
  state = { ...state, ...next };
  for (const listener of [...listeners]) listener();
}

export const view = {
  get: (): FilesView => state,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  set,
  // A folder shown, with nothing selected, or a file in the preview, selected
  // in its folder.
  open(folder: string, file?: string): void {
    set(file === undefined ? { folder, selected: null, preview: null, naming: null } : { folder, selected: file, preview: { path: file, draft: null }, naming: null });
  },
  // One folder up, the folder just left selected; nothing above home (FR-003).
  up(): void {
    if (state.folder === HOME) return;
    set({ folder: parentOf(state.folder), selected: state.folder, preview: null, naming: null });
  },
  select(path: string | null): void {
    if (path !== state.selected) set({ selected: path });
  },
  closePreview(): void {
    if (state.preview !== null) set({ preview: null });
  },
  setDraft(draft: string | null): void {
    if (state.preview !== null) set({ preview: { ...state.preview, draft } });
  },
  notify(notice: Notice | null): void {
    set({ notice });
  },
  dismiss(): void {
    if (state.notice !== null) set({ notice: null, dismissed: [...state.dismissed, state.notice.kind] });
  },
  // Files closed: the next open starts at home, with nothing unsaved.
  reset(): void {
    set({ ...INITIAL, dismissed: state.dismissed });
  },
};
