// A view's content, in a window or full screen: an app's own content, or
// About this site (os-shell data-model.md App declaration). An app's content gets
// the `os` handle (terminal contracts/shell.md): opening a view as the dock or the
// home screen does, and leaving as the close control or Home does. While
// the view shows its specs, its spec view takes the content's place (inspector
// research R3).
import { useMemo } from 'react';
import type { Dispatch } from 'react';
import type { Resume, SiteData } from '@cv/content';
import { viewOf } from '@cv/os-core';
import type { OsAction, ShellName, WindowId } from '@cv/os-core';
import type { App, AppOs } from '../apps/index.ts';
import { SpecView } from '../inspector/SpecView.tsx';
import { About } from './About.tsx';
import { sendTarget } from '../apps/targets.ts';
import { setOs } from '../apps/files/loader.tsx';
import { openFile } from '../apps/playground/instances.ts';

type ViewProps = { view: WindowId; apps: readonly App[]; resume: Resume; siteData: SiteData; shell: ShellName; mac: boolean; dispatch: Dispatch<OsAction>; onHome?: (() => void) | undefined; showingSpecs: boolean; name: string };

export function View({ view, apps, resume, siteData, shell, mac, dispatch, onHome, showingSpecs, name }: ViewProps) {
  // The bundles open apps through the handle last made (files contracts/files-app.md).
  const os: AppOs = useMemo(
    () =>
      setOs({
        shell,
        open: (opened, target) => {
          // A code file opens in its own window (FILES-012, FILES-050).
          if (target?.app == 'playground') return openFile(target.path, (id) => dispatch({ type: 'open', view: id }));
          // With a target the app shows itself, not its specs (files research R11).
          if (target !== undefined) {
            sendTarget(opened, target);
            dispatch({ type: 'showApp', view: opened });
          }
          dispatch(shell === 'desktop' ? { type: 'open', view: opened } : { type: 'mobileOpen', view: opened });
        },
        exit: () => (shell === 'desktop' ? dispatch({ type: 'close', view }) : onHome?.()),
      }),
    [shell, dispatch, onHome, view],
  );
  if (showingSpecs) return <SpecView view={view} name={name} siteData={siteData} dispatch={dispatch} />;
  if (view === 'about') return <About resume={resume} siteData={siteData} withShortcuts={shell === 'desktop'} mac={mac} />;
  const app = apps.find((candidate) => candidate.id === viewOf(view));
  if (app === undefined) return null;
  const Content = app.Content;
  return <Content resume={resume} siteData={siteData} os={os} window={view} />;
}
