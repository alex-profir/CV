// Settings' Always reduce and Solid reach every rule the system's requests
// reach (012-settings research R8): each such rule in the site's style
// sheets has its twin, by the build's own visitor.
import fs from 'node:fs';
import path from 'node:path';
import { transform } from 'lightningcss';
import { describe, expect, test } from 'vitest';
import { motionTwins } from '../../../scripts/motion-twins.ts';

const SRC = path.join(import.meta.dirname, '../../../src');
const sheets = (fs.readdirSync(SRC, { recursive: true }) as string[]).filter((file) => file.endsWith('.css')).sort();

// The media rules of each kind, and the top-level style rules, of a sheet
// after the visitor, as printed selector text.
function rules(file: string) {
  const code = fs.readFileSync(path.join(SRC, file));
  const out = transform({ filename: file, code, drafts: { customMedia: true }, errorRecovery: true, visitor: motionTwins() }).code.toString();
  return out;
}

const QUERY = /@media \((prefers-reduced-(?:motion|transparency)): (reduce|no-preference)\) \{([\s\S]*?)\n\}/g;
const selectorsIn = (body: string) => [...body.matchAll(/^ {2}([^\s{}][^{\n]*?) \{/gm)].map((match) => match[1]!.split(', '));

describe('012-settings-FR-050 012-settings-FR-051: every reduced motion and transparency rule has its Settings twin', () => {
  test('after each reduce rule, each of its selectors again under the root condition; each no-preference rule scoped to motion not reduced', () => {
    const found = { 'prefers-reduced-motion reduce': 0, 'prefers-reduced-motion no-preference': 0, 'prefers-reduced-transparency reduce': 0 };
    for (const file of sheets) {
      const out = rules(file);
      for (const [, feature, value, body] of out.matchAll(QUERY)) {
        found[`${feature} ${value}` as keyof typeof found] += 1;
        const attribute = feature === 'prefers-reduced-transparency' ? '[data-transparency="solid"]' : value === 'reduce' ? '[data-motion="reduce"]' : ':not([data-motion="reduce"])';
        const condition = `:where(:root${attribute})`;
        const inner = (selector: string) => (selector.startsWith(':root') ? `:root:where(${attribute})${selector.slice(':root'.length)}` : `${condition} ${selector}`);
        for (const selectors of selectorsIn(body!)) {
          if (value === 'no-preference') for (const selector of selectors) expect(selector.startsWith(condition) || selector.startsWith(`:root:where(${attribute})`), `${file}: ${selector}`).toBe(true);
          else expect(out, file).toContain(`\n${selectors.map(inner).join(', ')} {`);
        }
      }
    }
    // Today's: Files, the Playground's editor and the theme change (the
    // wallpaper's cross-fade in each shell went with FR-046); the Terminal's
    // cursor and the pocket's keys; the dock, the Terminal and the pocket.
    expect(found).toEqual({ 'prefers-reduced-motion reduce': 3, 'prefers-reduced-motion no-preference': 2, 'prefers-reduced-transparency reduce': 3 });
  });
});

describe('012-settings-FR-050: a twin weighs what its rule weighs, as a media query adds nothing to a selector', () => {
  test('a forced-colors rule after a no-preference rule of the same selector still wins, and a root rule keeps its compound', () => {
    const code = Buffer.from(
      '@media (prefers-reduced-motion: no-preference) { .a .b { animation: x 1s } }\n@media (forced-colors: active) { .a .b { animation: none } }\n@media (prefers-reduced-motion: reduce) { :root { --d: 0s } }',
    );
    const out = transform({ filename: 'probe.css', code, visitor: motionTwins() }).code.toString();
    expect(out).toBe(
      [
        '@media (prefers-reduced-motion: no-preference) {',
        '  :where(:root:not([data-motion="reduce"])) .a .b {',
        '    animation: 1s x;',
        '  }',
        '}',
        '',
        '@media (forced-colors: active) {',
        '  .a .b {',
        '    animation: none;',
        '  }',
        '}',
        '',
        '@media (prefers-reduced-motion: reduce) {',
        '  :root {',
        '    --d: 0s;',
        '  }',
        '}',
        '',
        ':root:where([data-motion="reduce"]) {',
        '  --d: 0s;',
        '}',
        '',
      ].join('\n'),
    );
  });
});
