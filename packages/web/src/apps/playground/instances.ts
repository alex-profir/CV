// Each Playground window's Playground (010-files-app plan.md "Playground
// instances"): the plain one, and one per file's window, made when the
// window first shows and dropped when it closes.
import { idOf } from '@cv/os-core';
import type { WindowId } from '@cv/os-core';
import { osState } from '../../os/os-state.ts';
import { createPlayground, plain } from './controller.ts';
import type { Playground } from './controller.ts';
import { fileWindow, pathOf, tooMany } from './windows.ts';

const instances = new Map<WindowId, Playground>();

export const of = (window: WindowId): Playground =>
  window === 'playground' ? plain : (instances.get(window) ?? instances.set(window, createPlayground(pathOf(window))).get(window)!);

export const drop = (window: WindowId) => instances.delete(window);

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
