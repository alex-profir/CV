// Following the store's changes (FILES-017, FILES-024, FILES-025, FILES-054),
// shared by Files' preview and the Playground's open file, so both follow
// moves, and another tab's renames, alike.
import { nameOf } from '../../files/kinds.ts';
import type { Change, FilesStore, Moved, SharedFiles, VisitorEntry } from '../../files/store.ts';

// Where a path went, when a move took it or a folder above it.
export function movedTo(path: string, change: Change): string | null {
  for (const { from, to } of change.moved) if (path === from || path.startsWith(`${from}/`)) return to + path.slice(from.length);
  return null;
}

// Another tab's rename reaches this one as values (files research R5): the new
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

// Calls `follow` with every change of the store from now on, another tab's
// renames given as moves.
export function watchStore(store: FilesStore, follow: (change: Change, before: SharedFiles, after: SharedFiles) => void): void {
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
