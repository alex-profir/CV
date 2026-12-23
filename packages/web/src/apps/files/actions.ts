// What Files does (FILES-010 to FILES-016, FILES-026, FILES-030 to FILES-036):
// moving between folders, opening entries where they open, making,
// renaming, deleting and saving through the store, Reset my files, and the
// unsaved question before anything leaves a draft. Each says what it did
// through the shell's announcer (files contracts/files-app.md Announcements).
import { folded } from '../terminal/engine/files.ts';
import { HOME, nameOf, openTarget, parentOf, siteNode } from '../../files/kinds.ts';
import { newName } from '../../files/names.ts';
import type { Moved, Outcome } from '../../files/store.ts';
import { filesText } from './files-text.ts';
import { listFolder } from './listing.ts';
import type { Row } from './listing.ts';
import { host, siteTree } from './site.ts';
import { view } from './view.ts';
import { fill, itemsText, placeOf } from './words.ts';

const store = () => host().store;
const say = (text: string) => host().announce(text);
const rows = (folder: string) => listFolder(folder, siteTree(), store());

// A visitor's entry, as opposed to one of the site's (FILES-034).
export const isVisitor = (path: string | null): path is string => path !== null && store().entry(path) !== null;

// Whether the visitor may make entries in `folder`: home or their own folder.
export const canMakeIn = (folder: string) => folder === HOME || store().entry(folder)?.kind === 'folder';

// Whether the open file has text the visitor hasn't saved (FILES-016).
export function unsaved(): boolean {
  const { preview } = view.get();
  if (preview?.gone === true) return true;
  if (preview === null || preview.draft === null) return false;
  return preview.draft !== (store().entry(preview.path)?.text ?? '');
}

// Runs `move` now, or asks first when it would leave unsaved text.
export function guard(move: () => void): void {
  if (!unsaved()) return move();
  view.set({ dialog: { kind: 'unsaved' }, pending: move });
}

function announceFolder(folder: string): void {
  say(`${placeOf(folder)}, ${itemsText(rows(folder).length)}`);
}

// Shows a folder and says so: `~/work, 2 items` (FILES-036).
export function showFolder(folder: string): void {
  guard(() => {
    view.open(folder);
    announceFolder(folder);
  });
}

export function goUp(): void {
  if (view.get().folder === HOME) return;
  guard(() => {
    view.up();
    announceFolder(view.get().folder);
  });
}

export const goHome = () => showFolder(HOME);

export const closePreview = () => guard(() => view.closePreview());

// Opened at a folder, or a file in its preview, from elsewhere (`open` in the
// Terminal, files research R11).
export function openAt(folder: string, file?: string): void {
  if (file === undefined) return showFolder(folder);
  if (view.get().preview?.path === file) return;
  guard(() => view.open(folder, file));
}

// Says a kept entry moved aside for a new site entry of the same name.
export function sayRenamed(moved: Moved): void {
  const mine = nameOf(moved.from);
  const parent = siteNode(parentOf(moved.from), siteTree());
  const theirs = parent?.kind === 'folder' ? (parent.children.find((child) => folded(child.name) === folded(mine))?.name ?? mine) : mine;
  view.notify({ kind: 'renamed', name: theirs, newName: nameOf(moved.to) });
}

// Opens an entry where it opens (FILES-010 to FILES-014): a folder in Files, a CV
// file in the CV app, a code file on a desktop in the Playground, every
// other file in the preview.
export function openRow(row: Row, shell: 'desktop' | 'mobile'): void {
  if (view.get().preview?.path === row.path) return;
  const target = openTarget(row.path, siteTree(), shell, row.readOnly ? undefined : row.kind === 'folder' ? 'folder' : 'file');
  if (target.app === 'cv') host().open('cv', target);
  // A code file on a desktop opens in the Playground (FILES-012).
  else if (target.app === 'playground') host().open('playground', target);
  else if (target.app === 'files' && target.file === undefined) showFolder(target.folder);
  else guard(() => view.open(parentOf(row.path), row.path));
}

// FILES-034: the site's entries can't be changed; trying says so.
export function refuseSite(path: string): void {
  view.notify({ kind: 'site', name: nameOf(path) });
}

// New Folder and New File (FILES-030): `untitled folder` or `untitled`, the
// first free, selected with its name field open. A new file opens in the
// editor beside it.
export function make(kind: 'file' | 'folder'): void {
  const { folder } = view.get();
  if (!canMakeIn(folder)) return refuseSite(folder);
  guard(() => {
    const taken = new Set(rows(folder).map((row) => row.name));
    const name = newName(kind, (candidate) => taken.has(candidate));
    const outcome = kind === 'folder' ? store().makeFolder(folder, name) : store().makeFile(folder, name, '');
    if (!outcome.ok) {
      if (outcome.refusal === 'full') view.notify({ kind: 'full' });
      return;
    }
    const path = `${folder}/${name}`;
    view.set({ selected: path, naming: { path, typed: name, refusal: null, made: kind === 'file' }, preview: kind === 'file' ? { path, draft: null } : view.get().preview });
    say(fill(filesText.announce.made, { name }));
  });
}

// Rename (FILES-031): the selected entry's name field, the whole name selected.
export function startRename(path: string | null = view.get().selected): void {
  if (path === null) return;
  if (!isVisitor(path)) return refuseSite(path);
  view.set({ selected: path, naming: { path, typed: nameOf(path), refusal: null, made: false } });
}

// The name field's Enter: renamed at once, or the refusal said under the
// field with the typed name kept (FILES-033).
export function confirmName(): boolean {
  const { naming, preview } = view.get();
  if (naming === null) return true;
  const old = nameOf(naming.path);
  if (naming.typed === old) {
    view.set({ naming: null });
    return true;
  }
  const outcome = store().rename(naming.path, naming.typed);
  if (!outcome.ok) {
    view.set({ naming: { ...naming, refusal: outcome.refusal } });
    return false;
  }
  const to = `${parentOf(naming.path)}/${naming.typed}`;
  const follows = preview !== null && (preview.path === naming.path || preview.path.startsWith(`${naming.path}/`));
  view.set({ naming: null, selected: to, preview: follows ? { ...preview, path: to + preview.path.slice(naming.path.length) } : preview });
  say(fill(filesText.announce.renamed, { old, new: naming.typed }));
  return true;
}

export const cancelName = () => view.set({ naming: null });

export function typeName(typed: string): void {
  const { naming } = view.get();
  if (naming !== null) view.set({ naming: { ...naming, typed, refusal: null } });
}

// Delete (FILES-032): asks first, naming the entry and counting all it holds.
export function askDelete(path: string | null = view.get().selected): void {
  if (path === null) return;
  if (!isVisitor(path)) return refuseSite(path);
  view.set({ dialog: { kind: 'delete', path } });
}

export function confirmDelete(path: string): void {
  const { folder, preview } = view.get();
  const list = rows(folder);
  const at = list.findIndex((row) => row.path === path);
  const outcome = store().remove(path);
  view.set({ dialog: null });
  if (!outcome.ok) return;
  // Focus goes to the next entry, or the one before when it was last (FILES-036).
  const left = list.filter((row) => row.path !== path);
  const next = left[Math.min(at, left.length - 1)]?.path ?? null;
  const gone = preview !== null && (preview.path === path || preview.path.startsWith(`${path}/`));
  view.set({ selected: next, ...(gone ? { preview: null } : {}) });
  say(fill(filesText.announce.deleted, { name: nameOf(path) }));
}

export const isFolder = (path: string) => store().entry(path)?.kind === 'folder';

// Everything a folder holds, for the delete question.
export const holds = (path: string) => [...store().get().entries.keys()].filter((other) => other.startsWith(`${path}/`)).length;

// Reset my files (FILES-026): asks first, with what it removes.
export const askReset = () => guard(() => view.set({ dialog: { kind: 'reset' } }));

export function confirmReset(): void {
  store().reset();
  // A visitor's folder shown is gone with the rest: Files goes home. A
  // visitor's file open is followed as any deletion is (FILES-017): its text
  // stays, unsaved with no file, and a notice says so.
  const { folder, preview, notice } = view.get();
  const stays = siteNode(folder, siteTree()) !== null;
  const gone = preview?.gone === true;
  view.set({ dialog: null, preview: gone ? preview : null, naming: null, selected: null, folder: stays ? folder : HOME, notice: gone ? notice : null });
  say(filesText.announce.reset);
}

// The counts Reset my files names.
export function made(): { folders: number; files: number } {
  const entries = [...store().get().entries.values()];
  return { folders: entries.filter((entry) => entry.kind === 'folder').length, files: entries.filter((entry) => entry.kind === 'file').length };
}

// Save (FILES-015, FILES-023): the draft written, or the notice that it doesn't fit. A
// file gone elsewhere asks for a name and a folder first.
export function save(): boolean {
  const { preview } = view.get();
  if (preview === null) return true;
  if (preview.gone === true) {
    view.set({ dialog: { kind: 'save-as' } });
    return false;
  }
  const text = preview.draft ?? store().entry(preview.path)?.text ?? '';
  const outcome = store().write(preview.path, text);
  if (!outcome.ok) {
    if (outcome.refusal === 'full') view.notify({ kind: 'full' });
    return false;
  }
  const name = nameOf(preview.path);
  view.set({ preview: { ...preview, draft: null }, notice: { kind: 'saved', name } });
  say(fill(filesText.announce.saved, { name }));
  return true;
}

// Save As for a file gone elsewhere: a new file of the kept text, or why not
// (FILES-033, FILES-034). The question that asked to save then runs what it held.
export function saveGone(folder: string, name: string): Outcome {
  const { preview, pending } = view.get();
  const outcome = store().makeFile(folder, name, preview?.draft ?? '');
  if (!outcome.ok) {
    if (outcome.refusal === 'full') view.notify({ kind: 'full' });
    return outcome;
  }
  const path = `${folder}/${name}`;
  view.set({ dialog: null, pending: null, folder, selected: path, preview: { path, draft: null }, notice: { kind: 'saved', name } });
  say(fill(filesText.announce.saved, { name }));
  pending?.();
  return outcome;
}

export const cancelSaveAs = () => view.set({ dialog: null, pending: null });

// Show their version, for a file changed elsewhere: asks first, as any move that leaves a draft does.
export const showTheirs = () =>
  guard(() => {
    const { preview } = view.get();
    view.set({ notice: null, ...(preview === null ? {} : { preview: { ...preview, draft: null } }) });
  });

// The unsaved question's answers.
export function answer(choice: 'save' | 'discard' | 'cancel'): void {
  const { pending, preview } = view.get();
  if (choice === 'cancel') return view.set({ dialog: null, pending: null });
  if (choice === 'save' && !save()) return view.get().dialog?.kind === 'save-as' ? undefined : view.set({ dialog: null, pending: null });
  // Don't save on a gone file lets its text go with it.
  const dropped = choice === 'discard' && preview !== null ? { preview: preview.gone === true ? null : { ...preview, draft: null } } : {};
  view.set({ dialog: null, pending: null, ...dropped });
  pending?.();
}

// Whether Files' window may close now; when not, it asks, and closes once the
// visitor answers Save or Don't save.
export function canClose(close: () => void): boolean {
  if (!unsaved()) return true;
  view.set({ dialog: { kind: 'unsaved' }, pending: close });
  return false;
}
