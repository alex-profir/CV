// The presets' CSS is derived from the token output, never written by hand
// (012-settings research R4, contracts/palettes.md The derived CSS).
import fs from 'node:fs';
import { describe, expect, test } from 'vitest';
import { themeValues } from '@cv/tokens';
import { PALETTE_CSS_FILE, paletteCss } from '../../../scripts/palette-css.ts';

const committed = fs.readFileSync(PALETTE_CSS_FILE, 'utf8');
const combination = (preset: string) => (themeValues as Record<string, Record<string, unknown>>)[`mode/light + motion/standard + palette/${preset}`]!;

// The declarations of the rule whose selector is exactly `selector`.
function declarations(selector: string): Record<string, string> {
  const at = committed.indexOf(`${selector} {`);
  if (at < 0) return {};
  const body = committed.slice(committed.indexOf('{', at) + 1, committed.indexOf('}', at));
  return Object.fromEntries(body.split(';').map((part) => part.trim()).filter(Boolean).map((part) => [part.slice(0, part.indexOf(':')).trim(), part.slice(part.indexOf(':') + 1).trim()]));
}

const SWAPPED = ['color.code.selection', 'color.focus-shell', 'color.playground.primary', 'color.shell-accent', 'color.terminal-selection', 'color.wallpaper-glow', 'color.wallpaper-glow-second'];
const property = (name: string) => `--token-${name.replace(/\./g, '-')}`;

describe('012-settings-FR-012: the presets exist once, in the token sources, and their CSS is derived', () => {
  test('the committed CSS is what the token output gives', () => {
    expect(committed).toBe(paletteCss());
  });

  test("each preset's rule holds its swapped colours from the token output, and Graphite's are the registered starting values", () => {
    for (const preset of ['ocean', 'ember', 'forest', 'violet']) {
      const values = combination(preset);
      expect(declarations(`:root[data-palette="${preset}"]`), preset).toEqual(Object.fromEntries(SWAPPED.map((name) => [property(name), values[name]])));
    }
    expect(declarations(':root[data-palette="ocean"]')['--token-color-wallpaper-glow']).toBe('#22d3ee61');
    expect(declarations(':root[data-palette="graphite"]')).toEqual({});
    for (const name of SWAPPED) expect(declarations(`@property ${property(name)}`)['initial-value'], name).toBe(combination('graphite')[name]);
  });
});
