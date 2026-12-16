// The picker bundle mounted for a fast test (010-files-app research R2, R14):
// the real store with no storage, the Playground's real session store, and an
// editor that holds text, as the engine's `getCode` and `replaceCode` do. The
// dialogs aren't drawn: a test answers them through the props of the element
// the picker puts in the session, as the visitor's clicks would.
import * as React from 'react';
import * as jsx from 'react/jsx-runtime';
import type { ReactElement } from 'react';
import { resume, siteData } from '@cv/content';
import { mount } from '../../src/apps/files/picker.tsx';
import type { PickerLink } from '../../src/apps/files/host.ts';
import { createFilesStore } from '../../src/files/store.ts';
import { createStore } from '../../src/apps/playground/session.ts';

export const HOME = '/home/guest';

export function pickerAt(start = 'let a = 1;\n') {
  let text = start;
  let ready = true;
  const store = createFilesStore();
  const session = createStore();
  const messages: { text: string; name: string }[] = [];
  const announced: string[] = [];
  let kept = 0;
  // The files the window was told it holds, after Save or Save As.
  const moved: (string | undefined)[] = [];
  // Files another window holds with unsaved changes.
  const elsewhere = new Set<string>();
  // What the picker asked the shell to open.
  const opened: unknown[] = [];
  const editor = { getCode: () => text, replaceCode: (code: string) => void (text = code) };
  const link: PickerLink = {
    s: session,
    e: () => (ready ? editor : null),
    m: (_kind, key, _actions, values) => void messages.push({ text: key, name: values.name }),
    // A withdrawn message goes, as the controller's `withdraw` takes it down.
    w: (key) => void messages.splice(0, messages.length, ...messages.filter((message) => message.text !== key)),
    k: () => void (kept += 1),
    f: () => undefined,
    r: (path) => void moved.push(path),
    o: (path) => elsewhere.has(path),
  };
  const picker = mount({ react: React, jsx, store, announce: (said) => void announced.push(said), open: (_view, target) => void opened.push(target), tmpBytes: () => 0, mac: true, resume, siteData })(link);
  // The dialog shown, as an element with its props.
  const dialog = () => session.get().fileDialog as ReactElement<Record<string, never>> | null | undefined;
  return {
    picker,
    store,
    session,
    messages,
    announced,
    opened,
    kept: () => kept,
    moved,
    elsewhere,
    code: () => text,
    // The visitor types in the editor.
    type(code: string) {
      text = code;
      picker.changed();
    },
    setReady(on: boolean) {
      ready = on;
      session.update({ checking: !session.get().checking });
    },
    dialog,
    // Answers the shown question with the button of this label.
    answer(label: string) {
      const props = dialog()!.props as unknown as { buttons: { label: string; run: () => void }[] };
      props.buttons.find((button) => button.label === label)!.run();
    },
    // Save As's or Open's props.
    props: <T>() => dialog()!.props as unknown as T,
  };
}
