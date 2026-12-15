// Text size by overriding the font size tokens (012-settings research R6).
import fs from 'node:fs';
import { describe, expect, test } from 'vitest';
import { themeValues, tokenTypes } from '@cv/tokens';
import { PALETTE_CSS_FILE } from '../../../scripts/palette-css.ts';

const committed = fs.readFileSync(PALETTE_CSS_FILE, 'utf8');
const active = (themeValues as Record<string, Record<string, unknown>>)['mode/light + motion/standard + palette/graphite']!;

function declarations(selector: string): Record<string, string> {
  const at = committed.indexOf(`${selector} {`);
  const body = committed.slice(committed.indexOf('{', at) + 1, committed.indexOf('}', at));
  return Object.fromEntries(body.split(';').map((part) => part.trim()).filter(Boolean).map((part) => [part.slice(0, part.indexOf(':')).trim(), part.slice(part.indexOf(':') + 1).trim()]));
}

describe('012-settings-FR-052: Larger and Largest scale every font size and nothing else', () => {
  test('every font size token and typography font size, times 1.15 and 1.30, and no other property', () => {
    const sizes: Record<string, string> = {};
    for (const [name, type] of Object.entries(tokenTypes as Record<string, string>)) {
      const css = `--token-${name.replace(/\./g, '-')}`;
      if (type === 'fontSizes') sizes[css] = String(active[name]);
      if (type === 'typography') sizes[`${css}-font-size`] = String((active[name] as Record<string, string>)['font-size']);
    }
    expect(sizes['--token-typography-body-font-size']).toBe('16px');
    expect(sizes['--token-font-size-label']).toBe('12px');
    expect(declarations(':root[data-text="larger"]')).toEqual(Object.fromEntries(Object.entries(sizes).map(([css, value]) => [css, `calc(${value} * 1.15)`])));
    expect(declarations(':root[data-text="largest"]')).toEqual(Object.fromEntries(Object.entries(sizes).map(([css, value]) => [css, `calc(${value} * 1.3)`])));
    expect(committed).not.toContain('data-text="default"');
  });
});
