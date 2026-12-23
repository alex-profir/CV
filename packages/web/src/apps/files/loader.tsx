// Files' content in the `os` script (files research R1,
// files contracts/files-app.md The bundle): on first render it adds the bundle's
// style sheet named in `#os`'s `data-files-style`, imports the bundle named in
// `data-files`, mounts it once per page with the os script's React and what
// the shell lends it, and renders its `Files`. Nothing of Files loads before.
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ViewId } from '@cv/os-core';
import type { AppOs, AppProps } from '../index.ts';
import { subscribeTargets, takeTarget, targetFor } from '../targets.ts';
import { announce } from '../../os/announce.ts';
import { siteText } from '../../site-text.ts';
import { pageFiles } from '../../files/page.ts';
import { session } from '../terminal/session.ts';
import type { OpenTarget } from '../../files/kinds.ts';
import type { FilesBundle, FilesController, FilesHost, FilesProps } from './host.ts';

type Mounted = ReturnType<FilesBundle['mount']>;

const osData = (name: string) => document.getElementById('os')?.dataset[name];

// Whether shortcut labels are a Mac's.
export function onMac(): boolean {
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform;
  return /mac/i.test(platform);
}

// The style sheet, added once and waited for, so Files never shows unstyled.
export function addStyle(href: string): Promise<void> {
  const existing = document.querySelector<HTMLLinkElement>(`link[data-files-style="${href}"]`);
  if (existing !== null) existing.remove();
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset['filesStyle'] = href;
    link.onload = () => resolve();
    link.onerror = () => reject(new Error(`Files' style sheet didn't load`));
    document.head.append(link);
  });
}

// The shell's handle as last rendered: the bundles open apps through it.
let currentOs: AppOs | null = null;
export const setOs = (os: AppOs): AppOs => (currentOs = os);
let mounted: Mounted | null = null;
const loads: Partial<Record<'files' | 'picker' | 'settings', Promise<unknown>>> = {};

// A bundle by its name on `#os` (`files` or `picker`, files research R1, R2, and
// Settings', settings research R13),
// imported, styled and mounted once a page with what the shell lends it and
// `more`; one `import()` serves both. A failed load is tried again at the
// next use.
export function loadBundle<T>(name: 'files' | 'picker' | 'settings', props: Pick<AppProps, 'resume' | 'siteData'>, more?: unknown): Promise<T> {
  const loading = (loads[name] ??= (async () => {
    const script = osData(name);
    const style = osData(`${name}Style`);
    if (script === undefined || style === undefined) throw new Error(`#os doesn't name the ${name} bundle`);
    const [bundle] = await Promise.all([import(/* @vite-ignore */ script) as Promise<{ mount(host: FilesHost, more?: unknown): unknown }>, addStyle(style)]);
    const store = pageFiles();
    // The Terminal's /tmp counts toward the visitor's space (FILES-023).
    store.configure({ tmpBytes: session.tmpBytes });
    return bundle.mount(
      {
        react: React,
        jsx: jsxRuntime,
        store,
        announce,
        open: (view: ViewId, target?: OpenTarget) => currentOs?.open(view as Parameters<AppOs['open']>[0], target),
        tmpBytes: session.tmpBytes,
        mac: onMac(),
        resume: props.resume,
        siteData: props.siteData,
      },
      more,
    );
  })());
  loading.catch(() => delete loads[name]);
  return loading as Promise<T>;
}

const load = (props: AppProps) => loadBundle<Mounted>('files', props).then((value) => (mounted = value));

// The menu's actions, once the bundle has loaded; before that Files isn't
// open and its menu isn't shown.
export const filesController = (): FilesController | null => mounted?.controller ?? null;

const FILES: ViewId = 'files';

export function FilesLoader(props: AppProps) {
  const [ready, setReady] = useState<Mounted | null>(mounted);
  // A failed load says so until Try again starts another (files contracts/files-app.md).
  const [failed, setFailed] = useState(false);
  const target = useSyncExternalStore(subscribeTargets, () => targetFor(FILES), () => null);
  useEffect(() => {
    if (ready !== null || failed) return undefined;
    let live = true;
    load(props).then(
      (value) => live && setReady(value),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [ready, failed, props]);
  if (failed)
    return (
      <div className="files">
        <div className="files-failed">
          <span aria-hidden="true">✕</span>
          <p>{siteText.files.failed}</p>
          <button type="button" className="button" onClick={() => setFailed(false)}>
            {siteText.files.tryAgain}
          </button>
        </div>
      </div>
    );
  if (ready === null) return <div className="files" />;
  const Files = ready.Files as (props: FilesProps) => React.ReactNode;
  return <Files shell={props.os.shell} target={target} takeTarget={(id) => takeTarget(FILES, id)} exit={props.os.exit} />;
}
