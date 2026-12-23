// What the `os` script lends Files' and the picker's bundles (files
// contracts/files-app.md The bundle). Types only: the bundles and the loader
// share them, and neither carries the other's code.
import type * as React from 'react';
import type * as JsxRuntime from 'react/jsx-runtime';
import type { Resume, SiteData } from '@cv/content';
import type { ViewId } from '@cv/os-core';
import type { OpenTarget } from '../../files/kinds.ts';
import type { FilesStore } from '../../files/store.ts';

export type FilesHost = {
  react: typeof React;
  jsx: typeof JsxRuntime;
  store: FilesStore;
  // The shell's announcer.
  announce(text: string): void;
  open(view: ViewId, target?: OpenTarget): void;
  // The Terminal session's /tmp, counted in the space (FILES-023).
  tmpBytes(): number;
  mac: boolean;
  // The CV and the site's data, for the site's own files (files research R9).
  resume: Resume;
  siteData: SiteData;
};

// The menu's actions and the close guard, once the bundle has loaded.
export type FilesController = {
  newFolder(): void;
  newFile(): void;
  rename(): void;
  remove(): void;
  up(): void;
  home(): void;
  reset(): void;
  can(action: 'newFolder' | 'newFile' | 'rename' | 'remove' | 'up' | 'reset'): boolean;
  // Whether Files can close now; when not, it asks first and calls `close`
  // once the visitor has answered Save or Don't save.
  canClose(close: () => void): boolean;
  // Files' window or view closed: the next open starts at home.
  closed(): void;
};

// The target Files was last asked to open at (`AppOs.open`), until taken.
export type FilesTarget = { readonly target: OpenTarget; readonly id: number };

export type FilesProps = { shell: 'desktop' | 'mobile'; target: FilesTarget | null; takeTarget: (id: number) => void; exit: () => void };

export type FilesBundle = {
  mount(host: FilesHost): { Files: (props: FilesProps) => React.ReactNode; controller: FilesController };
};

// What the Playground lends the picker (files research R2, R14): its session, which
// holds the open file and the title, and the editor's code. Short names: the
// `os` script carries each.
export type PickerLink = {
  // The Playground's session store.
  s: {
    get(): { file?: PlaygroundFile | null; title?: string | null; fileDialog?: React.ReactNode };
    update(patch: { file?: PlaygroundFile | null; title?: string | null; fileDialog?: React.ReactNode }): void;
    subscribe(listener: () => void): () => void;
  };
  // The engine, or null before it is ready: its code, and replacing it as
  // one undoable edit.
  e(): { getCode(): string; replaceCode(code: string): void } | null;
  // Shows a message under the toolbar: FILES-054's, the open file changed or
  // went elsewhere.
  m(kind: 'warn', text: 'fileGone' | 'fileChanged', actions: [], values: { name: string }): void;
  // Withdraws a message no longer true: the file gone, once saved to another.
  w(text: 'fileGone'): void;
  // The kept record changed: write it.
  k(): void;
  // Focus back in the editor.
  f(): void;
  // The window now holds the file at a path, after Save or Save As (FILES-052),
  // or with none, no file (FILES-054).
  r(path?: string): void;
  // Whether another window holds the file at a path with unsaved changes.
  o(path: string): boolean;
};

// The Playground's open file (files research R14): its path, the text it held when
// last opened or saved, and whether it is the site's.
export type PlaygroundFile = { path: string; saved: string; readOnly: boolean };

export type FileAction = 'open' | 'save' | 'saveAs';

// The picker's handle for the Playground.
export type PickerFiles = {
  run(action: FileAction): void;
  // Whether the window's text differs from its file's.
  u(): boolean;
  // The unsaved changes question (FILES-055): true when it asks first, `go` running after Save or Don't
  // save; false when nothing unsaved stands in the way.
  ask(go: () => void, closing?: boolean): boolean;
  // This file window's file, once its editor holds its text (FILES-051, FILES-053).
  lp(path: string): void;
  // The dialog for too many Playground windows, over this one, saying `text`
  // (FILES-050).
  tm(text: string): void;
  // A shared link or Reset: no file, nothing written (FILES-056).
  close(): void;
  // The editor's code changed.
  changed(): void;
};

// Mounted once a page; each Playground window then makes its own with its link.
export type PickerBundle = { mount(host: FilesHost): (link: PickerLink) => PickerFiles };
