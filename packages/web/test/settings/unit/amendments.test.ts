// 012-settings amends 005 and 006 (FR-080, FR-081): each older spec records
// a session naming 012, and each amended item its new words with an
// `Amended` mark naming 012 and the words it had before (Constitution XI).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const SESSION = '### Session 2026-12-15 (amended by 012-settings)';
const MARK = 'Amended 2026-12-15 (012-settings): it said';

// The bullet starting with `start`, at or after the line starting with `from`,
// with the lines that continue it, joined with single spaces.
function bullet(text: string, start: string, from = ''): string {
  const lines = text.split('\n');
  const after = lines.findIndex((line) => line.startsWith(from));
  const at = lines.findIndex((line, index) => index >= after && line.trimStart().startsWith(start));
  if (after === -1 || at === -1) return '';
  const deeper = ' '.repeat(lines[at]!.length - lines[at]!.trimStart().length + 2);
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((line) => !line.startsWith(deeper) || line.trimStart().startsWith('- '));
  return [lines[at]!, ...rest.slice(0, end === -1 ? rest.length : end)].map((line) => line.trim()).join(' ');
}

describe('012-settings-FR-080: 005 keeps the settings, has the presets and Settings, and takes the visitor’s own requests', () => {
  const spec = read('specs/005-os-shell/spec.md');

  test('a header line and a session name 012-settings', () => {
    expect(spec).toContain('**Amended**: 2026-12-15 by 012-settings:');
    expect(spec).toContain(SESSION);
  });

  test('the requirements on the apps, on reduced motion and on the dock’s glass carry the new words and the old', () => {
    const items: [string, string, string][] = [
      ['- **FR-003**', 'Settings is among the apps, after Files, in both shells (012-settings FR-001).', '"In this feature the CV app is the only app, and it declares both shells."'],
      ['- **FR-046**', 'by the system or by Settings\' "Always reduce" (012-settings FR-050)', '"When the visitor asks for reduced motion, every non-essential animation of the shells"'],
      ['- **FR-068**', 'by the system or by Settings\' "Solid" (012-settings FR-051), the dock MUST be solid.', '"When the visitor asks for reduced transparency, the dock MUST be solid."'],
    ];
    for (const [start, now, before] of items) {
      const entry = bullet(spec, start);
      expect(entry, start).toContain(now);
      expect(entry, start).toContain(`${MARK} ${before}`);
    }
  });

  test('the two assumptions and the out-of-scope line carry the new words and the old', () => {
    const kept = bullet(spec, '- **No window, position or scroll position is remembered between visits**', '## Assumptions');
    expect(kept).toContain('Their settings are kept as 012-settings sets (its FR-016).');
    expect(kept).toContain(`${MARK} "Remembering preferences belongs to the Settings feature."`);
    const theme = bullet(spec, '- **Theme and wallpaper**', '## Assumptions');
    expect(theme).toContain('five dark themes, Graphite by default, and a still or moving wallpaper, chosen in Settings');
    expect(theme).toContain(`${MARK} "one theme and one wallpaper, set by the design.`);
    expect(bullet(spec, '- ~~Themes, wallpapers and preferences', '## Assumptions')).toBe(
      '- ~~Themes, wallpapers and preferences, which belong to Settings.~~ Amended 2026-12-15 (012-settings): in scope since 012-settings, which adds them.',
    );
  });
});

describe('012-settings-FR-081: 006 keeps the settings beside the files', () => {
  test('a header line, a session, and the assumption with the new words and the old', () => {
    const spec = read('specs/006-terminal/spec.md');
    expect(spec).toContain('**Amended**: 2026-12-15 by 012-settings:');
    expect(spec).toContain(SESSION);
    const remembered = bullet(spec, '- **What is remembered between visits**', '## Assumptions');
    expect(remembered).toContain('and their settings, kept as 012-settings sets (its FR-016)');
    expect(remembered).toContain(`${MARK} "the visitor's files outside \`/tmp\`, kept as 010-files-app sets (its FR-020)."`);
  });
});

describe('012-settings-FR-082: 005 and the vision keep the open windows and apps', () => {
  test('005 has a header line, a session question and the assumption with the new words and the old', () => {
    const spec = read('specs/005-os-shell/spec.md');
    expect(spec).toContain('**Amended**: 2026-12-15 by 012-settings, again: the open windows and apps come back');
    expect(spec).toContain('012-settings brings the open windows and apps back on a reload or a later visit');
    const kept = bullet(spec, '- **No window, position or scroll position is remembered between visits**', '## Assumptions');
    expect(kept).toContain('the open windows and apps come back on a reload or a later visit, with their places, sizes, states, stacking order and focus, and on a phone the open app, as 012-settings sets (its FR-075 to FR-079)');
    expect(kept).toContain('Amended 2026-12-15 (012-settings, FR-082): it said "each visit starts at first load, with no windows restored and no positions kept."');
  });

  test('the vision says the windows are kept and no longer that the shell remembers nothing else', () => {
    const vision = read('docs/vision.md').replace(/\s+/g, ' ');
    expect(vision).toContain('The open windows and apps, and where the wallpaper\'s glows are, are kept the same way, so a reload or a later visit carries on where the visitor left, as Settings (012) sets');
    expect(vision).not.toContain('remember nothing else between visits, such as open windows');
  });

  test('the vision says Data lists the files and the Playground\'s code, not the open windows or the settings', () => {
    const vision = read('docs/vision.md').replace(/\s+/g, ' ');
    expect(vision).toContain("Settings' Data lists the visitor's files and the Playground's code and resets the files or the settings.");
    expect(vision).not.toContain('Data lists them too');
    expect(vision).not.toContain('Data lists all of it');
  });
});

describe('012-settings-FR-082: 010 and 007 bring the windows back on a reload', () => {
  const MARK_082 = 'Amended 2026-12-16 (012-settings, FR-082): it said';
  const SESSION_082 = '### Session 2026-12-16 (amended by 012-settings)';

  test('010 has a header line and a session, and its reload requirement, User Story 4 scenario 5 and its question keep the new words and the old', () => {
    const spec = read('specs/010-files-app/spec.md');
    expect(spec).toContain('**Amended**: 2026-12-16 by 012-settings: the Playground\'s windows come back');
    expect(bullet(spec, '- Q: 012-settings brings the open windows back', SESSION_082)).toContain('→ A: 012\'s.');
    const requirement = bullet(spec, '- **FR-053**');
    expect(requirement).toContain('After a reload the Playground\'s windows come back as 012-settings keeps them (its FR-075)');
    expect(requirement).toContain(`${MARK_082} "After a reload no Playground window is open (005);`);
    const scenario = bullet(spec, '5. **Given** a file\'s window with unsaved changes, **When** the visitor reloads');
    expect(scenario).toContain('the file\'s window comes back showing the unsaved changes, still marked');
    expect(scenario).toContain(`${MARK_082} "**Then** no Playground window is open;`);
    const question = bullet(spec, '- Q: After a reload, which Playground windows come back?');
    expect(question).toContain('→ A: Those that were open, as 012-settings keeps the windows (its FR-075)');
    expect(question).toContain(`${MARK_082} "None, as the shell keeps no windows (005);`);
  });

  test('007 has a header line and a session, and its own-view requirement and the reload edge case keep the new words and the old', () => {
    const spec = read('specs/007-requirement-inspector/spec.md');
    expect(spec).toContain('**Amended**: 2026-12-16 by 012-settings: a window kept showing its specs comes back showing them');
    expect(bullet(spec, '- Q: 012-settings keeps each window and whether it shows its specs', SESSION_082)).toContain('→ A: 012\'s.');
    const requirement = bullet(spec, '- **FR-004**');
    expect(requirement).toContain('except a desktop window that 012-settings restores (its FR-075), which shows its specs if it did when the visitor left; the inspector MUST store nothing of its own');
    expect(requirement).toContain(`${MARK_082} "An app MUST always open showing the app, and nothing of the inspector MUST be remembered between visits."`);
    const edge = bullet(spec, '- **Reloading the page, or a later visit**');
    expect(edge).toContain('a restored desktop window shows its specs if it did when the visitor left');
    expect(edge).toContain(`${MARK_082} "every app opens showing the app (FR-004)."`);
  });
});

describe('012-settings-FR-083: 005 draws the dock as liquid glass', () => {
  const spec = read('specs/005-os-shell/spec.md');

  test('a header line, a session, and 005-os-shell-FR-068 with the new words and the old', () => {
    expect(spec).toContain('**Amended**: 2026-12-16 by 012-settings: the dock is liquid glass');
    expect(spec).toContain('### Session 2026-12-16 (amended by 012-settings)');
    const entry = bullet(spec, '- **FR-068**');
    expect(entry).toContain('The dock MUST be drawn as liquid glass, as the design of 012-settings\' `design/dock-glass/` sets');
    expect(entry).toContain('Other browsers that can draw the moving wallpaper MUST bend the wallpaper behind the dock (012-settings FR-083).');
    expect(entry).toContain('Amended 2026-12-16 (012-settings): it said "The dock MUST be drawn as glass: what is behind it MUST show through blurred and tinted, with a light rim along its edge and a sheen on its upper part.');
  });
});
