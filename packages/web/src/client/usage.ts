// Which apps get opened, as Vercel Web Analytics custom events: the app's id
// and nothing else. Nothing a visitor types, opens or names in an app is
// sent. The queue `window.va` is made by `analytics.ts` on the deployed site
// only, so a copy served from this machine counts nothing. This is the one
// call `track` makes, written out so the shell's script does not take the
// library with it (its gzip budget).
import { openedViews, osState, subscribeOsState } from '../os/os-state.ts';

type Queue = (command: 'event', event: { name: string; data: { app: string } }) => void;

let previous = osState();
subscribeOsState(() => {
  const next = osState();
  if (next === null) return;
  const queue = (window as { va?: Queue }).va;
  for (const app of openedViews(previous, next)) queue?.('event', { name: 'App opened', data: { app } });
  previous = next;
});
