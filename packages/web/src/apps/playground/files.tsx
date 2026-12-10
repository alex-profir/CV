// The Playground's files, the `os` script's part (012-files-app research R2,
// R14): the picker bundle, loaded the first time a file action needs it,
// holds Open, Save, Save As, the unsaved question and the open file's rules.
// Unsaved text exists only with a file open, so where the picker isn't loaded
// nothing needs asking.
import type { KeyboardEvent } from 'react';
import { resume, siteData } from '@cv/content';
import { siteText } from '../../site-text.ts';
import { loadBundle } from '../files/loader.tsx';
import { subscribeTargets, takeTarget, targetFor } from '../targets.ts';
import type { FileAction, PickerFiles, PickerLink } from '../files/host.ts';
import { useSession } from './session.ts';
import { onMac } from './text.ts';

let files: PickerFiles | null = null;
let link: PickerLink;

export function linkPicker(given: PickerLink): void {
  link = given;
}

export const picker = (): Promise<PickerFiles> => loadBundle<PickerFiles>('picker', { resume, siteData }, link).then((value) => (files = value));

export const fileAction = (action: FileAction) => void picker().then((value) => value.run(action));

// D20 before something replaces the editor's text (FR-055): true when the
// picker asks first and runs `go` after the answer.
export const asks = (go: () => void): boolean => files?.ask(go) === true;

export const pickerFiles = () => files;

// Open, Save and Save As in the window (FR-050); the editor passes them on.
export function fileKeys(event: KeyboardEvent): void {
  const action = (onMac() ? event.metaKey : event.ctrlKey) && !event.altKey && ({ o: 'open', s: event.shiftKey ? 'saveAs' : 'save' } as const)[event.key.toLowerCase() as 'o'];
  if (!action) return;
  event.preventDefault();
  fileAction(action);
}

// A code file opened from Files or the Terminal (012-files-app FR-012): the
// shell has opened the window; the picker opens the file once the editor is.
subscribeTargets(() => {
  const sent = targetFor('playground');
  if (sent === null) return;
  takeTarget('playground', sent.id);
  void picker().then((value) => value.openPath((sent.target as { path: string }).path));
});

// `~/fizzbuzz.ts`, with ` · Unsaved changes` while unsaved, as the picker
// sets it; the app's name with no file (FR-051, FR-053).
export const FileTitle = () => <span data-req="012-files-app-FR-051 012-files-app-FR-053">{useSession((state) => state.title) ?? siteText.os.views.playground}</span>;

// The picker's dialog, in the Playground's window.
export const FileDialog = () => useSession((state) => state.fileDialog);
