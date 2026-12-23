// The wallpaper's bundle (settings research R1, R5, R9, R10,
// settings contracts/wallpaper.md The bundle, Held still), loaded by the starter
// wherever the wallpaper can be drawn. It puts one canvas, a quarter of the
// screen's size and scaled up by CSS, in the shell's host, and runs the
// physics into the renderer each frame: pointers anywhere on the page push the
// balls (a mouse whenever it moves, touch and pen while in contact), a hidden
// tab or a covering app pauses it, a resize rescales it, and while a theme
// change runs the balls take the root's interpolated glow colours frame by
// frame. Held still (off, or motion reduced), it draws the frame at the held
// place and stops, and draws again only for a resize or a theme change; moving
// again goes on from the held body, so the still wallpaper and the moving one
// are one drawing (SETTINGS-032, SETTINGS-039, SETTINGS-041). Where the browser can't bend what
// is behind the dock, it draws the glows bent under the dock as its lens
// would, moving or held, and nothing bent while a window is behind the dock
// or transparency is reduced (SETTINGS-083).
import { bendsContent } from '../os/lens.ts';
import { balls, calm, CONSTANTS, create, halted, kept, position, resize, step } from './physics.ts';
import type { Kept, Pointer, Vec2 } from './physics.ts';
import { startRenderer } from './renderer.ts';
import type { Colour, RendererOptions } from './renderer.ts';

const SCALE = 4;
const GLOWS = ['--token-color-wallpaper-glow', '--token-color-wallpaper-glow-second'];
const NO_LENS = [0, 0, 0, 0] as const;

export type Handle = {
  // Settles once the first frame is drawn, which matches the still wallpaper.
  drawn: Promise<void>;
  stop(): void;
  // Eases the balls to a halt, no drift and no push, and settles with where
  // ball a stopped, as fractions of the screen; they are held there (SETTINGS-042).
  settle(): Promise<Vec2>;
  // Holds the balls at once where they are (SETTINGS-039) and gives the place.
  hold(): Vec2;
  // Moves again from where the balls are held; the first frame is the held one.
  move(): void;
  // Where ball a is now, as fractions of the screen (SETTINGS-039).
  position(): Vec2;
  // The place, velocity and clock, for the session (SETTINGS-045).
  balls(): Kept;
};

export type StartOptions = {
  signal: AbortSignal;
  // Called when the device is lost: the wallpaper is unavailable.
  onLost(): void;
  // Where ball a starts, as fractions of the screen, how fast it moves and
  // the drift's clock: the still glows' place, or the session's (SETTINGS-045).
  kept?: Kept;
  // Starts held still: off, or motion reduced (settings contracts/wallpaper.md Held still).
  held?: boolean;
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
  const from = options.kept;
  const body = create(screen(), from, from?.t, from && { x: from.vx, y: from.vy });
  // While halting: the seconds so far and what to tell when it's over.
  let halt: { seconds: number; done(where: Vec2): void } | null = null;
  // Held: the balls stay where they are until moved again.
  let still = options.held === true;
  const finish = () => {
    still = true;
    body.v = { x: 0, y: 0 };
    const asked = halt;
    halt = null;
    asked?.done(position(body));
  };
  const pointers = new Map<number, Pointer>();
  const canvas = document.createElement('canvas');
  // Whole CSS px, so the canvas is exactly ceil(w / 4) × ceil(h / 4) pixels
  // and x, y and the radius all scale by 1/4; the host clips the overhang.
  const fit = () => Object.assign(canvas.style, { width: `${Math.ceil(innerWidth / SCALE)}px`, height: `${Math.ceil(innerHeight / SCALE)}px`, transform: `scale(${SCALE})`, transformOrigin: '0 0' });
  fit();
  host.append(canvas);

  let colours: [Colour, Colour] = [colour(''), colour('')];
  const readColours = () => {
    const style = getComputedStyle(root);
    colours = GLOWS.map((name) => colour(style.getPropertyValue(name))) as [Colour, Colour];
  };
  readColours();
  let changing = 0;
  // A change of `data-palette`, read in the next frame: an instant change,
  // under reduced motion, runs no transition.
  let recolour = false;
  let drew: () => void = () => undefined;
  const drawn = new Promise<void>((resolve) => (drew = resolve));

  // The dock's lens, drawn here only where the browser can't bend content
  // and this shell has a dock (SETTINGS-083).
  const desktop = bendsContent() ? null : host.closest('.desktop');
  const dock = desktop?.querySelector<HTMLElement>('.dock') ?? null;
  const solid = matchMedia('(prefers-reduced-transparency: reduce)');
  // The dock's box and its lens in the canvas's pixels, or nothing bent: no
  // dock, transparency reduced, or a window behind the dock, which the bend
  // must never be drawn over.
  const lens = (): [readonly number[], readonly number[]] => {
    if (dock === null || solid.matches || root.dataset['transparency'] === 'solid') return [NO_LENS, NO_LENS];
    const box = dock.getBoundingClientRect();
    const behind = [...desktop!.querySelectorAll('.window')].some((window) => {
      const area = window.getBoundingClientRect();
      return area.width > 0 && area.right > box.left && area.left < box.right && area.bottom > box.top && area.top < box.bottom;
    });
    if (box.width === 0 || behind) return [NO_LENS, NO_LENS];
    const origin = host.getBoundingClientRect();
    const style = getComputedStyle(root);
    const token = (name: string) => parseFloat(style.getPropertyValue(`--token-${name}`));
    const k = 1 / SCALE;
    return [
      [(box.x - origin.x) * k, (box.y - origin.y) * k, box.width * k, box.height * k],
      [token('radius-dock') * k, token('size-dock-bevel') * k, token('size-dock-lens') * k, token('scale-dock-fringe')],
    ];
  };

  const renderer = await startRenderer(canvas, {
    ...(options.init === undefined ? {} : { init: options.init }),
    tick(seconds) {
      if (changing > 0 || recolour) readColours();
      recolour = false;
      if (halt !== null) {
        calm(body, seconds);
        halt.seconds += seconds;
        if (halted(body) || halt.seconds >= CONSTANTS.within) finish();
      } else if (!still) step(body, { pointers: [...pointers.values()] }, seconds);
      const { a, b } = balls(body);
      const k = 1 / SCALE;
      const glow = parseFloat(getComputedStyle(root).getPropertyValue('--token-size-wallpaper-glow'));
      renderer!.setBalls([a.x * k, a.y * k], [b.x * k, b.y * k], glow * k);
      renderer!.setColours(...colours);
      const [box, glass] = lens();
      renderer!.setLens(box, glass);
      requestAnimationFrame(() => drew());
      // Held, with no halt and no theme change running, this frame is the last.
      return !still || halt !== null || changing > 0;
    },
  });
  if (renderer === null || options.signal.aborted) {
    renderer?.stop();
    canvas.remove();
    return null;
  }
  // A lost device draws no more: a halt asked for is over where it is.
  renderer.onLost(() => {
    finish();
    options.onLost();
  });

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
    renderer.wake();
  });
  // A theme change: the glows' colours read each frame while it runs.
  const glowChange = (event: Event) => GLOWS.includes((event as TransitionEvent).propertyName) && event.target === root;
  on(root, 'transitionrun', (event) => {
    if (!glowChange(event)) return;
    changing += 1;
    renderer.wake();
  });
  for (const type of ['transitionend', 'transitioncancel'])
    on(root, type, (event) => {
      if (!glowChange(event)) return;
      changing = Math.max(0, changing - 1);
      readColours();
      renderer.wake();
    });
  const palette = new MutationObserver(() => {
    recolour = true;
    renderer.wake();
  });
  palette.observe(root, { attributes: true, attributeFilter: ['data-palette'] });
  // Held, the lens is drawn again when the dock's size, a window's place or
  // the transparency changes.
  const again = () => renderer.wake();
  const sized = new ResizeObserver(again);
  const moved = new MutationObserver((records) => records.some((record) => (record.target as Element).matches('.window, .desktop-area')) && again());
  const transparency = new MutationObserver(again);
  if (dock !== null) {
    sized.observe(dock);
    moved.observe(desktop!, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    transparency.observe(root, { attributes: true, attributeFilter: ['data-transparency'] });
    on(solid, 'change', again);
  }
  // Paused while the tab is hidden or a phone's app covers the wallpaper.
  const shell = host.closest('.mobile');
  const paused = () => document.hidden || shell?.hasAttribute('data-covered') === true;
  const follow = () => {
    if (!paused()) return renderer.resume();
    renderer.pause();
    // Nothing moves while paused, so a halt asked for is over where it is.
    if (halt !== null) finish();
  };
  on(document, 'visibilitychange', follow);
  const covered = new MutationObserver(follow);
  if (shell !== null) covered.observe(shell, { attributes: true, attributeFilter: ['data-covered'] });
  follow();

  const stop = () => {
    finish();
    listening.abort();
    palette.disconnect();
    sized.disconnect();
    moved.disconnect();
    transparency.disconnect();
    covered.disconnect();
    renderer.stop();
    canvas.remove();
  };
  options.signal.addEventListener('abort', stop, { once: true });
  const settle = () =>
    new Promise<Vec2>((done) => {
      const before = halt;
      halt = {
        seconds: before?.seconds ?? 0,
        done(where) {
          before?.done(where);
          done(where);
        },
      };
      if (still || paused()) finish();
    });
  const hold = () => {
    finish();
    return position(body);
  };
  const move = () => {
    if (halt !== null) finish();
    still = false;
    renderer.wake();
  };
  return { drawn, stop, settle, hold, move, position: () => position(body), balls: () => kept(body) };
}
