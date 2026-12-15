// Opening a file in its Playground window (010-files-app FR-050, FR-051).
import { idOf } from '@cv/os-core';
import type { WindowId } from '@cv/os-core';
import { osState } from '../../os/os-state.ts';
import { of } from './controller.ts';
import { fileWindow, tooMany } from './windows.ts';

// Opens `path` in its window (FR-050, FR-051): the open one comes to the
// front; past 5 windows nothing opens, and D27 shows over the front
// Playground window.
export function openFile(path: string, open: (window: WindowId) => void): void {
  const text = tooMany(path);
  if (text === undefined) return open(fileWindow(path));
  const windows = osState()!.windows.filter((window) => window.view === 'playground');
  const front = windows.find((window) => !window.minimized);
  if (front === undefined) open(idOf(windows[0]!));
  void of(idOf(front ?? windows[0]!)).pi().then((files) => files.tm(text));
}
