// Settings' bundle (012-settings research R1, contracts/settings-app.md The
// bundle): its one export, `mount`, fills the React shim from the `os`
// script's React, keeps what the shell lends and gives the window's
// component. Nothing here runs React before `mount`.
import { fillReact } from '../files/host-react.ts';
import type { SettingsHost, SettingsLayout, SettingsProps } from './host.ts';
import { setHost } from './lent.ts';
import { Settings } from './Settings.tsx';
import '../files/files.css';
import './settings.css';

export function mount(host: SettingsHost, layout: SettingsLayout): { Settings: (props: SettingsProps) => unknown } {
  fillReact(host.react, host.jsx);
  setHost(host, layout);
  return { Settings };
}
