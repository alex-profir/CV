// The wallpaper's starter, in the `os` script (settings research R1, R9,
// settings contracts/wallpaper.md The host and the starter, Held still). Once the
// shell is ready it loads the wallpaper's bundle wherever the browser has
// WebGPU and an adapter and forced colors are off (SETTINGS-042, SETTINGS-043), whatever
// the switch and motion, as the still wallpaper is the same drawing held still
// (SETTINGS-032): the CSS glows show only until its first frame, which matches
// them, and `data-wallpaper-live` then shows the canvas and hides them in one
// frame, with no fade (SETTINGS-046). Turned off, the balls ease to a halt and are
// held there; with motion reduced they are held at once where they are; turned
// on again, they go on from there (SETTINGS-039, SETTINGS-042). Where they stop is written
// to two custom properties on the root, which the inline script sets from the
// session before the first paint and the CSS glows use, and to the session
// (SETTINGS-045). The adapter is asked for once, so a browser with none is marked
// unavailable before the visitor tries; that, a failed import and a lost
// device mark it for the visit (SETTINGS-040), which Settings shows as the reason,
// and bring the CSS glows back at the held place. It gives the check back: the
// shell calls it once a switch of shell has mounted the other shell's host,
// and the wallpaper moves there (SETTINGS-037).
import { reducedMotion } from '../os/motion.ts';
import { keepFrom, keepSession, keptSession } from '../os/session.ts';
import type { Kept, Vec2 } from './physics.ts';

type Handle = { drawn: Promise<void>; stop(): void; settle(): Promise<Vec2>; hold(): Vec2; move(): void; position(): Vec2; balls(): Kept };
type Bundle = { start(host: HTMLElement, options: { signal: AbortSignal; onLost(): void; kept?: Kept; held: boolean }): Promise<Handle | null> };

export function startWallpaper(): () => void {
  const root = document.documentElement;
  const forced = matchMedia('(forced-colors: active)');
  let running: { host: HTMLElement; stop(): void; set(moving: boolean): void } | null = null;
  // Where the balls are kept: the session's, then where they last stopped;
  // and the balls drawn now, if any.
  let balls: Kept | null = keptSession().balls;
  let live: Handle | null = null;
  keepFrom({ balls: () => live?.balls() ?? balls });
  const place = (where: Vec2, drawn: Handle) => {
    balls = { ...where, vx: 0, vy: 0, t: drawn.balls().t };
    for (const axis of ['x', 'y'] as const) root.style.setProperty(`--wallpaper-glow-${axis}`, `${where[axis] * 100}%`);
    keepSession();
  };
  const unavailable = () => {
    root.dataset['wallpaperAvailable'] = 'false';
    update();
  };
  const update = () => {
    const host = document.querySelector<HTMLElement>('#os .wallpaper');
    const able = host !== null && root.dataset['wallpaperAvailable'] !== 'false' && !forced.matches && 'gpu' in navigator;
    const moving = root.dataset['wallpaper'] === 'moving' && !reducedMotion();
    if (running !== null && (!able || running.host !== host)) {
      running.stop();
      running = null;
    }
    if (!able) return;
    if (running !== null) return running.set(moving);
    const controller = new AbortController();
    let handle: Handle | null = null;
    // What the drawing does now, and what is wanted once it has started.
    let state: 'moving' | 'halting' | 'held' = moving ? 'moving' : 'held';
    let wanted = moving;
    const set = (next: boolean) => {
      wanted = next;
      const drawn = handle;
      if (drawn === null) return;
      if (next) {
        if (state !== 'moving') drawn.move();
        state = 'moving';
      } else if (reducedMotion()) {
        // At once, ending a halt under way where it is.
        if (state !== 'held') place(drawn.hold(), drawn);
        state = 'held';
      } else if (state === 'moving') {
        state = 'halting';
        void drawn.settle().then((where) => {
          if (state !== 'halting') return;
          state = 'held';
          place(where, drawn);
        });
      }
    };
    running = {
      host,
      set,
      // The drawing can't go on here: the glows come back at its place and
      // the canvas goes, in the same frame.
      stop() {
        if (handle !== null) place(handle.position(), handle);
        live = null;
        delete host.dataset['wallpaperLive'];
        controller.abort();
      },
    };
    // A browser with WebGPU but no adapter for it loads nothing (SETTINGS-042).
    void adapter!
      .then((found) => found ?? Promise.reject(new Error('no adapter')))
      .then(() => import(/* @vite-ignore */ document.getElementById('os')!.dataset['wallpaperBundle']!) as Promise<Bundle>)
      .then((bundle) => bundle.start(host, { signal: controller.signal, onLost: unavailable, held: state === 'held', ...(balls && { kept: balls }) }))
      .then((started) => {
        // Null after a stop asked for is no failure.
        if (started === null) return controller.signal.aborted || unavailable();
        handle = live = started;
        set(wanted);
        void started.drawn.then(() => controller.signal.aborted || (host.dataset['wallpaperLive'] = ''));
      }, unavailable);
  };
  const adapter = 'gpu' in navigator ? navigator.gpu.requestAdapter().catch(() => null) : null;
  void adapter?.then((found) => found ?? unavailable());
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['data-wallpaper', 'data-motion'] });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', update);
  forced.addEventListener('change', update);
  addEventListener('resize', update);
  update();
  return update;
}
