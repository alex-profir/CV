// Files following the store (012-files-app FR-017, FR-024, FR-025, data-model.md
// Preview transitions): what the Terminal, a program, the Playground or another
// tab changes. Files' own changes are settled where they are made. The list
// follows by itself; the folder shown and the open file are settled here.
import { HOME, nameOf, parentOf, siteNode } from '../../files/kinds.ts';
import type { Change, FilesStore, Moved, SharedFiles, VisitorEntry } from '../../files/store.ts';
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

// Another tab's rename reaches this one as values (research R5): the new
// path set, then the old one removed, each its own change. A removed file
// whose text a file just made by that tab holds, by the same name or the only
// one, is taken as moved there, so the open file follows it.
const FRESH_MS = 1_000;
function tabMoves(change: Change, before: SharedFiles, fresh: Map<string, VisitorEntry>): Moved[] {
  const moved: Moved[] = [];
  for (const from of change.removed) {
    const was = before.entries.get(from);
    if (was?.kind !== 'file') continue;
    const matches = [...fresh.values()].filter((entry) => entry.kind === 'file' && entry.text === was.text);
    const pick = matches.find((entry) => nameOf(entry.path) === nameOf(from)) ?? (matches.length === 1 ? matches[0] : undefined);
    if (pick === undefined) continue;
    moved.push({ from, to: pick.path });
    fresh.delete(pick.path);
  }
  return moved;
}

// Follows every change of the store from now on.
export function followStore(store: FilesStore): void {
  let before = store.get();
  const fresh = new Map<string, VisitorEntry>();
  let freshAt = 0;
  store.subscribe(() => {
    const after = store.get();
    const change = after.last;
    if (change !== null && change !== before.last) {
      if (change.source !== 'tab' || Date.now() - freshAt > FRESH_MS) fresh.clear();
      if (change.source === 'tab') {
        freshAt = Date.now();
        for (const entry of change.set) if (!before.entries.has(entry.path)) fresh.set(entry.path, entry);
        const moved = change.removed.length === 0 ? [] : tabMoves(change, before, fresh);
        follow(moved.length === 0 ? change : { ...change, moved: [...change.moved, ...moved] }, before, after);
      } else follow(change, before, after);
    }
    before = after;
  });
}
