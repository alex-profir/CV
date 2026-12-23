// One requirement in a spec view (INSPECT-007, INSPECT-008, inspector contracts/inspector.md
// The spec view): its ID, its text with code and links as the spec writes them, its line in the
// spec, and its tests, or a note that none covers it yet.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { fill, siteText } from '../../src/site-text.ts';
import { copyBuild, inlineText, readView, requirementData, showSpecs, specViewSelector } from '../helpers/inspector.ts';
import type { InspectorView } from '../helpers/inspector.ts';
import { openShell } from '../helpers/shell.ts';
import { SHELL_PAGE } from '../helpers/terminal.ts';
import type { Inline, RequirementData } from '../../scripts/requirements/index.ts';

vi.setConfig({ testTimeout: 300_000 });

const VIEWS: readonly InspectorView[] = ['cv', 'terminal', 'about'];
const text = siteText.inspector;
// The planned requirement the fixture adds to the inspector's spec, after its
// last.
const ADDED = 'INSPECT-999';
const URL_TARGET = 'https://www.w3.org/WAI/';

const dataKey = (view: InspectorView) => (view === 'about' ? 'shell' : view);

// Every node of a kind in an Inline tree, in order.
function nodesOf<K extends Inline['kind']>(nodes: readonly Inline[], kind: K): Extract<Inline, { kind: K }>[] {
  return nodes.flatMap((node) => [...(node.kind === kind ? [node as Extract<Inline, { kind: K }>] : []), ...('children' in node ? nodesOf(node.children, kind) : [])]);
}

// What one requirement shows, beyond `readView`: what it starts with,
// its code spans, its in-text links and the tests label.
const readItems = (page: Page, view: InspectorView) =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll(`${selector} li.requirement`)].map((item) => {
        const body = item.querySelector('.requirement-text');
        return {
          id: item.getAttribute('data-id') ?? '',
          first: { className: item.firstElementChild?.className, text: item.firstElementChild?.textContent, hidden: item.firstElementChild?.getAttribute('aria-hidden') },
          code: [...(body?.querySelectorAll('code') ?? [])].map((code) => code.textContent ?? ''),
          links: [...(body?.querySelectorAll('a') ?? [])].map((link) => ({ text: (link.textContent ?? '').trim(), href: link.getAttribute('href'), label: link.getAttribute('aria-label') })),
          specLine: (item.querySelector('.spec-line')?.textContent ?? '').trim(),
          testsLabel: (item.querySelector('.tests-label')?.textContent ?? '').trim(),
          noTests: item.querySelector('.no-tests') === null ? null : { text: (item.querySelector('.no-tests')?.textContent ?? '').trim(), mark: item.querySelector('.no-tests svg[aria-hidden="true"]') !== null },
          testList: item.querySelector('ul.tests') !== null,
        };
      }),
    specViewSelector(view),
  );

function expectRequirementsAsData(data: RequirementData, view: InspectorView, groups: Awaited<ReturnType<typeof readView>>, items: Awaited<ReturnType<typeof readItems>>) {
  const ids = data.views[dataKey(view)]!;
  const requirements = groups.flatMap((group) => group.requirements);
  expect(requirements.map((requirement) => requirement.id), view).toEqual(ids);
  requirements.forEach((shown, index) => {
    const record = data.requirements[shown.id]!;
    const item = items[index]!;
    const where = `${view} ${record.id}`;
    expect(item.first, `${where}: its ID comes first, for everyone`).toEqual({ className: 'requirement-id', text: record.id, hidden: null });
    expect(shown.text, where).toBe(inlineText(record.text));
    expect(item.code, `${where}: code`).toEqual(nodesOf(record.text, 'code').map((node) => node.text));
    expect(item.specLine, where).toBe(fill(text.inTheSpec, { line: record.line }));
    if (record.tests.length === 0) {
      expect(item.testsLabel, where).toBe(text.tests);
      expect(item.noTests, where).toEqual({ text: text.noTests, mark: true });
      expect(item.testList, where).toBe(false);
    } else {
      expect(item.testsLabel, where).toBe(fill(text.testsCount, { n: record.tests.length }));
      expect(item.noTests, where).toBeNull();
      expect(
        shown.tests.map((test) => ({ name: test.name, place: test.place })),
        `${where}: tests`,
      ).toEqual(record.tests.map((test) => ({ name: test.name.replace(/\s+/g, ' ').trim() || text.unnamedTest, place: `${test.file}:${test.line}` })));
    }
    // A reference's link reads as the ID it names, with no other name.
    const refs = nodesOf(record.text, 'ref');
    const refLinks = item.links.filter((link) => refs.some((ref) => ref.id === link.text));
    expect(refLinks.length, `${where}: a link per reference`).toBe(refs.length);
    refs.forEach((ref, at) => {
      expect(refLinks[at], where).toMatchObject({ text: ref.id, label: null });
    });
  });
}

describe('INSPECT-007: each requirement shows its ID, its text and its line in the spec', () => {
  test('desktop: every requirement of the CV, Terminal and About views is the built data\'s, its ID first, its code spans and references as written', async () => {
    const data = requirementData();
    const page = await openShell(SHELL_PAGE.desktop);
    for (const view of VIEWS) {
      await showSpecs(page, view, 'desktop');
      expectRequirementsAsData(data, view, await readView(page, view), await readItems(page, view));
    }
    // The real views hold code spans and references to check.
    const all = Object.values(data.views).flatMap((ids) => ids.map((id) => data.requirements[id]!));
    expect(all.some((record) => nodesOf(record.text, 'code').length > 0)).toBe(true);
    expect(all.some((record) => nodesOf(record.text, 'ref').length > 0)).toBe(true);
  });

  test('mobile: the CV view\'s requirements are the built data\'s', async () => {
    const data = requirementData();
    const page = await openShell(SHELL_PAGE.mobile);
    await showSpecs(page, 'cv', 'mobile');
    expectRequirementsAsData(data, 'cv', await readView(page, 'cv'), await readItems(page, 'cv'));
  });
});

describe('INSPECT-008: each requirement lists the tests that cover it, or says none does', () => {
  test('a test whose title is built when it runs has no name in the data, and shows a stand-in, still linked to its line', async () => {
    const data = requirementData();
    const record = data.views.terminal!.map((id) => data.requirements[id]!).find((candidate) => candidate.tests.some((test) => test.name.trim() === ''))!;
    expect(record, 'the Terminal view lists a requirement with such a test').toBeDefined();
    const at = record.tests.findIndex((test) => test.name.trim() === '');
    const page = await openShell(SHELL_PAGE.desktop);
    await showSpecs(page, 'terminal', 'desktop');
    const link = page.locator(`${specViewSelector('terminal')} li.requirement[data-id="${record.id}"] ul.tests > li`).nth(at).locator('a.test-name');
    expect((await link.innerText()).trim()).toBe(text.unnamedTest);
    expect(await link.getAttribute('href')).toMatch(new RegExp(`/${record.tests[at]!.file.replace(/[.]/g, '\\.')}#L${record.tests[at]!.line}$`));
  });

  test('a planned requirement with code, a web link, a file link and a reference, carried by Show specs and covered by no test, is listed and doesn\'t change the count of those not shown', async () => {
    const { server, site } = await copyBuild((root) => {
      fs.appendFileSync(
        path.join(root, 'specs/inspector.md'),
        `\n### ${ADDED} Added · planned → DEMO-7\nThe \`Show specs\` control MUST follow [the research](../docs/notes/inspector/research.md) and [the WAI guide](${URL_TARGET}), as SHELL-013 does.\n`,
      );
      const control = path.join(root, 'packages/web/src/inspector/ShowSpecs.tsx');
      const source = fs.readFileSync(control, 'utf8');
      const carried = 'data-req="INSPECT-001 ';
      if (!source.includes(carried)) throw new Error('ShowSpecs.tsx carries no INSPECT requirement to add to');
      fs.writeFileSync(control, source.replace(carried, `data-req="${ADDED} INSPECT-001 `));
    });
    const data = requirementData(site);
    expect(data.requirements[ADDED]).toMatchObject({ planned: true, tests: [] });
    expect(data.views.shell).toContain(ADDED);

    const page = await openShell({ ...SHELL_PAGE.desktop, url: server.url });
    await showSpecs(page, 'about', 'desktop');
    expectRequirementsAsData(data, 'about', await readView(page, 'about'), await readItems(page, 'about'));

    // What the unchanged build leaves out: the planned one listed changes nothing.
    const unchanged = requirementData();
    const { active, planned } = unchanged.specs.find((spec) => spec.area === 'inspector')!;
    const listed = unchanged.views.shell!.filter((id) => id.startsWith('INSPECT-')).length;
    const group = (await readView(page, 'about')).find((candidate) => candidate.area === 'inspector')!;
    expect(group.planned).toBe(`${planned + 1} planned`);
    expect(group.notShown).toBe(`${active - listed} more requirements in this spec aren't shown here`);

    const item = (await readItems(page, 'about')).find((candidate) => candidate.id === ADDED)!;
    expect(item.testsLabel).toBe(text.tests);
    expect(item.noTests).toEqual({ text: text.noTests, mark: true });
    expect(item.testList).toBe(false);
    expect(item.code).toEqual(['Show specs']);
    const links = Object.fromEntries(item.links.map((link) => [link.text, link]));
    expect(links['the WAI guide']?.href).toBe(URL_TARGET);
    expect(links['the research']?.href).toMatch(/\/blob\/[0-9a-f]{40}\/docs\/notes\/inspector\/research\.md$/);
    expect(links['SHELL-013']?.href).toMatch(/\/blob\/[0-9a-f]{40}\/specs\/os-shell\.md\?plain=1#L\d+$/);
  });
});
