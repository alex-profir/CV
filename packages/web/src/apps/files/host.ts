// What the `os` script lends Files' and the picker's bundles (012-files-app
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
  // The Terminal session's /tmp, counted in the space (FR-023).
  tmpBytes(): number;
  // Every spec's text, fetched once from `data-spec-text`.
  specText(): Promise<Readonly<Record<string, string>>>;
  mac: boolean;
  // The CV and the site's data, for the site's own files (research R9).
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
