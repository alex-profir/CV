// Save As (010-files-app design D18; FR-017, FR-033, FR-034): a name and a
// folder for text that has no file, in Files for a file gone elsewhere and in
// the picker for the Playground. The place, its folders to go into (the site's
// with a lock, not chosen), its files, the name field with the name selected,
// Save and Cancel. A refused name says why under the field; focus is never
// trapped, and Escape cancels. Given `onReplace`, a name taken by a visitor's
// file asks first (D23): Cancel goes back to the name, Replace writes there.
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { HOME, parentOf } from '../../files/kinds.ts';
import type { Outcome } from '../../files/store.ts';

// What a save answers: the store's outcome, or the Playground's refusal of
// a file another window holds with unsaved changes (010-files-app FR-052).
export type Said = Outcome | { ok: false; refusal: 'openElsewhere' };
import { filesText } from './files-text.ts';
import { Frame, focusHome } from './Frame.tsx';
import type { Home } from './Frame.tsx';
import { Glyph } from './Glyphs.tsx';
import { listFolder } from './listing.ts';
import { host, siteTree } from './site.ts';
import { fill, placeOf, refusalText } from './words.ts';
import { nameOf } from '../../files/kinds.ts';

// `home` takes focus after when what had it has gone; `refused` starts the
// field's message, as Save's refusal for want of space does in the
// Playground; `data-req` names the requirements the dialog shows.
type SaveAsProps = { start: string; name: string; onSave: (folder: string, name: string) => Said; onCancel: () => void; onReplace?: (folder: string, name: string) => Said; home?: Home; refused?: string; 'data-req'?: string };

export function SaveAs({ start, name, onSave, onCancel, onReplace, home = '.files [data-focus-home]', refused: first = '', 'data-req': req }: SaveAsProps) {
  const id = useId();
  const [folder, setFolder] = useState(start);
  const [typed, setTyped] = useState(name);
  const [refused, setRefused] = useState(first);
  const [asking, setAsking] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const rows = listFolder(folder, siteTree(), host().store);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    field.current?.focus();
    field.current?.select();
    return () => {
      if (before?.isConnected === true) before.focus();
      else focusHome(home);
    };
  }, []);
  const go = (to: string) => {
    setFolder(to);
    setRefused('');
  };
  const refuse = (outcome: Said) => {
    // A site folder is named as the refusal's subject (FR-034).
    if (!outcome.ok) setRefused(refusalText(outcome.refusal, outcome.refusal === 'protected' ? nameOf(folder) : typed));
  };
  const save = () => {
    const outcome = onSave(folder, typed);
    if (!outcome.ok && outcome.refusal === 'taken' && onReplace !== undefined && host().store.entry(`${folder}/${typed}`)?.kind === 'file') return setAsking(true);
    refuse(outcome);
  };
  const replace = () => {
    setAsking(false);
    if (onReplace !== undefined) refuse(onReplace(folder, typed));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    }
  };
  return (
    <>
      <div className="files-scrim">
        <div className="files-dialog files-save-as" role="dialog" aria-labelledby={`${id}-heading`} data-req={req} onKeyDown={onKeyDown}>
          <h2 id={`${id}-heading`}>{filesText.saveAs}</h2>
          <p className="files-save-as-place">{placeOf(folder)}</p>
          <ul className="files-save-as-list" aria-label={placeOf(folder)}>
            {folder !== HOME && (
              <li>
                <button type="button" className="files-save-as-row" onClick={() => go(parentOf(folder))}>
                  <Glyph name="folder" />
                  <span>..</span>
                </button>
              </li>
            )}
            {rows.map((row) =>
              row.kind === 'folder' ? (
                <li key={row.path}>
                  <button type="button" className="files-save-as-row" aria-disabled={row.readOnly} onClick={() => (row.readOnly ? setRefused(refusalText('protected', row.name)) : go(row.path))}>
                    <Glyph name="folder" />
                    <span>{`${row.name}/`}</span>
                    {row.readOnly && <Glyph name="lock" />}
                  </button>
                </li>
              ) : (
                <li key={row.path} className="files-save-as-row" data-file="">
                  <Glyph name={row.kind} />
                  <span>{row.name}</span>
                </li>
              ),
            )}
          </ul>
          <label className="files-save-as-name">
            <span>{filesText.nameField}</span>
            <input
              ref={field}
              className="files-name-field"
              type="text"
              value={typed}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-invalid={refused !== ''}
              aria-describedby={refused === '' ? undefined : `${id}-refused`}
              onChange={(event) => {
                setTyped(event.currentTarget.value);
                setRefused('');
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                save();
              }}
            />
          </label>
          {refused !== '' && (
            <p id={`${id}-refused`} className="files-refusal" role="alert">
              {refused}
            </p>
          )}
          <div className="files-dialog-buttons">
            <button type="button" className="files-button" data-tone="primary" onClick={save}>
              {filesText.save}
            </button>
            <button type="button" className="files-button" onClick={onCancel}>
              {filesText.cancel}
            </button>
          </div>
        </div>
      </div>
      {asking && (
        <Frame
          heading={fill(filesText.replaceHeading, { name: typed })}
          text={fill(filesText.replaceText, { folder: folder === HOME ? placeOf(folder) : nameOf(folder) })}
          data-req={req}
          home={home}
          buttons={[
            { label: filesText.cancel, safe: true, run: () => setAsking(false) },
            { label: filesText.replace, tone: 'danger', run: replace },
          ]}
        />
      )}
    </>
  );
}
