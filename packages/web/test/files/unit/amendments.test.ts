// 010-files-app amends 005, 006, 008 and 009 (FR-060 to FR-063): each older
// spec records a session naming 010, and each amended item its new words with
// an `Amended` mark naming 010 and the words it had before (Constitution XI).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const SESSION = '### Session 2026-12-10 (amended by 010-files-app)';
const MARK = 'Amended 2026-12-10 (010-files-app): it said';

// The bullet starting with `start`, at or after the line starting with `from`:
// its line and the lines indented deeper that continue it, joined with single
// spaces. Empty when there is none.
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

describe('010-files-app-FR-060: 005 keeps the visitor’s files between visits', () => {
  test('the assumption has the requirement’s words and the old ones in its mark', () => {
    const spec = read('specs/005-os-shell/spec.md');
    expect(spec).toContain(SESSION);
    const kept = bullet(spec, '- **No window, position or scroll position is remembered between visits**', '## Assumptions');
    expect(kept).toContain("The visitor's files are kept as 010-files-app sets (its FR-020).");
    expect(kept).toContain(`${MARK} "Nothing is remembered between visits"`);
  });

  test('the dock requirement and the assumption give a file-opening app a window per open file, with their old words', () => {
    const spec = read('specs/005-os-shell/spec.md');
    const windows = bullet(spec, '- **FR-012**');
    expect(windows).toContain('MUST also have at most one window per open file beside its own, and its dock item MUST bring its own window forward, or open it.');
    expect(windows).toContain(`${MARK} "Each app MUST have at most one window: activating an item again, or several times quickly, MUST NOT open a second."`);
    const one = bullet(spec, '- **One window per app**', '## Assumptions');
    expect(one).toContain('also has one window per open file (010-files-app FR-050)');
    expect(one).toContain(`${MARK} "the dock opens or brings forward an app's only window. More than one window per app is not needed by any planned app."`);
  });
});

describe('010-files-app-FR-061: 006’s Terminal works on the kept, shared files', () => {
  const spec = read('specs/006-terminal/spec.md');

  test('the four requirements and the Visitor’s file entity carry the new words and the old', () => {
    expect(spec).toContain(SESSION);
    const items: [string, string, string][] = [
      ['- **FR-014**', '`open` with any other word MUST take it as a path (FR-045)', '"`open cv`, `open playground` and `open about` MUST open'],
      ['- **FR-021**', "The visitor's other files and folders MUST stay, kept as 010-files-app FR-020 sets.", '"Closing the Terminal MUST clear its output, its command history, its variables and every file and folder the visitor made (FR-073)"'],
      ['- **FR-022**', 'The files the visitor writes MUST be kept in their browser, on their device, as 010-files-app FR-020 sets', '"Nothing typed in the Terminal MUST leave the visitor\'s browser or be kept after the visit ends"'],
      ['- **FR-073**', "The visitor's files outside `/tmp` MUST be kept between visits and shared with every app, as 010-files-app FR-020 and FR-040 set", '"`/tmp` and the visitor\'s files MUST be gone each time the Terminal opens"'],
      ["- **Visitor's file**", 'Those outside `/tmp` are kept between visits and shared with every app', '"a file or folder the visitor made in the Terminal, gone when it closes (FR-073)"'],
    ];
    for (const [start, now, before] of items) {
      const entry = bullet(spec, start);
      expect(entry, start).toContain(now);
      expect(entry, start).toContain(`${MARK} ${before}`);
    }
  });

  test('the open row of help’s table names Files and a path, with its old words in a mark', () => {
    expect(spec).toContain(
      '| `open <name>`, `open <path>` | Opens the CV app (`open cv`), the Playground (`open playground`), About this site (`open about`) or Files (`open files`) in the shell; any other word is a path, opened as FR-014 sets. |',
    );
    // The mark follows the table, so it is read with the requirement's lines joined.
    expect(spec.replace(/\n\s*/g, ' ')).toContain(
      `${MARK} "| \`open <name>\` | Opens the CV app (\`open cv\`), the Playground (\`open playground\`) or About this site (\`open about\`) in the shell. |"`,
    );
  });

  test('the two assumptions and the two out-of-scope lines carry the new words and the old', () => {
    const remembered = bullet(spec, '- **What is remembered between visits**', '## Assumptions');
    expect(remembered).toContain("the visitor's files outside `/tmp`, kept as 010-files-app sets (its FR-020)");
    expect(remembered).toContain(`${MARK} "Nothing is remembered between visits: as in 005.`);
    const files = bullet(spec, '- **File system**', '## Assumptions');
    expect(files).toContain("Since 010-files-app it is the site's shared file system");
    expect(files).toContain(`${MARK} "It is part of this feature, not a feature of its own`);
    expect(bullet(spec, '- A file system shared with other apps', '## Assumptions')).toBe(
      '- A file system shared with other apps and a Files app are no longer out of scope: 010-files-app adds both. ' +
        `${MARK} "A file system shared with other apps, or a Files app. A later feature may add them."`,
    );
    expect(bullet(spec, '- Changing the protected files', '## Assumptions')).toBe(
      '- Changing the protected files, hidden files in the home folder, `chmod`, `chown` and users other than the visitor. ' +
        `${MARK} "Changing the protected files, keeping the visitor's files after the Terminal closes, hidden files in the home folder, \`chmod\`, \`chown\` and users other than the visitor."`,
    );
  });
});

describe('010-files-app-FR-062: 008’s Playground keeps its open file and saves code as files', () => {
  test('the two requirements, the assumption and the out-of-scope line carry the new words and the old', () => {
    const spec = read('specs/008-typescript-playground/spec.md');
    expect(spec).toContain(SESSION);
    const items: [string, string, string, string][] = [
      ['- **FR-019**', '', "and each file's unsaved text from its own window (010-files-app FR-053), MUST be kept", '"After that, the visitor\'s code and compiler options MUST be kept in the browser"'],
      ['- **FR-080**', '', "in a file's window it MUST instead put only the default options back and leave the file's text as it is (010-files-app FR-056)", '"After the visitor confirms, it MUST end any run, put the starting example and the default options back"'],
      ['- **What the Playground remembers**', '## Assumptions', "and each file's unsaved text (010-files-app FR-053)", '"the visitor\'s code and compiler options, in their browser" and "005 and 006 still remember nothing"'],
      ['- More than one file of code', '## Assumptions', "imports of the visitor's other files aren't resolved (010-files-app FR-057)", '"A shared file system and saving code as files (Files), and more than one file of code"'],
    ];
    for (const [start, from, now, before] of items) {
      const entry = bullet(spec, start, from);
      expect(entry, start).toContain(now);
      expect(entry, start).toContain(`${MARK} ${before}`);
    }
  });
});

describe('010-files-app-FR-063: 009’s programs work on files kept between visits', () => {
  test('the assumption carries the new words and the old', () => {
    const spec = read('specs/009-terminal-node/spec.md');
    expect(spec).toContain(SESSION);
    const writing = bullet(spec, '- **Writing code**', '## Assumptions');
    expect(writing).toContain("The Terminal's files are kept as 010-files-app FR-020 sets.");
    expect(writing).toContain(`${MARK} "The Terminal's files last for the visit, as they do today."`);
  });
});
