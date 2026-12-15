// Open (010-files-app design D19, FR-051): the Playground's dialog for a code
// file. The place, then its folders and code files only, the site's folders
// with a lock and not opened; a file is chosen, then Open or a double click
// opens it. Escape and Cancel leave it; focus goes back where it was, or to
// the editor. Compiled into the picker bundle.
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { HOME, parentOf } from '../../files/kinds.ts';
import { filesText } from './files-text.ts';
import { Glyph } from './Glyphs.tsx';
import { listFolder } from './listing.ts';
import { host, siteTree } from './site.ts';
import { placeOf } from './words.ts';
import { focusHome } from './Frame.tsx';
import type { Home } from './Frame.tsx';

type OpenProps = { start: string; onOpen: (path: string) => void; onCancel: () => void; home: Home };

export function Open({ start, onOpen, onCancel, home }: OpenProps) {
  const id = useId();
  const [folder, setFolder] = useState(start);
  const [chosen, setChosen] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const rows = listFolder(folder, siteTree(), host().store).filter((row) => row.kind === 'folder' || row.kind === 'code');
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    // The first entry that can be chosen, or Cancel when there is none.
    (list.current?.querySelector<HTMLElement>('button:not([aria-disabled="true"])') ?? cancel.current)?.focus();
    return () => {
      if (before?.isConnected === true) before.focus();
      else focusHome(home);
    };
  }, []);
  const go = (to: string) => {
    setFolder(to);
    setChosen(null);
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('button')?.focus());
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    onCancel();
  };
  return (
    <div className="files-scrim">
      <div className="files-dialog files-save-as" role="dialog" aria-labelledby={`${id}-heading`} data-req="010-files-app-FR-050 010-files-app-FR-051" onKeyDown={onKeyDown}>
        <h2 id={`${id}-heading`}>{filesText.open}</h2>
        <p className="files-save-as-place">{placeOf(folder)}</p>
        <ul ref={list} className="files-save-as-list" aria-label={placeOf(folder)}>
          {folder !== HOME && (
            <li>
              <button type="button" className="files-save-as-row" onClick={() => go(parentOf(folder))}>
                <Glyph name="folder" />
                <span>..</span>
              </button>
            </li>
          )}
          {rows.map((row) => (
            <li key={row.path}>
              {row.kind === 'folder' ? (
                <button type="button" className="files-save-as-row" aria-disabled={row.readOnly} onClick={() => !row.readOnly && go(row.path)}>
                  <Glyph name="folder" />
                  <span>{`${row.name}/`}</span>
                  {row.readOnly && <Glyph name="lock" />}
                </button>
              ) : (
                <button type="button" className="files-save-as-row" aria-pressed={chosen === row.path} onClick={() => setChosen(row.path)} onDoubleClick={() => onOpen(row.path)}>
                  <Glyph name="code" />
                  <span>{row.name}</span>
                  <span className="files-open-kind">{filesText.kinds.code}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="files-dialog-buttons">
          <button type="button" className="files-button" data-tone="primary" aria-disabled={chosen === null} onClick={() => chosen !== null && onOpen(chosen)}>
            {filesText.open}
          </button>
          <button ref={cancel} type="button" className="files-button" onClick={onCancel}>
            {filesText.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}
