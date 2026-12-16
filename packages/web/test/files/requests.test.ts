// The visitor's files never leave the browser (010-files-app US2, FR-021):
// in both shells on the real build, making, saving, renaming, deleting and
// resetting files with distinctive names and text, then reloading, sends no
// request whose address, headers or body holds any of them.
import { describe, expect, test, vi } from 'vitest';
import { settle, waitForReady } from '../helpers/shell.ts';
import { act, DIALOG, EDITOR, FILES, isPhone, makeNamed, NAME_FIELD, nameIt, openFilesPage, PREVIEW, SHELLS } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const SECRETS = ['zebraFolder7', 'quokkaNote9', 'marmotText3', 'quokkaRenamed9'];

describe.each(SHELLS)('in the %s shell', (_, shell) => {
  const phone = isPhone(shell);

  test('010-files-app-FR-021: no request carries the names or text of the visitor\'s files', async () => {
    const page = await openFilesPage(shell);
    const sent: string[] = [];
    page.context().on('request', (request) => sent.push([request.url(), JSON.stringify(request.headers()), request.postData() ?? ''].join('\n')));

    await makeNamed(page, 'folder', SECRETS[0]!, phone);
    await makeNamed(page, 'file', `${SECRETS[1]}.txt`, phone);
    await page.locator(EDITOR).fill(SECRETS[2]!);
    await page.locator(`${PREVIEW} .files-save`).click();
    await settle(page);
    await act(page, 'rename', phone);
    await page.waitForSelector(NAME_FIELD);
    await nameIt(page, `${SECRETS[3]}.txt`);
    await act(page, 'delete', phone);
    await page.locator(DIALOG).getByRole('button', { name: 'Delete', exact: true }).click();
    await settle(page);
    await act(page, 'reset', phone);
    await page.locator(DIALOG).getByRole('button', { name: 'Reset', exact: true }).click();
    await settle(page);
    await page.reload();
    await waitForReady(page);
    // Files comes back open after the reload (012-settings FR-075).
    await expect.poll(() => page.locator(FILES).count()).toBe(1);
    await settle(page);

    expect(sent.length).toBeGreaterThan(0);
    for (const secret of SECRETS) expect(sent.filter((request) => request.includes(secret)), secret).toEqual([]);
  });
});
