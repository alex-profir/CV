// Files following the store (012-files-app FR-017, FR-024, FR-025, data-model.md
// Preview transitions): what the Terminal, a program, the Playground or another
// tab changes. Files' own changes are settled where they are made. The list
// follows by itself; the folder shown and the open file are settled here.
import { HOME, nameOf, parentOf, siteNode } from '../../files/kinds.ts';
import type { Change, FilesStore, SharedFiles } from '../../files/store.ts';
import { siteTree } from './site.ts';
import { view } from './view.ts';
import { placeOf } from './words.ts';

// Where a path went, when a move took it or a folder above it.
function movedTo(path: string, change: Change): string | null {
  for (const { from, to } of change.moved) if (path === from || path.startsWith(`${from}/`)) return to + path.slice(from.length);
  return null;
}

const exists = (path: string, files: SharedFiles) => path === HOME || siteNode(path, siteTree()) !== null || files.entries.has(path);

export function follow(change: Change, before: SharedFiles, after: SharedFiles): void {
  if (change.source === 'files') return;
  const { folder, preview, selected } = view.get();
  // The folder shown: after its move, or the nearest folder above that is
  // still there, saying so (D21).
  if (!exists(folder, after)) {
    const moved = movedTo(folder, change);
    if (moved !== null && exists(moved, after)) view.set({ folder: moved, selected: selected === null ? null : movedTo(selected, change) });
    else {
      let up = parentOf(folder);
      while (!exists(up, after)) up = parentOf(up);
      view.set({ folder: up, selected: null, naming: null, notice: { kind: 'folderGone', name: nameOf(folder), place: placeOf(up) } });
    }
  }
  if (preview === null || preview.gone === true || siteNode(preview.path, siteTree()) !== null) return;
  const moved = movedTo(preview.path, change);
  if (moved !== null && after.entries.has(moved)) return view.set({ preview: { ...preview, path: moved }, selected: moved });
  const now = after.entries.get(preview.path);
  if (now === undefined) {
    // Gone: the text stays, unsaved with no file (D11).
    const text = preview.draft ?? before.entries.get(preview.path)?.text ?? '';
    return view.set({ preview: { path: preview.path, draft: text, gone: true }, notice: { kind: 'gone', name: nameOf(preview.path) } });
  }
  // Changed: taken as it is with nothing unsaved; else the draft stays (D12).
  const was = before.entries.get(preview.path);
  if (preview.draft !== null && now.text !== was?.text && preview.draft !== now.text) view.set({ notice: { kind: 'changed', name: nameOf(preview.path) } });
  else if (preview.draft !== null && preview.draft === now.text) view.set({ preview: { ...preview, draft: null } });
}

// Follows every change of the store from now on.
export function followStore(store: FilesStore): void {
  let before = store.get();
  store.subscribe(() => {
    const after = store.get();
    if (after.last !== null && after.last !== before.last) follow(after.last, before, after);
    before = after;
  });
}
