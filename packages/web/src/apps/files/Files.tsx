// Files (012-files-app design D01 to D03, P02 to P04; contracts/files-app.md):
// the toolbar with Up and the place, the list, the preview beside it when a
// file is open, and the status bar. Below 640 px wide, and on a phone, one
// view at a time: the preview replaces the list, with Back.
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { HOME, openTarget, parentOf } from '../../files/kinds.ts';
import { filesText } from './files-text.ts';
import { Glyph } from './Glyphs.tsx';
import type { FilesProps } from './host.ts';
import { List } from './List.tsx';
import { listFolder } from './listing.ts';
import type { Row } from './listing.ts';
import { Place } from './Place.tsx';
import { Preview } from './Preview.tsx';
import { host, siteTree } from './site.ts';
import { StatusBar } from './StatusBar.tsx';
import { view } from './view.ts';
import { itemsText, placeOf } from './words.ts';

// Shows a folder and says so: `~/work, 2 items` (FR-036).
export function showFolder(folder: string): void {
  view.open(folder);
  const count = listFolder(folder, siteTree(), host().store).length;
  host().announce(`${placeOf(folder)}, ${itemsText(count)}`);
}

export function goUp(): void {
  const { folder } = view.get();
  if (folder === HOME) return;
  view.up();
  const parent = parentOf(folder);
  host().announce(`${placeOf(parent)}, ${itemsText(listFolder(parent, siteTree(), host().store).length)}`);
}

export const goHome = () => showFolder(HOME);

// Opens an entry where it opens (FR-010 to FR-014): a folder in Files, a CV
// file in the CV app, every other file in the preview.
function openRow(row: Row, shell: FilesProps['shell']): void {
  const target = openTarget(row.path, siteTree(), shell, row.readOnly ? undefined : row.kind === 'folder' ? 'folder' : 'file');
  if (target.app === 'cv') host().open('cv', target);
  else if (target.app === 'files' && target.file === undefined) showFolder(target.folder);
  else view.open(parentOf(row.path), row.path);
}

export function Files({ shell, target, takeTarget }: FilesProps) {
  const state = useSyncExternalStore(view.subscribe, view.get);
  const { store } = host();
  const files = useSyncExternalStore(store.subscribe, store.get);
  const root = useRef<HTMLDivElement>(null);
  const rows = useMemo(() => listFolder(state.folder, siteTree(), store), [state.folder, files, store]);
  const active = state.selected ?? rows[0]?.path ?? null;

  // Opened at a folder or a file (`open` in the Terminal, research R11).
  useEffect(() => {
    if (target === null || target.target.app !== 'files') return;
    view.open(target.target.folder, target.target.file);
    takeTarget(target.id);
  }, [target, takeTarget]);

  // Focus in the list once Files has loaded, when the shell left it in Files'
  // window or view (FR-001).
  useEffect(() => {
    const frame = root.current?.closest('.window, .full-screen');
    const focused = document.activeElement;
    if (focused === null || focused === document.body || (frame?.contains(focused) === true && !root.current!.contains(focused))) root.current?.querySelector<HTMLElement>('[data-focus-home]')?.focus();
  }, []);

  const preview = state.preview;
  return (
    <div ref={root} className="files" data-shell={shell} data-preview={preview === null ? undefined : ''} data-req="012-files-app-FR-001 012-files-app-FR-003">
      <div className="files-toolbar">
        <button type="button" className="files-button files-up" aria-disabled={state.folder === HOME} onClick={goUp}>
          <Glyph name="up" />
          <span>{filesText.up}</span>
        </button>
        <Place folder={state.folder} onGo={(folder) => (folder === state.folder ? undefined : showFolder(folder))} />
      </div>
      <div className="files-body">
        <List folder={state.folder} rows={rows} active={active} narrow={preview !== null} touch={shell === 'mobile'} onSelect={view.select} onOpen={(row) => openRow(row, shell)} />
        {preview !== null && <Preview key={preview.path} path={preview.path} onClose={view.closePreview} />}
      </div>
      <StatusBar count={rows.length} />
    </div>
  );
}

