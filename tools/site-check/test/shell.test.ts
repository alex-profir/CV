// The keyboard flows on the root (005 contracts/cli.md Parts), and the parts
// that fail when one thing in the shell breaks. Broken cases are copies of
// the repository with one change, built (see 005 tasks.md Notes).
import { describe, expect, test, vi } from 'vitest';
import { runCheck } from '../src/check.ts';
import { renderProblem, renderReport } from '../src/report.ts';
import { realSiteProject, replaceIn, seededCopy } from './helpers/root.ts';

vi.setConfig({ testTimeout: 300_000 });

const TITLE_BAR = 'packages/web/src/shells/desktop/TitleBar.tsx';

const DESKTOP = 'packages/web/src/shells/desktop/Desktop.tsx';

const REDUCER = 'packages/os-core/src/reducer.ts';

const STYLES = 'packages/web/src/styles/os.css';

const DESKTOP_STYLES = 'packages/web/src/shells/desktop/desktop.css';

const rootLines = (lines: string[]) => lines.filter((line) => line.split(' ')[1] === '/');

describe('005-os-shell-FR-057: the keyboard check runs the desktop and mobile flows with keys alone', () => {
  test('on the real build the keyboard part passes both flows on the root', async () => {
    const report = await runCheck(realSiteProject(), { parts: ['keyboard'] });
    expect(report.problems.map(renderProblem)).toEqual([]);
    expect(report.results.filter((result) => result.page === '/').map(({ variant, status }) => `${variant} ${status}`)).toEqual(['desktop/keyboard/1440px pass', 'mobile/keyboard/375px pass', 'desktop/terminal-keyboard/1440px pass', 'desktop/inspector-keyboard/1440px pass', 'desktop/playground-keyboard/1440px pass', 'desktop/files-keyboard/1440px pass', 'mobile/files-keyboard/375px pass', 'desktop/settings-keyboard/1440px pass']);
  });

  test('a copy whose menu items show nothing when focused fails keyboard with no-focus-indicator at the site menu step', async () => {
    const root = seededCopy((copy) => {
      replaceIn(copy, DESKTOP_STYLES, '\n.menu-item:focus {\n', '\n.menu-item:hover {\n');
      replaceIn(copy, DESKTOP_STYLES, '#os .menu-item:focus-visible {\n  outline-offset: 0;\n}', '#os .menu-item:focus-visible {\n  outline: none;\n}');
    });
    const report = await runCheck(root, { parts: ['keyboard'] });
    const lines = rootLines(report.problems.map(renderProblem)).filter((line) => line.includes(' desktop/'));
    expect(lines).toEqual([expect.stringMatching(/^keyboard \/ desktop\/keyboard\/1440px no-focus-indicator step \d+ "open the site menu": no visible change when focused \(button[^)]*\)$/)]);
  });

  test("a copy with the close control's name removed fails accessibility with axe:button-name", async () => {
    const root = seededCopy((copy) => replaceIn(copy, TITLE_BAR, 'className="control control-close" aria-label={fill(siteText.desktop.controls.close, { window: name })}', 'className="control control-close"'));
    const report = await runCheck(root, { parts: ['accessibility'] });
    const lines = rootLines(report.problems.map(renderProblem));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((line) => / desktop\/[a-z-]+\/1440px axe:button-name /.test(line))).toBe(true);
    expect(lines.some((line) => line.startsWith('accessibility / desktop/two-windows/1440px axe:button-name '))).toBe(true);
  });

  test("a copy with the close shortcut's handler removed fails keyboard with shortcut Alt+Shift+W", async () => {
    const root = seededCopy((copy) => replaceIn(copy, DESKTOP, "        case 'close':\n          return dispatch({ type: 'close', view: focused! });\n", ''));
    const report = await runCheck(root, { parts: ['keyboard'] });
    // The Terminal's flow (006) closes the CV window the same way first, and
    // the Playground's flow (008) ends with its own window.
    expect(report.problems.map(renderProblem)).toEqual(['keyboard / desktop/keyboard/1440px shortcut Alt+Shift+W: the CV window did not close', 'keyboard / desktop/terminal-keyboard/1440px shortcut Alt+Shift+W: the CV window did not close', 'keyboard / desktop/playground-keyboard/1440px shortcut Alt+Shift+W: the window did not close']);
  });

  test("a copy that sends a minimized window's focus to body fails keyboard with focus-target, naming the step", async () => {
    const root = seededCopy((copy) =>
      replaceIn(copy, REDUCER, "minimized: true })));\n      return { ...state, ...after, effects: withEffects(focusAfterLeaving(action.view, after.focused)) };", "minimized: true })));\n      return { ...state, ...after };"),
    );
    const report = await runCheck(root, { parts: ['keyboard'] });
    const lines = report.problems.map(renderProblem);
    expect(lines).toContainEqual(expect.stringMatching(/^keyboard \/ desktop\/keyboard\/1440px focus-target step \d+ "minimize the CV window": focus went to button#menu-title-app[^,]*, expected the About this site window's title$/));
    expect(report.problems.every((problem) => problem.type === 'focus-target' || problem.type === 'no-focus-indicator')).toBe(true);
  });

  test('a copy whose shell loads a font from another site fails other-sites in both shells', async () => {
    const font = 'https://fonts.example.com/remote.woff2';
    const root = seededCopy((copy) =>
      replaceIn(copy, STYLES, 'html:not([data-shell]) #os,', `@font-face {\n  font-family: "Remote";\n  src: url("${font}");\n}\n\nhtml body #os .window-title,\nhtml body #os .app-title {\n  font-family: "Remote";\n}\n\nhtml:not([data-shell]) #os,`),
    );
    const report = await runCheck(root, { parts: ['other-sites'] });
    const lines = report.problems.map(renderProblem);
    expect(lines).toContainEqual(expect.stringMatching(new RegExp(`^other-sites / desktop/cv-app/1440px other-site-request ${font.replace(/\./g, '\\.')}: requested by `)));
    expect(lines).toContainEqual(expect.stringMatching(new RegExp(`^other-sites / mobile/cv-app/375px other-site-request ${font.replace(/\./g, '\\.')}: requested by `)));
  });
});

const COMMAND_LINE = 'packages/web/src/apps/terminal/CommandLine.tsx';

const TERMINAL_STYLES = 'packages/web/src/apps/terminal/terminal.css';

describe("006-terminal-FR-035: accessibility measures every Terminal state, and fails on a nameless command line", () => {
  test("a copy with the command line's name removed fails accessibility with axe:label in desktop/terminal-open/1440px", async () => {
    const root = seededCopy((copy) =>
      replaceIn(copy, COMMAND_LINE, '      <label className="visually-hidden" htmlFor="terminal-command-line">\n        {siteText.terminal.commandLine}\n      </label>\n', ''),
    );
    const report = await runCheck(root, { parts: ['accessibility'] });
    const lines = rootLines(report.problems.map(renderProblem));
    expect(lines).toContainEqual(expect.stringMatching(/^accessibility \/ desktop\/terminal-open\/1440px axe:label /));
    expect(lines.every((line) => / (?:desktop\/terminal-[a-z-]+\/1440px|mobile\/pocket[a-z-]*\/(?:375|812)px) axe:/.test(line))).toBe(true);
  });
});

describe("006-terminal-FR-038: layout and modes measure the Terminal's states", () => {
  test('on the real build layout and modes pass with the Terminal in them, the cursor stopping its blink within 5 s', async () => {
    const report = await runCheck(realSiteProject(), { parts: ['layout', 'modes'] });
    expect(report.problems.map(renderProblem)).toEqual([]);
    expect(report.results.filter((result) => result.part === 'modes' && result.variant.includes('/cursor-blink/')).map(({ variant, status }) => `${variant} ${status}`)).toEqual(['desktop/cursor-blink/1440px pass', 'mobile/cursor-blink/375px pass']);
    const variants = report.results.filter((result) => result.part === 'layout' && result.page === '/').map((result) => result.variant);
    expect(variants).toEqual(
      expect.arrayContaining([
        'mobile/pocket/320px',
        'mobile/pocket-vim/568px',
        'desktop/terminal-help-narrow-window/1440px',
        'mobile/pocket-vim-200%-zoom/640px',
        'mobile/pocket-400%-zoom/320px',
        'desktop/terminal-vim-text-spacing/1440px',
        'mobile/pocket-vim-text-spacing/375px',
      ]),
    );
  });

  test('a copy whose output has a fixed width fails layout with horizontal-scroll in the Terminal', async () => {
    const root = seededCopy((copy) => replaceIn(copy, TERMINAL_STYLES, '.terminal-screen {\n', '.run-output {\n  min-inline-size: 60rem;\n}\n\n.terminal-screen {\n'));
    const report = await runCheck(root, { parts: ['layout'] });
    const lines = rootLines(report.problems.map(renderProblem));
    expect(lines).toContainEqual(expect.stringMatching(/^layout \/ desktop\/terminal-help-narrow-window\/1440px horizontal-scroll /));
  });

  test('a copy whose cursor blinks fails modes with blinking, in both shells', async () => {
    const root = seededCopy((copy) =>
      replaceIn(copy, TERMINAL_STYLES, '\n.cursor-block {\n', '\n@keyframes blink {\n  50% {\n    opacity: 0;\n  }\n}\n\n.cursor-block {\n  animation: blink 1s steps(1) infinite;\n'),
    );
    const report = await runCheck(root, { parts: ['modes'] });
    const lines = rootLines(report.problems.map(renderProblem));
    expect(lines).toContain('modes / desktop/reduced-motion/1440px blinking span.cursor-block: repeats an animation for ever, so it blinks');
    expect(lines).toContain('modes / mobile/reduced-motion/375px blinking span.cursor-block: repeats an animation for ever, so it blinks');
  });
});

const COMMAND_LINE_FILE = 'packages/web/src/apps/terminal/CommandLine.tsx';

describe("006-terminal-FR-035: modes checks the cursor's blink stops, and never runs under reduced motion", () => {
  test('a copy whose cursor never stops blinking fails modes in both shells', async () => {
    const root = seededCopy((copy) => replaceIn(copy, COMMAND_LINE_FILE, '    idle.current = setTimeout(() => setBlinking(false), TERMINAL.cursorIdle);', '    idle.current = undefined;'));
    const report = await runCheck(root, { parts: ['modes'] });
    expect(rootLines(report.problems.map(renderProblem))).toEqual([
      'modes / desktop/cursor-blink/1440px blinking span.cursor-block: still blinks 5.5 s after the last key press',
      'modes / mobile/cursor-blink/375px blinking span.cursor-block: still blinks 5.5 s after the last key press',
    ]);
  });

  test('a copy whose cursor blinks under reduced motion fails modes in both shells', async () => {
    const root = seededCopy((copy) => replaceIn(copy, TERMINAL_STYLES, '@media (prefers-reduced-motion: no-preference) {\n  .cursor-mirror[data-blinking] .cursor-block {', '@media all {\n  .cursor-mirror[data-blinking] .cursor-block {'));
    const report = await runCheck(root, { parts: ['modes'] });
    const lines = rootLines(report.problems.map(renderProblem));
    expect(lines).toContain('modes / desktop/reduced-motion/1440px blinking span.cursor-block: repeats an animation for ever, so it blinks');
    expect(lines).toContain('modes / mobile/reduced-motion/375px blinking span.cursor-block: repeats an animation for ever, so it blinks');
  });
});

describe("006-terminal-FR-042: the Terminal's new problem lines name the shell, the line or step and the width, and two runs agree", () => {
  // The types the amendment adds (data-model.md Site check results).
  const NEW_TYPES = /^(?:line-mismatch|not-stopped|unresponsive|cursor|outline|line-key|select-all|cancel|no-blink)$/;

  test('two runs of terminal and keyboard on a copy with two faults give the same report, each new line naming the shell, the line or step, and the width', async () => {
    const root = seededCopy((copy) => {
      replaceIn(copy, 'packages/web/src/apps/terminal/shell/fs.ts', '  override async rm(path: string, options?: RmOptions) {\n    const at = this.canonical(path);\n    this.guard(at);\n', '  override async rm(path: string, options?: RmOptions) {\n    const at = this.canonical(path);\n');
      replaceIn(copy, TERMINAL_STYLES, '#os .command-line:focus-visible {\n  outline: none;\n}', '#os .command-line:focus-visible {\n  outline: 2px solid red;\n}');
    });
    const first = await runCheck(root, { parts: ['terminal', 'keyboard'] });
    const second = await runCheck(root, { parts: ['terminal', 'keyboard'] });
    expect(renderReport(second)).toBe(renderReport(first));
    const added = first.problems.filter((problem) => NEW_TYPES.test(problem.type));
    expect(new Set(added.map((problem) => problem.type))).toEqual(new Set(['line-mismatch', 'outline']));
    for (const problem of added) {
      expect(problem.variant).toMatch(/^(?:desktop\/[a-z/-]+\/1440px|mobile\/[a-z/-]+\/375px)$/);
      expect(problem.subject).toMatch(problem.part === 'terminal' ? /^(?:rm about|cat about|vim about :w)$/ : /^step \d+ "[^"]+"$/);
    }
  });
});
