// The moving wallpaper's bundle (012-settings research R1, R5, R9, R10,
// contracts/wallpaper.md The bundle), loaded by the starter only when the
// wallpaper can move. It puts one canvas, a quarter of the screen's size and
// scaled up by CSS, in the shell's host, and runs the physics into the
// renderer each frame: pointers anywhere on the page push the balls (a mouse
// whenever it moves, touch and pen while in contact), a hidden tab or a
// covering app pauses it, a resize rescales it, and while a theme change runs
// the balls take the root's interpolated glow colours frame by frame.
import { balls, create, resize, step } from './physics.ts';
import type { Pointer } from './physics.ts';
import { startRenderer } from './renderer.ts';
import type { Colour, RendererOptions } from './renderer.ts';

const SCALE = 4;
const GLOWS = ['--token-color-wallpaper-glow', '--token-color-wallpaper-glow-second'];

export type Handle = {
  // Settles once the first frame is drawn, which matches the still wallpaper.
  drawn: Promise<void>;
  stop(): void;
};

export type StartOptions = {
  signal: AbortSignal;
  // Called when the device is lost: the wallpaper is unavailable.
  onLost(): void;
  // vgpu's mock `init`, in a test.
  init?: RendererOptions['init'];
};

// A computed colour as straight-alpha channels from 0 to 1, in either form
// the browser gives an interpolated one.
export function colour(text: string): Colour {
  const n = (text.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const [r = 0, g = 0, b = 0, a = 1] = n;
  // `rgb()` and `rgba()` count to 255; `color(srgb …)` to 1.
  return text.startsWith('rgb') ? [r / 255, g / 255, b / 255, a] : [r, g, b, a];
}

// Starts the wallpaper in `host`, or gives null when it can't be drawn.
export async function start(host: HTMLElement, options: StartOptions): Promise<Handle | null> {
  const root = document.documentElement;
  const screen = () => ({ width: innerWidth, height: innerHeight });
  const body = create(screen());
  const pointers = new Map<number, Pointer>();
  const canvas = document.createElement('canvas');
  const fit = () => Object.assign(canvas.style, { width: `${innerWidth / SCALE}px`, height: `${innerHeight / SCALE}px`, transform: `scale(${SCALE})`, transformOrigin: '0 0' });
  fit();
  host.append(canvas);

  let colours: [Colour, Colour] = [colour(''), colour('')];
  const readColours = () => {
    const style = getComputedStyle(root);
    colours = GLOWS.map((name) => colour(style.getPropertyValue(name))) as [Colour, Colour];
  };
  readColours();
  let changing = 0;
  let drew: () => void = () => undefined;
  const drawn = new Promise<void>((resolve) => (drew = resolve));

  const renderer = await startRenderer(canvas, {
    ...(options.init === undefined ? {} : { init: options.init }),
    tick(seconds) {
      if (changing > 0) readColours();
      step(body, { pointers: [...pointers.values()] }, seconds);
      const { a, b } = balls(body);
      const k = renderer!.size()[0] / innerWidth;
      const glow = parseFloat(getComputedStyle(root).getPropertyValue('--token-size-wallpaper-glow'));
      renderer!.setBalls([a.x * k, a.y * k], [b.x * k, b.y * k], glow * k);
      renderer!.setColours(...colours);
      requestAnimationFrame(() => drew());
    },
  });
  if (renderer === null || options.signal.aborted) {
    renderer?.stop();
    canvas.remove();
    return null;
  }
  renderer.onLost(options.onLost);

  const listening = new AbortController();
  const on = (target: EventTarget, type: string, listener: (event: Event) => void) => target.addEventListener(type, listener, { passive: true, signal: listening.signal });
  const track = (event: Event) => {
    const { pointerId, pointerType, buttons, clientX, clientY } = event as PointerEvent;
    if (pointerType !== 'mouse' && buttons === 0) return;
    pointers.set(pointerId, { id: pointerId, x: clientX, y: clientY });
  };
  on(window, 'pointermove', track);
  on(window, 'pointerdown', track);
  for (const type of ['pointerup', 'pointercancel']) on(window, type, (event) => void pointers.delete((event as PointerEvent).pointerId));
  on(root, 'pointerleave', () => pointers.clear());
  on(window, 'resize', () => {
    fit();
    resize(body, screen());
  });
  // A theme change: the glows' colours read each frame while it runs.
  const glowChange = (event: Event) => GLOWS.includes((event as TransitionEvent).propertyName) && event.target === root;
  on(root, 'transitionrun', (event) => void (glowChange(event) && (changing += 1)));
  for (const type of ['transitionend', 'transitioncancel'])
    on(root, type, (event) => {
      if (!glowChange(event)) return;
      changing = Math.max(0, changing - 1);
      readColours();
    });
  // An instant change, under reduced motion, runs no transition.
  const palette = new MutationObserver(() => requestAnimationFrame(readColours));
  palette.observe(root, { attributes: true, attributeFilter: ['data-palette'] });
  // Paused while the tab is hidden or a phone's app covers the wallpaper.
  const shell = host.closest('.mobile');
  const paused = () => document.hidden || shell?.hasAttribute('data-covered') === true;
  const follow = () => (paused() ? renderer.pause() : renderer.resume());
  on(document, 'visibilitychange', follow);
  const covered = new MutationObserver(follow);
  if (shell !== null) covered.observe(shell, { attributes: true, attributeFilter: ['data-covered'] });
  follow();

  const stop = () => {
    listening.abort();
    palette.disconnect();
    covered.disconnect();
    renderer.stop();
    canvas.remove();
  };
  options.signal.addEventListener('abort', stop, { once: true });
  return { drawn, stop };
}
