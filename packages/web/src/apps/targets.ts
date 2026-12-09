// Where an app was asked to open (012-files-app research R11): `AppOs.open`
// with a target leaves it here for the app, which reads it when it shows and
// takes it once handled. One per view; a newer one replaces an older.
import type { OpenTarget } from '../files/kinds.ts';

export type SentTarget = { readonly target: OpenTarget; readonly id: number };

const sent = new Map<string, SentTarget>();
const listeners = new Set<() => void>();
let next = 1;

export function sendTarget(view: string, target: OpenTarget): void {
  sent.set(view, { target, id: next++ });
  for (const listener of [...listeners]) listener();
}

export const targetFor = (view: string): SentTarget | null => sent.get(view) ?? null;

// Takes the target once its app has handled it, unless a newer one came.
export function takeTarget(view: string, id: number): void {
  if (sent.get(view)?.id === id) sent.delete(view);
}

export function subscribeTargets(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
