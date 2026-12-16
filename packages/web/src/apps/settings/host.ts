// What Settings' bundle is given (012-settings contracts/settings-app.md The
// bundle). Types only: the loader and the bundle share them. The host is
// Files' (the loader is Files', widened): its React, announcer, files store,
// CV and site data.
import type { ReactNode } from 'react';
import type { FilesHost } from '../files/host.ts';

export type SettingsHost = FilesHost;

export type SettingsProps = { shell: 'desktop' | 'mobile'; exit: () => void };

export type SettingsBundle = {
  mount(host: SettingsHost): { Settings: (props: SettingsProps) => ReactNode };
};
