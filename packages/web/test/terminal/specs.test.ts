// `specs` on the real build (TERM-013): every spec in `specs/`, read when the
// site is built, in file-name order with its link; one more spec in the
// repository shows with no change to the Terminal.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import type { Locator } from 'playwright';
import { siteData } from '@cv/content';
import { REPO_ROOT } from '../helpers/copy.ts';
import { serveShellFixture } from '../helpers/shell.ts';
import { openTerminalPage, runGroup } from '../helpers/terminal.ts';

vi.setConfig({ testTimeout: 300_000 });

// Every spec of `specs/`, in file-name order.
const specFiles = (root: string) =>
  fs
    .readdirSync(path.join(root, 'specs'))
    .filter((name) => name.endsWith('.md'))
    .sort();

const specLink = (file: string) => `${siteData.repository}/blob/main/specs/${file}`;

// The spec links `specs` shows, in order, with their names.
const specLinks = (group: Locator) =>
  group.locator('.run-output a[href*="/blob/main/specs/"]').evaluateAll((links) => links.map((link) => ({ href: link.getAttribute('href'), name: (link.textContent ?? '').trim() })));

describe('TERM-013: specs lists the repository’s specs, read when the site is built', () => {
  test('on the real build, every spec of specs/, in file-name order, each linked to its file', async () => {
    const page = await openTerminalPage('desktop');
    const links = await specLinks(await runGroup(page, 'specs'));
    const files = specFiles(REPO_ROOT);
    expect(files.length).toBeGreaterThanOrEqual(6);
    expect(links.map((link) => link.href)).toEqual(files.map(specLink));
    for (const [index, file] of files.entries()) {
      const title = /^# (.+)$/m.exec(fs.readFileSync(path.join(REPO_ROOT, 'specs', file), 'utf8'))![1];
      expect(links[index]!.name, file).toBe(title);
    }
  });

  test('a build of a copy with one more spec shows it, with no change to the Terminal', async () => {
    const file = 'zz-extra-fixture.md';
    const { url } = await serveShellFixture({
      edit: (root) => fs.writeFileSync(path.join(root, 'specs', file), '# An extra fixture spec\nprefix: EXTRA\n\n### EXTRA-001 One\nIt MUST be.\n'),
    });
    const page = await openTerminalPage('desktop', { url });
    const links = await specLinks(await runGroup(page, 'specs'));
    expect(links.map((link) => link.href)).toEqual([...specFiles(REPO_ROOT), file].map(specLink));
    expect(links.at(-1)!.name).toBe('An extra fixture spec');
  });
});
