// Visit counts run on the deployed site only: a copy served from the
// developer's machine loads nothing from `/_vercel/`, which only Vercel serves.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { OsState, ViewId } from '@cv/os-core';
import { openedViews } from '../src/os/os-state.ts';

type FakeScript = { src: string; defer: boolean; dataset: Record<string, string> };

// Loads the module with the page's address set, and returns the scripts it added.
async function visit(hostname: string): Promise<FakeScript[]> {
  const added: FakeScript[] = [];
  const window = {};
  vi.stubGlobal('window', window);
  vi.stubGlobal('location', { hostname });
  vi.stubGlobal('document', {
    head: { querySelector: () => null, appendChild: (script: FakeScript) => added.push(script) },
    createElement: (): FakeScript => ({ src: '', defer: false, dataset: {} }),
  });
  vi.resetModules();
  await import('../src/client/analytics.ts');
  return added;
}

describe('visit counts', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());

  test('the deployed site loads Vercel Web Analytics from its own address', async () => {
    const [script, ...rest] = await visit('alexprofir.dev');
    expect(rest).toEqual([]);
    expect(script?.src).toBe('/_vercel/insights/script.js');
  });

  test.each(['localhost', '127.0.0.1', '[::1]', 'cv.localhost'])('a copy served from %s loads nothing', async (hostname) => {
    expect(await visit(hostname)).toEqual([]);
  });
});

// Only the fields `openedViews` reads.
const desktop = (...views: ViewId[]) => ({ shell: 'desktop', windows: views.map((view) => ({ view })), mobile: { open: null } }) as unknown as OsState;
const mobile = (open: ViewId | null) => ({ shell: 'mobile', windows: [{ view: 'cv' }], mobile: { open } }) as unknown as OsState;

describe('app opens', () => {
  test('a window that was not there is an open; raising one, or the first render, is not', () => {
    expect(openedViews(desktop('cv'), desktop('terminal', 'cv'))).toEqual(['terminal']);
    expect(openedViews(desktop('terminal', 'cv'), desktop('cv', 'terminal'))).toEqual([]);
    expect(openedViews(null, desktop('cv'))).toEqual([]);
  });

  test('on mobile the view that becomes the open one is an open, going home is not', () => {
    expect(openedViews(mobile(null), mobile('playground'))).toEqual(['playground']);
    expect(openedViews(mobile('playground'), mobile(null))).toEqual([]);
    expect(openedViews(mobile('cv'), mobile('cv'))).toEqual([]);
  });
});
