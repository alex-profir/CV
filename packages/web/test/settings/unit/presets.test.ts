// The five presets as a token theme group (012-settings research R2,
// contracts/palettes.md The token export).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { activeThemes, themeValues } from '@cv/tokens';
import { CHOICES } from '../../../src/settings/core.ts';

const ROOT = path.join(import.meta.dirname, '../../../../..');
const EXPORT = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/tokens/penpot/tokens.json'), 'utf8'));
const MOTION = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/tokens/motion/tokens.json'), 'utf8'));
const DERIVED = fs.readFileSync(path.join(ROOT, 'packages/web/src/styles/palettes.generated.css'), 'utf8');

// The audited list (T005, contracts/palettes.md).
const AUDITED = [
  'color.code.selection',
  'color.focus-shell',
  'color.playground.primary',
  'color.playground.primary-text',
  'color.shell-accent',
  'color.terminal-selection',
  'color.terminal-selection-text',
  'color.wallpaper-glow',
  'color.wallpaper-glow-second',
];

// A set's token names, with their groups' names joined by dots.
function names(node: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(node).flatMap(([key, value]) => {
    const name = prefix === '' ? key : `${prefix}.${key}`;
    return typeof value === 'object' && value !== null && '$value' in value ? [name] : names(value as Record<string, unknown>, name);
  });
}

describe('012-settings-FR-010 012-settings-FR-011: five presets, Graphite active, each swapping exactly the audited tokens', () => {
  test('the palette group holds Graphite, Ocean, Ember, Forest and Violet in that order, as the picker shows them, and Graphite is active', () => {
    const presets = EXPORT.$themes.filter((theme: { group: string }) => theme.group === 'palette').map((theme: { name: string }) => theme.name);
    expect(presets).toEqual(['graphite', 'ocean', 'ember', 'forest', 'violet']);
    expect(CHOICES.palette).toEqual(presets);
    expect(activeThemes.palette).toBe('graphite');
  });

  test('each preset set defines exactly the audited tokens, and the whole site is dark in each', () => {
    for (const preset of CHOICES.palette) {
      expect(names(EXPORT[`palette-${preset}`]).sort(), preset).toEqual(AUDITED);
      const values = (themeValues as unknown as Record<string, Record<string, string>>)[`mode/light + motion/standard + palette/${preset}`]!;
      expect([values['color.wallpaper'], values['color.shell-surface']], preset).toEqual(['#0c0d12', '#1b1c24']);
    }
  });
});

describe('012-settings-FR-021: the theme change takes the motion token for its duration', () => {
  test('motion.duration.theme is 600ms, and the derived CSS reads it with no duration of its own', () => {
    expect(MOTION.motion.motion.duration.theme.$value).toBe('600ms');
    expect(DERIVED).toContain('var(--token-motion-duration-theme) var(--token-motion-easing-standard)');
    expect(DERIVED.match(/\b\d+(?:\.\d+)?m?s\b/g)).toEqual(['0s']);
  });
});
