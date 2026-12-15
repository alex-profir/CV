// The Playground's files, the `os` script's part (010-files-app research R2,
// R14): the picker bundle, loaded the first time a file action needs it,
// holds Open, Save, Save As, the unsaved question and the open file's rules.
// Unsaved text exists only with a file open, so where the picker isn't loaded
// nothing needs asking.
import type { KeyboardEvent } from 'react';
import { resume, siteData } from '@cv/content';
import { siteText } from '../../site-text.ts';
import { loadBundle } from '../files/loader.tsx';
import type { FileAction, PickerFiles, PickerLink } from '../files/host.ts';
import { useSession } from './session.ts';
import type { Store } from './session.ts';
import { onMac } from './text.ts';

// One window's files (010-files-app plan.md "Playground instances"): its own
// picker, made with its link from the bundle mounted once a page.
export function createFiles(link: PickerLink) {
  let files: PickerFiles | null = null;
  const picker = (): Promise<PickerFiles> => loadBundle<(link: PickerLink) => PickerFiles>('picker', { resume, siteData }).then((make) => (files ??= make(link)));
  const fileAction = (action: FileAction) => void picker().then((value) => value.run(action));
  // Keys short as the os script's budget asks (SC-013).
  return {
    pi: picker,
    fa: fileAction,
    // D20 before something replaces the editor's text (FR-055): true when the
    // picker asks first and runs `go` after the answer.
    ak: (go: () => void): boolean => files?.ask(go) === true,
    pf: () => files,
    // Open, Save and Save As in the window (FR-050); the editor passes them on.
    fk(event: KeyboardEvent): void {
      const action = (onMac() ? event.metaKey : event.ctrlKey) && !event.altKey && ({ o: 'open', s: event.shiftKey ? 'saveAs' : 'save' } as const)[event.key.toLowerCase() as 'o'];
      if (!action) return;
      event.preventDefault();
      fileAction(action);
    },
  };
}

// `~/fizzbuzz.ts`, with ` · Unsaved changes` while unsaved, as the picker
// sets it; the app's name with no file (FR-051, FR-053).
export const FileTitle = ({ s }: { s: Store }) => <span data-req="010-files-app-FR-051 010-files-app-FR-053">{useSession((state) => state.title, s) ?? siteText.os.views.playground}</span>;

// The picker's dialog, in the Playground's window.
export const FileDialog = () => useSession((state) => state.fileDialog);
