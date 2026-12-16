// The one reading of the kept session (012-settings contracts/keeping.md The
// session): the balls' place, velocity and clock, and the layout, each part
// read alone, never throwing.
import { describe, expect, test } from 'vitest';
import { readSession } from '../../../src/settings/session.ts';

const NONE = { balls: null, layout: null };
const BALLS = { x: 0.25, y: 0.375, vx: 0.012, vy: -0.02, t: 132.5 };
const TERMINAL = { id: 'terminal', geometry: { x: 120, y: 40, width: 720, height: 460 }, minimized: false, maximized: null, specs: false };
const CV = { id: 'cv', geometry: { x: 0, y: 0, width: 1440, height: 800 }, minimized: false, maximized: { x: 200, y: 24, width: 880, height: 700 }, specs: true };
const LAYOUT = { shell: 'desktop', windows: [TERMINAL, CV], focused: 'terminal', open: null };
const record = (parts: Record<string, unknown>) => JSON.stringify({ format: 1, ...parts });

describe('012-settings-FR-078: a damaged or foreign session gives the first load, part by part', () => {
  test('nothing kept, damaged text, a non-object and another format give nothing', () => {
    expect(readSession(null)).toEqual(NONE);
    expect(readSession('{"format":1,"balls":{"x":0.2')).toEqual(NONE);
    expect(readSession('[{"format":1}]')).toEqual(NONE);
    expect(readSession('null')).toEqual(NONE);
    expect(readSession(JSON.stringify({ format: 2, balls: BALLS, layout: LAYOUT }))).toEqual(NONE);
  });

  test('a whole record reads back as kept', () => {
    expect(readSession(record({ balls: BALLS, layout: LAYOUT }))).toEqual({ balls: BALLS, layout: LAYOUT });
  });

  test('balls off the screen, over the speed ceiling or with no usable clock are dropped, and the layout stays', () => {
    for (const balls of [{ ...BALLS, x: 1.2 }, { ...BALLS, y: -0.1 }, { ...BALLS, vx: 0.3 }, { ...BALLS, vy: -0.26 }, { ...BALLS, t: -1 }, { ...BALLS, t: '5' }, { x: 0.2, y: 0.2 }, 'here'])
      expect(readSession(record({ balls, layout: LAYOUT })), JSON.stringify(balls)).toEqual({ balls: null, layout: LAYOUT });
  });

  test('a layout with the wrong shell, list, focus or open app is dropped whole, and the balls stay', () => {
    for (const layout of [{ ...LAYOUT, shell: 'tablet' }, { ...LAYOUT, windows: {} }, { ...LAYOUT, focused: 3 }, { ...LAYOUT, open: ['cv'] }, 'desktop'])
      expect(readSession(record({ balls: BALLS, layout })), JSON.stringify(layout)).toEqual({ balls: BALLS, layout: null });
  });

  test('a window with a damaged id, box or flag is dropped, and the others kept', () => {
    const broken = [
      null,
      { ...TERMINAL, id: 7 },
      { ...TERMINAL, id: '' },
      { ...TERMINAL, geometry: { x: 1, y: 1, width: 0, height: 300 } },
      { ...TERMINAL, geometry: { x: 1, y: 'top', width: 300, height: 300 } },
      { ...TERMINAL, maximized: { x: 0, y: 0, width: 300 } },
      { ...TERMINAL, minimized: 'yes' },
      { ...TERMINAL, specs: 1 },
    ];
    expect(readSession(record({ layout: { ...LAYOUT, windows: [...broken, CV] } }))).toEqual({ balls: null, layout: { ...LAYOUT, windows: [CV] } });
  });

  test('an empty layout, every window closed, is kept as empty', () => {
    expect(readSession(record({ layout: { shell: 'mobile', windows: [], focused: null, open: 'files' } }))).toEqual({ balls: null, layout: { shell: 'mobile', windows: [], focused: null, open: 'files' } });
  });
});
