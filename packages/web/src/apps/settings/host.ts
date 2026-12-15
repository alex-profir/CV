// What Settings' bundle is given (012-settings contracts/settings-app.md The
// bundle). Types only: the loader and the bundle share them. The host is
// Files' (the loader is Files', widened): its React, announcer, files store,
// CV and site data.
import type { ReactNode } from 'react';
import type { FilesHost } from '../files/host.ts';

export type SettingsHost = FilesHost;

// The windows a reload would bring back, and a way to follow them, from the
// shell's state (FR-079): the kept layout is written when the page is left,
// so Data reads what will be kept rather than what was.
export type SettingsLayout = { windows(): number; follow(listener: () => void): () => void };

export type SettingsProps = { shell: 'desktop' | 'mobile'; exit: () => void };

export type SettingsBundle = {
  mount(host: SettingsHost, layout: SettingsLayout): { Settings: (props: SettingsProps) => ReactNode };
};
