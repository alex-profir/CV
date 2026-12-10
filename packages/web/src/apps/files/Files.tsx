// Files (012-files-app design D01 to D15, P02 to P12; contracts/files-app.md):
// the toolbar with Up, the place, New Folder, New File and Actions, any
// notice under it, the list, the preview beside it when a file is open, and
// the status bar. Below 640 px wide, and on a phone, one view at a time: the
// preview replaces the list, with Back. Dialogs show inside Files only.
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { HOME } from '../../files/kinds.ts';
import { Actions } from './Actions.tsx';
import { askReset, canMakeIn, closePreview, goUp, make, openAt, openRow, sayRenamed, showFolder } from './actions.ts';
import { Dialogs } from './Dialogs.tsx';
import { filesText } from './files-text.ts';
import { Glyph } from './Glyphs.tsx';
import type { FilesProps } from './host.ts';
import { List } from './List.tsx';
import { listFolder } from './listing.ts';
import { Notice } from './Notice.tsx';
import type { Notice as NoticeState } from './view.ts';
import { Place } from './Place.tsx';
import { Preview } from './Preview.tsx';
import { host, siteTree } from './site.ts';
import { StatusBar } from './StatusBar.tsx';
import { view } from './view.ts';

export function Files({ shell, target, takeTarget }: FilesProps) {
  const state = useSyncExternalStore(view.subscribe, view.get);
  const { store } = host();
  const files = useSyncExternalStore(store.subscribe, store.get);
  const root = useRef<HTMLDivElement>(null);
  const rows = useMemo(() => listFolder(state.folder, siteTree(), store), [state.folder, files, store]);
  const active = state.selected ?? rows[0]?.path ?? null;
  const touch = shell === 'mobile';

  // Opened at a folder or a file (`open` in the Terminal, research R11).
  useEffect(() => {
    if (target === null || target.target.app !== 'files') return;
    openAt(target.target.folder, target.target.file);
    takeTarget(target.id);
  }, [target, takeTarget]);

  // Focus in the list once Files has loaded, when the shell left it in Files'
  // window or view (FR-001).
  useEffect(() => {
    const frame = root.current?.closest('.window, .full-screen');
    const focused = document.activeElement;
    if (focused === null || focused === document.body || (frame?.contains(focused) === true && !root.current!.contains(focused))) root.current?.querySelector<HTMLElement>('[data-focus-home]')?.focus();
  }, []);

  // Focus stays in Files when the preview takes the list's place on a phone,
  // or closes with focus in it (FR-035): into the opened file's text, or back
  // to the list.
  const previewPath = state.preview?.path ?? null;
  const firstPreview = useRef(true);
  useEffect(() => {
    if (firstPreview.current) {
      firstPreview.current = false;
      return;
    }
    const focused = document.activeElement as HTMLElement | null;
    if (focused !== null && focused !== document.body && focused.isConnected && focused.checkVisibility()) return;
    const box = root.current;
    const into = previewPath === null ? null : (box?.querySelector<HTMLElement>('.files-preview :is(pre[tabindex], .files-editor)') ?? null);
    (into ?? box?.querySelector<HTMLElement>('[data-focus-home]'))?.focus();
  }, [previewPath]);

  // A new site version's renames are said once, the first time Files shows
  // them (FR-027, D14).
  const renamed = files.renamed[0];
  useEffect(() => {
    if (renamed === undefined) return;
    sayRenamed(renamed);
    store.seenRenamed();
  }, [renamed, store]);

  // The notice shown: the one an action gave, or else what the keeping says
  // (D13, D15), unless the visitor dismissed it.
  const kept: NoticeState | null = files.keeping === 'memory' ? { kind: 'notKept' } : files.keeping === 'unreadable' ? { kind: 'unreadable' } : null;
  const notice = state.notice ?? (kept !== null && !state.dismissed.includes(kept.kind) ? kept : null);
  const makeable = canMakeIn(state.folder);
  const preview = state.preview;
  const asking = state.dialog !== null;

  return (
    <div ref={root} className="files" data-shell={shell} data-preview={preview === null ? undefined : ''} data-naming={state.naming === null ? undefined : ''} data-req="012-files-app-FR-001 012-files-app-FR-003">
      <div className="files-toolbar" inert={asking}>
        <button type="button" className="files-button files-up" aria-disabled={state.folder === HOME} onClick={goUp}>
          <Glyph name="up" />
          <span>{filesText.up}</span>
        </button>
        <Place folder={state.folder} onGo={(folder) => (folder === state.folder ? undefined : showFolder(folder))} />
        <div className="files-tools">
          {!touch && (
            <>
              <button type="button" className="files-tool files-new-folder" aria-disabled={!makeable} data-req="012-files-app-FR-030" onClick={() => make('folder')}>
                <Glyph name="newFolder" />
                <span className="files-tool-name">{filesText.newFolder}</span>
              </button>
              <button type="button" className="files-tool files-new-file" aria-disabled={!makeable} data-req="012-files-app-FR-030" onClick={() => make('file')}>
                <Glyph name="newFile" />
                <span className="files-tool-name">{filesText.newFile}</span>
              </button>
            </>
          )}
          <Actions touch={touch} />
        </div>
      </div>
      {notice !== null && (
        <Notice
          notice={notice}
          inert={asking}
          onDismiss={() => (state.notice === null ? view.set({ dismissed: [...state.dismissed, notice.kind] }) : view.dismiss())}
          onReset={askReset}
        />
      )}
      <div className="files-body" inert={asking}>
        <List folder={state.folder} rows={rows} active={active} naming={state.naming} narrow={preview !== null} touch={touch} onSelect={view.select} onOpen={(row) => openRow(row, shell)} />
        {preview !== null && <Preview key={preview.path} preview={preview} shell={shell} onClose={closePreview} />}
      </div>
      <StatusBar count={rows.length} bytes={files.bytes + host().tmpBytes()} inert={asking} />
      {state.dialog !== null && <Dialogs dialog={state.dialog} preview={preview} />}
    </div>
  );
}
