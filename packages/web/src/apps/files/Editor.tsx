// The editor (012-files-app design D04, P05; research R12; FR-015, FR-016):
// a visitor's text file as plain text in a `textarea`, Save as a button and
// Cmd+S on a Mac (Ctrl+S elsewhere) while focus is in the preview, and
// whether the text is saved, in words. The draft lives in Files' view state,
// so it outlasts a rename, minimizing and a shell switch. Tab is not caught:
// it moves focus on.
import { useId } from 'react';
import type { VisitorEntry } from '../../files/store.ts';
import { save } from './actions.ts';
import { filesText } from './files-text.ts';
import type { Preview } from './view.ts';
import { view } from './view.ts';
import { fill } from './words.ts';

export function SaveState({ unsaved, id }: { unsaved: boolean; id: string }) {
  return (
    <span id={id} className="files-save-state" data-unsaved={unsaved ? '' : undefined}>
      {unsaved ? (
        <>
          <span className="files-unsaved-dot" aria-hidden="true">
            ●
          </span>{' '}
          {filesText.unsaved}
        </>
      ) : (
        filesText.saved
      )}
    </span>
  );
}

export function SaveButton() {
  return (
    <button type="button" className="files-button files-save" data-tone="primary" data-req="012-files-app-FR-015 012-files-app-FR-016" onClick={() => save()}>
      {filesText.save}
    </button>
  );
}

export function Editor({ preview, entry, name, stateId }: { preview: Preview; entry: VisitorEntry; name: string; stateId: string }) {
  const saved = entry.text ?? '';
  const id = useId();
  return (
    <textarea
      id={id}
      className="files-text files-editor"
      value={preview.draft ?? saved}
      aria-label={fill(filesText.editor, { name })}
      aria-describedby={stateId}
      spellCheck={false}
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      wrap="soft"
      data-req="012-files-app-FR-015 012-files-app-FR-016"
      onChange={(event) => {
        const text = event.currentTarget.value;
        view.setDraft(text === saved ? null : text);
      }}
    />
  );
}
