// Settings' content in the `os` script (012-settings research R1, R13,
// contracts/settings-app.md The bundle): on first render it loads Settings'
// bundle through Files' loader, which mounts it once a page with the os
// script's React and what the shell lends it, and renders its `Settings`.
// Nothing of Settings loads before. A failed load shows D18 with Try again;
// the settings already applied stay applied, as they are the root's
// attributes.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppProps } from '../index.ts';
import { siteText } from '../../site-text.ts';
import { loadBundle } from '../files/loader.tsx';
import { subscribeOsState } from '../../os/os-state.ts';
import { keptWindows } from '../../os/session.ts';
import type { SettingsLayout, SettingsProps } from './host.ts';

type Mounted = { Settings: (props: SettingsProps) => ReactNode };

let mounted: Mounted | null = null;

export function SettingsLoader(props: AppProps) {
  const [ready, setReady] = useState<Mounted | null>(mounted);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (ready !== null || failed) return undefined;
    let live = true;
    loadBundle<Mounted>('settings', props, { windows: keptWindows, follow: subscribeOsState } satisfies SettingsLayout).then(
      (value) => {
        mounted = value;
        if (live) setReady(value);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [ready, failed, props]);
  if (failed)
    return (
      <div className="files settings">
        <div className="files-failed">
          <span aria-hidden="true">✕</span>
          <p>{siteText.settings.failed}</p>
          <button type="button" className="button" onClick={() => setFailed(false)}>
            {siteText.files.tryAgain}
          </button>
        </div>
      </div>
    );
  if (ready === null) return <div className="files settings" />;
  const { Settings } = ready;
  return <Settings shell={props.os.shell} exit={props.os.exit} />;
}
