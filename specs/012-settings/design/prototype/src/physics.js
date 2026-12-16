// The two balls (contracts/wallpaper.md, "The physics"). Pure: no DOM, no GPU.
// Ball a has position p; ball b is its mirror about the centre, b = 2c - a, so the two offsets from the
// centre always sum to zero. All lengths are CSS px; the constants are in shorter sides (S).
export const LIMITS = { speed: 0.25, keepOut: 0.1, drift: 0.05 }; // the spec's ceilings (FR-033, FR-035)

export const DEFAULTS = {
  speed: 0.2, // speed cap, S per second (ceiling 0.25)
  keepOut: 0.12, // keep-out radius, S (at least 0.10)
  drift: 0.035, // ambient drift, S per second (at most 0.05)
  restitution: 0.6, // walls
  tau: 1.6, // water damping time constant, s
  reach: 0.35, // pointer reach, S
  push: 0.2, // speed a pointer at touching distance gives, S per second
  lag: 0.35, // pointer low-pass, s
  margin: 0.06, // a ball's centre stays this far inside the screen, S
};

// The still wallpaper's start positions: the first glow at 18% 12%, the second opposite it.
export const START = { x: 0.18, y: 0.12 };

export function create(world) {
  return { world: { ...world }, p: { x: START.x * world.width, y: START.y * world.height }, v: { x: 0, y: 0 }, t: 0, pointers: new Map() };
}

export function resize(body, world) {
  body.p.x = (body.p.x / body.world.width) * world.width;
  body.p.y = (body.p.y / body.world.height) * world.height;
  body.world = { ...world };
}

export function reset(body) {
  body.p = { x: START.x * body.world.width, y: START.y * body.world.height };
  body.v = { x: 0, y: 0 };
  body.pointers.clear();
}

export const balls = (body) => ({ a: { ...body.p }, b: { x: body.world.width - body.p.x, y: body.world.height - body.p.y } });

// Smooth, bounded noise: a few sines with unrelated periods, so the drift never repeats visibly.
const noise = (t, k) => Math.sin(t * 0.37 + k) + 0.6 * Math.sin(t * 0.91 + 2.3 * k) + 0.4 * Math.sin(t * 1.73 + 5.1 * k);

export function step(body, input, dtRaw, c = DEFAULTS) {
  const dt = Math.min(Math.max(dtRaw, 0), 0.05);
  if (dt === 0) return;
  const { width, height } = body.world;
  const S = Math.min(width, height);
  const cx = width / 2;
  const cy = height / 2;
  body.t += dt;

  // Pointers follow the real ones through a low-pass, so a flick isn't a hit.
  const follow = 1 - Math.exp(-dt / c.lag);
  for (const real of input.pointers) {
    const mine = body.pointers.get(real.id) ?? { x: real.x, y: real.y };
    mine.x += (real.x - mine.x) * follow;
    mine.y += (real.y - mine.y) * follow;
    body.pointers.set(real.id, mine);
  }
  for (const id of [...body.pointers.keys()]) if (!input.pointers.some((p) => p.id === id)) body.pointers.delete(id);

  // Where the ball would like to go (ambient drift) and what pushes it (pointers), as velocities.
  let wx = (c.drift * S * noise(body.t, 1)) / 2.2;
  let wy = (c.drift * S * noise(body.t, 7)) / 2.2;
  const { a, b } = balls(body);
  for (const q of body.pointers.values()) {
    for (const [ball, sign] of [[a, 1], [b, -1]]) {
      const dx = ball.x - q.x;
      const dy = ball.y - q.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = c.reach * S;
      if (d >= reach) continue;
      const u = 1 - d / reach;
      const strength = c.push * S * u * u * (3 - 2 * u); // smooth to zero at the reach
      wx += sign * (dx / d) * strength;
      wy += sign * (dy / d) * strength;
    }
  }

  // Water: the velocity eases toward what it is asked for.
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

  // Walls: both balls stay on screen, so the offset from the centre is bounded on each axis.
  const m = c.margin * S;
  const maxX = width / 2 - m;
  const maxY = height / 2 - m;
  let ox = body.p.x - cx;
  let oy = body.p.y - cy;
  if (Math.abs(ox) > maxX) { ox = Math.sign(ox) * maxX; body.v.x = -body.v.x * c.restitution; }
  if (Math.abs(oy) > maxY) { oy = Math.sign(oy) * maxY; body.v.y = -body.v.y * c.restitution; }

  // Keep-out: the balls never meet in the middle, so the pair is never a single blob over the CV.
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
