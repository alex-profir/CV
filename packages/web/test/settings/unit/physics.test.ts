// The moving wallpaper's physics (012-settings contracts/wallpaper.md The
// physics, SC-005): an hour of simulated play at random frame times, with
// pointers pushing from every side and corner, keeps the pair mirrored,
// apart, on screen and under the speed cap after every step; a push moves
// both balls; idle, they drift and never stop, and speed changes only as the
// water's damping allows; a resize keeps it all.
import { describe, expect, test } from 'vitest';
import { balls, CONSTANTS, create, kept, resize, settle, START, step } from '../../../src/wallpaper/physics.ts';
import type { Body, Pointer, World } from '../../../src/wallpaper/physics.ts';

// A seeded random source, so a failure can be run again.
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

const shorter = (world: World) => Math.min(world.width, world.height);
const fromCentre = (body: Body) => Math.hypot(body.p.x - body.world.width / 2, body.p.y - body.world.height / 2);

// What breaks the spec's rules now, given where a was before a step of `dt`.
function broken(body: Body, before: { x: number; y: number }, dt: number): string[] {
  const { a, b } = balls(body);
  const { width, height } = body.world;
  const S = shorter(body.world);
  const faults: string[] = [];
  if (Math.abs(a.x + b.x - width) > 1 || Math.abs(a.y + b.y - height) > 1) faults.push('not mirrored');
  for (const ball of [a, b]) if (ball.x < 0 || ball.x > width || ball.y < 0 || ball.y > height) faults.push('off screen');
  if (fromCentre(body) < 0.1 * S) faults.push('inside the keep-out zone');
  if (dt > 0 && Math.hypot(a.x - before.x, a.y - before.y) / dt >= 0.25 * S) faults.push('over a quarter of the shorter side per second');
  return faults;
}

describe('012-settings-FR-031 012-settings-FR-033 012-settings-FR-035 012-settings-FR-036: an hour of play keeps the pair mirrored, apart, on screen and slow', () => {
  test.each([
    ['a desktop', { width: 1440, height: 900 }],
    ['a phone', { width: 390, height: 844 }],
  ])('on %s, with pointers pushing from the four sides and the corners, no step breaks a rule', (_, world) => {
    const next = random(12);
    const body = create(world, START, 3);
    const S = shorter(world);
    const faults = new Map<string, number>();
    let seconds = 0;
    while (seconds < 3600) {
      const dt = next() * CONSTANTS.maxStep;
      seconds += dt;
      // Every 4 s a new push: none, one pointer chasing a ball from a side
      // or a corner, or one on each ball.
      const phase = Math.floor(seconds / 4) % 12;
      const { a, b } = balls(body);
      const pointers: Pointer[] = [];
      if (phase < 8) {
        const [dx, dy] = DIRECTIONS[phase]!;
        const target = phase % 2 === 0 ? a : b;
        pointers.push({ id: 1, x: target.x + dx * 0.08 * S, y: target.y + dy * 0.08 * S });
      } else if (phase < 10) {
        pointers.push({ id: 1, x: a.x - 0.05 * S, y: a.y }, { id: 2, x: b.x, y: b.y + 0.05 * S });
      }
      const before = { ...a };
      step(body, { pointers }, dt);
      for (const fault of broken(body, before, dt)) faults.set(fault, (faults.get(fault) ?? 0) + 1);
    }
    expect(Object.fromEntries(faults)).toEqual({});
  });
});

describe('012-settings-FR-031: a push on one ball moves both, mirrored', () => {
  test('a pointer left of ball a pushes it right and b left by the same amount; one above pushes a down and b up', () => {
    const world = { width: 1440, height: 900 };
    for (const [offset, axis] of [
      [{ x: -40, y: 0 }, 'x'],
      [{ x: 0, y: -40 }, 'y'],
    ] as const) {
      const body = create(world);
      const startA = balls(body).a;
      const startB = balls(body).b;
      for (let at = 0; at < 60; at += 1) {
        const { a } = balls(body);
        step(body, { pointers: [{ id: 1, x: a.x + offset.x, y: a.y + offset.y }] }, 1 / 60);
      }
      const { a, b } = balls(body);
      const movedA = a[axis] - startA[axis];
      const movedB = b[axis] - startB[axis];
      expect(movedA, axis).toBeGreaterThan(5);
      expect(movedB, axis).toBeCloseTo(-movedA, 9);
    }
  });
});

describe('012-settings-FR-033: idle, the balls drift and never stop, their speed changing only as the damping allows', () => {
  test('ten seconds with no pointer: never at rest after the first step, and no step changes the speed by more than the water lets it', () => {
    const world = { width: 1440, height: 900 };
    const body = create(world, START, 11);
    const S = shorter(world);
    const next = random(5);
    // The most the asked-for velocity can be without a pointer: the drift's
    // three sines at their peaks, on both axes.
    const asked = ((CONSTANTS.drift * S * 2) / 2.2) * Math.SQRT2;
    const faults: string[] = [];
    let seconds = 0;
    while (seconds < 10) {
      const dt = next() * CONSTANTS.maxStep;
      seconds += dt;
      const speed = Math.hypot(body.v.x, body.v.y);
      step(body, { pointers: [] }, dt);
      const now = Math.hypot(body.v.x, body.v.y);
      if (now === 0) faults.push(`at rest at ${seconds.toFixed(2)} s`);
      const { width, height } = world;
      const ox = Math.abs(body.p.x - width / 2);
      const oy = Math.abs(body.p.y - height / 2);
      const touching = ox >= width / 2 - CONSTANTS.margin * S - 1e-9 || oy >= height / 2 - CONSTANTS.margin * S - 1e-9 || fromCentre(body) <= CONSTANTS.keepOut * S + 1e-9;
      const allowed = (1 - Math.exp(-dt / CONSTANTS.tau)) * (asked + speed) + 1e-9;
      if (!touching && Math.abs(now - speed) > allowed) faults.push(`speed ${speed.toFixed(2)} to ${now.toFixed(2)} in ${dt.toFixed(3)} s`);
    }
    expect(faults).toEqual([]);
  });

  test('a late frame is a step of at most 50 ms, not a jump', () => {
    const world = { width: 1440, height: 900 };
    const late = create(world, START, 2);
    const capped = create(world, START, 2);
    step(late, { pointers: [] }, 3);
    step(capped, { pointers: [] }, 0.05);
    expect(balls(late)).toEqual(balls(capped));
  });
});

describe('012-settings-FR-037: a resize or rotation keeps the mirror and the zone, scaled, on screen', () => {
  test('from a desktop to a phone held upright and back, each place scales with the screen and nothing ends off it', () => {
    const body = create({ width: 1440, height: 900 }, START, 4);
    for (let at = 0; at < 600; at += 1) step(body, { pointers: [] }, 1 / 60);
    const share = { x: body.p.x / 1440, y: body.p.y / 900 };
    for (const world of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 1440, height: 900 },
    ]) {
      resize(body, world);
      expect(broken(body, body.p, 0), `${world.width}x${world.height}`).toEqual([]);
    }
    expect({ x: body.p.x / 1440, y: body.p.y / 900 }).toEqual({ x: expect.closeTo(share.x, 2), y: expect.closeTo(share.y, 2) });
  });
});

describe('012-settings-FR-032 012-settings-FR-033 012-settings-FR-042: turned off, the balls ease to a halt and start again from there', () => {
  test.each([
    // At the cap a halt travels about 63 px, so each starts close enough to reach the zone or the wall.
    ['into the keep-out zone', { x: 0.4, y: 0.5 }, [1, 0]],
    ['into the left wall', { x: 0.06, y: 0.3 }, [-1, 0]],
  ])('from the speed cap %s: under 0.002 shorter sides per second within 2 s, never faster, mirrored, apart and on screen', (_, from, [dx, dy]) => {
    const world = { width: 1440, height: 900 };
    const S = shorter(world);
    const body = create(world, from);
    const length = Math.hypot(dx!, dy!);
    body.v = { x: (dx! / length) * CONSTANTS.speed * S, y: (dy! / length) * CONSTANTS.speed * S };
    const faults: string[] = [];
    let before = { ...body.p };
    let speed = Math.hypot(body.v.x, body.v.y);
    const seconds = settle(body, CONSTANTS, (now) => {
      faults.push(...broken(now, before, CONSTANTS.maxStep));
      const next = Math.hypot(now.v.x, now.v.y);
      if (next > speed + 1e-9) faults.push(`faster: ${speed} to ${next}`);
      speed = next;
      before = { ...now.p };
    });
    expect(faults).toEqual([]);
    expect(seconds).toBeLessThanOrEqual(2);
    expect(Math.hypot(body.v.x, body.v.y)).toBeLessThan(0.002 * S);
  });

  test('create(world, from) puts ball a exactly at from and ball b at its mirror', () => {
    const { a, b } = balls(create({ width: 1000, height: 800 }, { x: 0.25, y: 0.375 }));
    expect({ a, b }).toEqual({ a: { x: 250, y: 300 }, b: { x: 750, y: 500 } });
  });
});

describe('012-settings-FR-045: the balls carry on from the kept place, velocity and clock', () => {
  test('kept() gives back what create() took, the velocity in shorter sides per second, and the balls go on that way', () => {
    const body = create({ width: 1000, height: 800 }, { x: 0.25, y: 0.375 }, 132.5, { x: 0.1, y: -0.05 });
    expect(body.v).toEqual({ x: 80, y: -40 });
    expect(kept(body)).toEqual({ x: 0.25, y: 0.375, vx: 0.1, vy: -0.05, t: 132.5 });
    step(body, { pointers: [] }, 0.016);
    expect(body.p.x).toBeGreaterThan(250);
    expect(body.p.y).toBeLessThan(300);
    expect(body.t).toBeCloseTo(132.516, 9);
  });
});
