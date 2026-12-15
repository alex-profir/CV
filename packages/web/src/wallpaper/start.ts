// The moving wallpaper's starter, in the `os` script (012-settings research
// R1, R9, contracts/wallpaper.md The host and the starter). Once the shell is
// ready it loads the wallpaper's bundle, and only when the switch is on,
// motion is not reduced, forced colors are off and the browser has WebGPU
// and an adapter (FR-042, FR-043); it decides again whenever one of those
// changes. The bundle's first frame matches the still glows, so
// `data-wallpaper-live` fades the canvas in over them and then hides them;
// turning it off fades back first. A failure marks the wallpaper unavailable for the visit
// (FR-040), which Settings shows as the reason.
import { durationMs } from '@cv/tokens';
import { reducedMotion } from '../os/motion.ts';

type Handle = { drawn: Promise<void>; stop(): void };
type Bundle = { start(host: HTMLElement, options: { signal: AbortSignal; onLost(): void }): Promise<Handle | null> };

export function startWallpaper(): void {
  const root = document.documentElement;
  const forced = matchMedia('(forced-colors: active)');
  let running: { host: HTMLElement; stop(): void } | null = null;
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
    if (!wanted || running !== null) return;
    const controller = new AbortController();
    running = {
      host,
      stop() {
        // The glows come back at once; the canvas fades over them, then goes.
        delete host.dataset['wallpaperLive'];
        setTimeout(() => controller.abort(), reducedMotion() ? 0 : durationMs('motion.duration.theme'));
      },
    };
    // A browser with WebGPU but no adapter for it loads nothing (FR-042).
    navigator.gpu
      .requestAdapter()
      .then((adapter) => adapter ?? Promise.reject(new Error('no adapter')))
      .then(() => import(/* @vite-ignore */ document.getElementById('os')!.dataset['wallpaperBundle']!) as Promise<Bundle>)
      .then((bundle) => bundle.start(host, { signal: controller.signal, onLost: unavailable }))
      .then((handle) => {
        // Null after a stop asked for is no failure.
        if (handle === null) return controller.signal.aborted || unavailable();
        void handle.drawn.then(() => controller.signal.aborted || (host.dataset['wallpaperLive'] = ''));
      }, unavailable);
  };
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['data-wallpaper', 'data-motion', 'data-shell'] });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', update);
  forced.addEventListener('change', update);
  addEventListener('resize', update);
  update();
}
