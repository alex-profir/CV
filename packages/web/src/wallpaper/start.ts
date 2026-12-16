// The moving wallpaper's starter, in the `os` script (012-settings research
// R1, R9, contracts/wallpaper.md The host and the starter). Once the shell is
// ready it loads the wallpaper's bundle, and only when the switch is on,
// motion is not reduced, forced colors are off and the browser has WebGPU
// and an adapter (FR-042, FR-043); it decides again whenever one of those
// changes. The bundle's first frame matches the still glows, so
// `data-wallpaper-live` shows the canvas and hides them in one frame, and
// turning it off swaps back in one frame, with no fade (FR-046). The adapter
// is asked for once, whatever the switch, so a browser with none is marked
// unavailable before the visitor tries; that and a failure mark it for the
// visit (FR-040), which Settings shows as the reason. Turned off, the balls ease to a
// halt first and the still glows take their place there; with motion reduced
// they stop at once where they are; turned on again, they start from there
// (FR-032, FR-039, FR-042). The place is two custom properties on the root,
// which the inline script sets from the session before the first paint; the
// balls start from the session's place, velocity and clock, and the session
// keeps them when the page is left and when they stop (FR-045). It gives
// the check back: the shell calls it once a switch of shell has mounted the
// other shell's host, and the wallpaper moves there (FR-037).
import { reducedMotion } from '../os/motion.ts';
import { keepFrom, keepSession, keptSession } from '../os/session.ts';
import type { Kept, Vec2 } from './physics.ts';

type Handle = { drawn: Promise<void>; stop(): void; settle(): Promise<Vec2>; position(): Vec2; balls(): Kept };
type Bundle = { start(host: HTMLElement, options: { signal: AbortSignal; onLost(): void; kept?: Kept }): Promise<Handle | null> };

export function startWallpaper(): () => void {
  const root = document.documentElement;
  const forced = matchMedia('(forced-colors: active)');
  let running: { host: HTMLElement; stop(): void } | null = null;
  // Where the balls are kept: the session's, then where they last stopped;
  // the balls drawn now, if any; and a halt under way: the next start waits
  // for it, and reduced motion ends it at once.
  let balls: Kept | null = keptSession().balls;
  let live: Handle | null = null;
  keepFrom({ balls: () => live?.balls() ?? balls });
  let halting: Promise<unknown> = Promise.resolve();
  let hurry = () => {};
  const place = (where: Vec2, moving: Handle) => {
    balls = { ...where, vx: 0, vy: 0, t: moving.balls().t };
    live = null;
    for (const axis of ['x', 'y'] as const) root.style.setProperty(`--wallpaper-glow-${axis}`, `${where[axis] * 100}%`);
    keepSession();
  };
  const unavailable = () => {
    root.dataset['wallpaperAvailable'] = 'false';
    update();
  };
  const update = () => {
    const host = document.querySelector<HTMLElement>('#os .wallpaper');
    const wanted = host !== null && root.dataset['wallpaper'] === 'moving' && root.dataset['wallpaperAvailable'] !== 'false' && !reducedMotion() && !forced.matches && 'gpu' in navigator;
    if (running !== null && (!wanted || running.host !== host)) {
      running.stop();
      running = null;
    }
    if (reducedMotion()) hurry();
    if (!wanted || running !== null) return;
    const controller = new AbortController();
    let handle: Handle | null = null;
    // The glows come back and the canvas goes in the same frame.
    const swap = () => {
      delete host.dataset['wallpaperLive'];
      controller.abort();
    };
    running = {
      host,
      stop() {
        const moving = handle;
        if (moving === null || root.dataset['wallpaper'] === 'moving' || reducedMotion()) {
          if (moving !== null) place(moving.position(), moving);
          return swap();
        }
        // Turned off: the balls ease to a halt, and the glows show there.
        halting = new Promise((done) => {
          let end = (where = moving.position()) => {
            end = hurry = () => {};
            place(where, moving);
            swap();
            done(0);
          };
          hurry = () => end();
          void moving.settle().then((where) => end(where));
        });
      },
    };
    // A browser with WebGPU but no adapter for it loads nothing (FR-042).
    void halting
      .then(() => adapter)
      .then((found) => found ?? Promise.reject(new Error('no adapter')))
      .then(() => import(/* @vite-ignore */ document.getElementById('os')!.dataset['wallpaperBundle']!) as Promise<Bundle>)
      .then((bundle) => bundle.start(host, { signal: controller.signal, onLost: unavailable, ...(balls && { kept: balls }) }))
      .then((started) => {
        // Null after a stop asked for is no failure.
        if (started === null) return controller.signal.aborted || unavailable();
        handle = live = started;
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
