// Visit counts run on the deployed site only: a copy served from the
// developer's machine loads nothing from `/_vercel/`, which only Vercel serves.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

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
