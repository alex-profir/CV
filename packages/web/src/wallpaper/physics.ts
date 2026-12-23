// The moving wallpaper's two balls (settings contracts/wallpaper.md The
// physics, settings research R11), with the constants the owner signed
// (design/settings/review.md). Pure: no DOM, no GPU.
//
// Ball a has the position p; ball b is its mirror about the centre,
// b = centre * 2 - a, so the two offsets always sum to zero (SETTINGS-031) and a
// push on either moves both. Lengths are CSS px; the constants are in
// shorter sides (S) of the screen.
export type Vec2 = { x: number; y: number };
export type World = { width: number; height: number };
export type Pointer = { id: number; x: number; y: number };
export type Input = { pointers: readonly Pointer[] };
export type Body = { world: World; p: Vec2; v: Vec2; t: number; pointers: Map<number, Vec2> };

export const CONSTANTS = {
  speed: 0.2, // speed cap, S per second (SETTINGS-033's ceiling is 0.25)
  keepOut: 0.12, // keep-out radius, S (SETTINGS-035: at least 0.10)
  drift: 0.035, // ambient drift, S per second (at most 0.05)
  restitution: 0.6, // walls and the keep-out zone (SETTINGS-036)
  tau: 1.6, // water damping's time constant, s
  reach: 0.35, // a pointer's reach, S
  push: 0.2, // the speed a pointer gives at touching distance, S per second
  lag: 0.35, // a pointer's low-pass, s
  margin: 0.06, // a ball's centre stays this far inside the screen, S
  maxStep: 0.05, // the longest step, s, so a late frame is not a jump
  // The halt when the movement is turned off (SETTINGS-042): the same water with
  // no drift and no push, its time constant shortened so the speed falls
  // from the cap to `rest` within `within` s (1.6 s would take 7.4 s).
  halt: 0.35, // s
  rest: 0.002, // S per second: halted below this
  within: 2, // s: the longest a halt takes
};

// The still wallpaper's first glow, `18% 12%`; the second is its mirror,
// `82% 88%` (SETTINGS-032).
export const START: Vec2 = { x: 0.18, y: 0.12 };

// The pair with ball a at `from`, as fractions of the screen: the still
// glows' place, where the balls last stopped, the session's or `START`
// (SETTINGS-032, SETTINGS-045). It moves at `velocity`, in shorter sides per second, so a
// screen of another size keeps the pace, with the drift's clock at `clock`.
export function create(world: World, from: Vec2 = START, clock = 0, velocity: Vec2 = { x: 0, y: 0 }): Body {
  const S = Math.min(world.width, world.height);
  return { world: { ...world }, p: { x: from.x * world.width, y: from.y * world.height }, v: { x: velocity.x * S, y: velocity.y * S }, t: clock, pointers: new Map() };
}

// Where ball a is, as fractions of the screen.
export const position = (body: Body): Vec2 => ({ x: body.p.x / body.world.width, y: body.p.y / body.world.height });

// What the session keeps (SETTINGS-045): the place, the velocity in shorter sides
// per second and the drift's clock, as `create` takes them back.
export type Kept = Vec2 & { vx: number; vy: number; t: number };
export function kept(body: Body): Kept {
  const S = Math.min(body.world.width, body.world.height);
  return { ...position(body), vx: body.v.x / S, vy: body.v.y / S, t: body.t };
}

// One step of the halt: the water's damping, no drift and no pointers (SETTINGS-042).
export function calm(body: Body, seconds: number, c = CONSTANTS): void {
  step(body, { pointers: [] }, seconds, { ...c, drift: 0, tau: c.halt });
}

export const halted = (body: Body, c = CONSTANTS): boolean => Math.hypot(body.v.x, body.v.y) < c.rest * Math.min(body.world.width, body.world.height);

// Brings the pair to a halt at once, in the longest steps, calling `each`
// after every one; gives the seconds of simulated time it took.
export function settle(body: Body, c = CONSTANTS, each: (body: Body) => void = () => undefined): number {
  let seconds = 0;
  while (!halted(body, c) && seconds < c.within) {
    calm(body, c.maxStep, c);
    seconds += c.maxStep;
    each(body);
  }
  return seconds;
}

// The pair rescaled to a new screen, keeping its mirror and its zone (SETTINGS-037).
export function resize(body: Body, world: World): void {
  body.p.x = (body.p.x / body.world.width) * world.width;
  body.p.y = (body.p.y / body.world.height) * world.height;
  body.world = { ...world };
  step(body, { pointers: [] }, 0);
}

export const balls = (body: Body): { a: Vec2; b: Vec2 } => ({ a: { ...body.p }, b: { x: body.world.width - body.p.x, y: body.world.height - body.p.y } });

// Smooth, bounded noise of three sines with unrelated periods, so the
// drift never stops and never visibly repeats (SETTINGS-033).
const noise = (t: number, k: number) => Math.sin(t * 0.37 + k) + 0.6 * Math.sin(t * 0.91 + 2.3 * k) + 0.4 * Math.sin(t * 1.73 + 5.1 * k);

export function step(body: Body, input: Input, seconds: number, c = CONSTANTS): void {
  const dt = Math.min(Math.max(seconds, 0), c.maxStep);
  const { width, height } = body.world;
  const S = Math.min(width, height);
  const cx = width / 2;
  const cy = height / 2;
  if (dt > 0) {
    body.t += dt;
    // Pointers are followed through a low-pass, so a flick isn't a hit (SETTINGS-034).
    const follow = 1 - Math.exp(-dt / c.lag);
    for (const real of input.pointers) {
      const mine = body.pointers.get(real.id) ?? { x: real.x, y: real.y };
      mine.x += (real.x - mine.x) * follow;
      mine.y += (real.y - mine.y) * follow;
      body.pointers.set(real.id, mine);
    }
    for (const id of [...body.pointers.keys()]) if (!input.pointers.some((pointer) => pointer.id === id)) body.pointers.delete(id);

    // What the ball is asked for: the drift, and each pointer's push on
    // either ball, the push on b turned to a's by the mirror.
    let wx = (c.drift * S * noise(body.t, 1)) / 2.2;
    let wy = (c.drift * S * noise(body.t, 7)) / 2.2;
    const { a, b } = balls(body);
    const reach = c.reach * S;
    for (const q of body.pointers.values()) {
      for (const [ball, sign] of [
        [a, 1],
        [b, -1],
      ] as const) {
        const dx = ball.x - q.x;
        const dy = ball.y - q.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d >= reach) continue;
        const u = 1 - d / reach;
        const strength = c.push * S * u * u * (3 - 2 * u);
        wx += sign * (dx / d) * strength;
        wy += sign * (dy / d) * strength;
      }
    }

    // Water: the velocity eases toward what is asked, under the cap.
    const ease = 1 - Math.exp(-dt / c.tau);
    body.v.x += (wx - body.v.x) * ease;
    body.v.y += (wy - body.v.y) * ease;
    const cap = c.speed * S;
    const speed = Math.hypot(body.v.x, body.v.y);
    if (speed > cap) {
      body.v.x *= cap / speed;
      body.v.y *= cap / speed;
    }
    body.p.x += body.v.x * dt;
    body.p.y += body.v.y * dt;
  }

  // Walls: both balls stay on screen, so a's offset is bounded on each axis
  // and b, its mirror, bounces at the opposite edge at once (SETTINGS-036).
  const m = c.margin * S;
  const maxX = width / 2 - m;
  const maxY = height / 2 - m;
  let ox = body.p.x - cx;
  let oy = body.p.y - cy;
  if (Math.abs(ox) > maxX) {
    ox = Math.sign(ox) * maxX;
    body.v.x = -body.v.x * c.restitution;
  }
  if (Math.abs(oy) > maxY) {
    oy = Math.sign(oy) * maxY;
    body.v.y = -body.v.y * c.restitution;
  }

  // Keep-out: a ball pushed toward the centre slides around the zone, so
  // the two never meet or cross (SETTINGS-035).
  const k = c.keepOut * S;
  const r = Math.hypot(ox, oy);
  if (r < k) {
    const nx = r > 1e-6 ? ox / r : 1;
    const ny = r > 1e-6 ? oy / r : 0;
    ox = nx * k;
    oy = ny * k;
    const inward = body.v.x * nx + body.v.y * ny;
    if (inward < 0) {
      body.v.x -= (1 + c.restitution) * inward * nx;
      body.v.y -= (1 + c.restitution) * inward * ny;
    }
  }
  body.p.x = cx + ox;
  body.p.y = cy + oy;
}
