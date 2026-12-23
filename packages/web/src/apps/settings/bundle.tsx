// Settings' bundle (settings research R1, settings contracts/settings-app.md The
// bundle): its one export, `mount`, fills the React shim from the `os`
// script's React, keeps what the shell lends and gives the window's
// component. Nothing here runs React before `mount`.
import { fillReact } from '../files/host-react.ts';
import type { SettingsHost, SettingsProps } from './host.ts';
import { setHost } from './lent.ts';
import { Settings } from './Settings.tsx';
import '../files/files.css';
import './settings.css';

export function mount(host: SettingsHost): { Settings: (props: SettingsProps) => unknown } {
  fillReact(host.react, host.jsx);
  setHost(host);
  return { Settings };
}
