// Every preset's colours meet WCAG 2.2 AA where they are seen (012-settings
// contracts/palettes.md The contrast pairs), read from the token output.
import { describe, expect, test } from 'vitest';
import { themeValues } from '@cv/tokens';

type Values = Record<string, string>;
const valuesOf = (preset: string) => (themeValues as unknown as Record<string, Values>)[`mode/light + motion/standard + palette/${preset}`]!;

// A `#rrggbb` or `#rrggbbaa` colour as red, green, blue (0 to 1) and alpha.
function rgba(hex: string): [number, number, number, number] {
  const digits = hex.slice(1);
  const at = (index: number) => parseInt(digits.slice(index, index + 2), 16) / 255;
  return [at(0), at(2), at(4), digits.length === 8 ? at(6) : 1];
}

// `top` laid over each of `under`, back to front, as one opaque colour.
function over(...layers: string[]): [number, number, number] {
  let [r, g, b] = rgba(layers[0]!);
  for (const layer of layers.slice(1)) {
    const [lr, lg, lb, a] = rgba(layer);
    [r, g, b] = [lr * a + r * (1 - a), lg * a + g * (1 - a), lb * a + b * (1 - a)];
  }
  return [r, g, b];
}

const luminance = ([r, g, b]: [number, number, number]) => {
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};

const ratio = (a: [number, number, number], b: [number, number, number]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

// The pairs: a name, the foreground's layers, the background's layers, the
// ratio needed. A layer is a token name. The brightest wallpaper is a glow
// at its own alpha over `color.wallpaper`, with no bar or dock surface over it.
type Pair = { name: string; fore: string[]; back: string[]; min: number };
const PAIRS: Pair[] = [
  { name: 'shell text on the window surface', fore: ['color.shell-text'], back: ['color.shell-surface'], min: 4.5 },
  { name: 'shell text on the raised window surface', fore: ['color.shell-text'], back: ['color.shell-raised'], min: 4.5 },
  { name: 'bar and dock text on the brightest first glow', fore: ['color.chrome-text'], back: ['color.wallpaper', 'color.wallpaper-glow'], min: 4.5 },
  { name: 'bar and dock text on the brightest second glow', fore: ['color.chrome-text'], back: ['color.wallpaper', 'color.wallpaper-glow-second'], min: 4.5 },
  { name: 'the accent on the shell surface', fore: ['color.shell-accent'], back: ['color.shell-surface'], min: 3 },
  { name: 'the focus indicator on the shell surface', fore: ['color.focus-shell'], back: ['color.shell-surface'], min: 3 },
  { name: 'the focus indicator on the raised surface', fore: ['color.focus-shell'], back: ['color.shell-raised'], min: 3 },
  { name: 'the focus indicator on the panel', fore: ['color.focus-shell'], back: ['color.playground.panel'], min: 3 },
  { name: 'the focus indicator on the brightest first glow', fore: ['color.focus-shell'], back: ['color.wallpaper', 'color.wallpaper-glow'], min: 3 },
  { name: 'the focus indicator on the brightest second glow', fore: ['color.focus-shell'], back: ['color.wallpaper', 'color.wallpaper-glow-second'], min: 3 },
  { name: "the Playground's primary button text on its fill", fore: ['color.playground.primary-text'], back: ['color.playground.primary'], min: 4.5 },
  { name: "the Terminal's selection text on its fill", fore: ['color.terminal-selection-text'], back: ['color.terminal-selection'], min: 4.5 },
  { name: 'code text on the code selection', fore: ['color.code.text'], back: ['color.code.surface', 'color.code.selection'], min: 4.5 },
  { name: "the selected preset's ring and check on the picker's surface", fore: ['color.shell-accent'], back: ['color.playground.panel'], min: 3 },
];

// Every pair that fails in a preset, as "<preset>: <pair> is <ratio>, under <min>".
function failures(preset: string, values: Values): string[] {
  return PAIRS.flatMap(({ name, fore, back, min }) => {
    const background = over(...back.map((token) => values[token]!));
    const foreground = over(...back.map((token) => values[token]!), ...fore.map((token) => values[token]!));
    const found = ratio(foreground, background);
    return found >= min ? [] : [`${preset}: ${name} is ${found.toFixed(2)}:1, under ${min}:1`];
  });
}

describe('012-settings-FR-013 012-settings-FR-044: every pair in every preset at its ratio, over the brightest wallpaper too', () => {
  test('all five presets pass every pair', () => {
    expect(['graphite', 'ocean', 'ember', 'forest', 'violet'].flatMap((preset) => failures(preset, valuesOf(preset)))).toEqual([]);
  });

  test('a preset that fails a pair is named with the pair and its ratio', () => {
    const broken = { ...valuesOf('ocean'), 'color.playground.primary': '#1b1c24' };
    expect(failures('ocean', broken)).toEqual(["ocean: the Playground's primary button text on its fill is 1.14:1, under 4.5:1"]);
  });
});
