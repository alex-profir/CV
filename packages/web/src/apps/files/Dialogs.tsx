// Files' questions (012-files-app design D07, D08, D09, P07, P09, P11): a
// dialog inside Files' window, the scrim over Files only, focus on the safe
// button, Escape for it, and focus back where it was after. Focus is never
// trapped (005 FR-030).
import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { HOME, nameOf, parentOf } from '../../files/kinds.ts';
import { answer, cancelSaveAs, confirmDelete, confirmReset, holds, isFolder, isVisitor, made, saveGone } from './actions.ts';
import { SaveAs } from './SaveAs.tsx';
import { filesText } from './files-text.ts';
import type { Dialog as DialogState, Preview } from './view.ts';
import { view } from './view.ts';
import { counted, fill } from './words.ts';

type Button = { label: string; run: () => void; tone?: 'primary' | 'danger'; safe?: boolean };

function Frame({ heading, text, buttons, req }: { heading: string; text: ReactNode; buttons: readonly Button[]; req?: string }) {
  const id = useId();
  const safe = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    safe.current?.focus();
    return () => {
      if (before?.isConnected === true) before.focus();
      else document.querySelector<HTMLElement>('.files [data-focus-home]')?.focus();
    };
  }, []);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    buttons.find((button) => button.safe)?.run();
  };
  return (
    <div className="files-scrim">
      <div className="files-dialog" role="dialog" aria-labelledby={`${id}-heading`} aria-describedby={`${id}-text`} data-req={req} onKeyDown={onKeyDown}>
        <h2 id={`${id}-heading`}>{heading}</h2>
        <p id={`${id}-text`}>{text}</p>
        <div className="files-dialog-buttons">
          {buttons.map((button) => (
            <button key={button.label} ref={button.safe === true ? safe : undefined} type="button" className="files-button" data-tone={button.tone} onClick={button.run}>
              {button.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const close = () => view.set({ dialog: null });

export function Dialogs({ dialog, preview }: { dialog: DialogState; preview: Preview | null }) {
  if (dialog.kind === 'delete') {
    const name = nameOf(dialog.path);
    if (!isVisitor(dialog.path)) return null;
    const inside = holds(dialog.path);
    const text = isFolder(dialog.path) ? fill(counted(filesText.deleteFolder, inside), { name, n: inside }) : filesText.deleteFile;
    return (
      <Frame
        heading={fill(filesText.deleteHeading, { name })}
        text={text}
        req="012-files-app-FR-032"
        buttons={[
          { label: filesText.keepIt, run: close, safe: true },
          { label: filesText.delete, run: () => confirmDelete(dialog.path), tone: 'danger' },
        ]}
      />
    );
  }
  // A file gone elsewhere: a name and a folder for its text (D11, D18).
  if (dialog.kind === 'save-as') return <SaveAs start={preview !== null && (parentOf(preview.path) === HOME || isFolder(parentOf(preview.path))) ? parentOf(preview.path) : view.get().folder} name={preview === null ? '' : nameOf(preview.path)} onSave={saveGone} onCancel={cancelSaveAs} />;
  if (dialog.kind === 'reset') {
    const { folders, files } = made();
    return (
      <Frame
        heading={filesText.resetHeading}
        text={fill(filesText.resetText, { folders: fill(counted(filesText.folders, folders), { n: folders }), files: fill(counted(filesText.files, files), { n: files }) })}
        req="012-files-app-FR-026"
        buttons={[
          { label: filesText.keepThem, run: close, safe: true },
          { label: filesText.reset, run: confirmReset, tone: 'danger' },
        ]}
      />
    );
  }
  return (
    <Frame
      heading={fill(filesText.unsavedHeading, { name: preview === null || preview.gone === true ? filesText.noName : nameOf(preview.path) })}
      text={filesText.unsavedText}
      req="012-files-app-FR-016"
      buttons={[
        { label: filesText.save, run: () => answer('save'), tone: 'primary' },
        { label: filesText.dontSave, run: () => answer('discard') },
        { label: filesText.cancel, run: () => answer('cancel'), safe: true },
      ]}
    />
  );
}
