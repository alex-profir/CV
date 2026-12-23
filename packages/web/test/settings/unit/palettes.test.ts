// Every preset's colours meet WCAG 2.2 AA where they are seen (settings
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

// A layer: a colour, with its alpha scaled by `fade` (1 when left out).
type Layer = { colour: string; fade?: number };

// The layers, back to front, as one opaque colour.
function over(...layers: Layer[]): [number, number, number] {
  let [r, g, b] = rgba(layers[0]!.colour);
  for (const { colour, fade = 1 } of layers.slice(1)) {
    const [lr, lg, lb, alpha] = rgba(colour);
    const a = alpha * fade;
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

// The closest the balls come, centre to centre, on the narrowest screen
// (SETTINGS-035, SETTINGS-073), in CSS px.
const CLOSEST = 64;

// The brightest wallpaper (settings contracts/palettes.md): `color.wallpaper-top`, the
// second glow at what its gradient gives CLOSEST px from its centre (the stop
// at 60% of `size.wallpaper-glow`), then the first glow at full alpha, stacked
// as the CSS stacks them. No bar or dock surface over it.
const BRIGHTEST = ['color.wallpaper-top', 'color.wallpaper-glow-second@closest', 'color.wallpaper-glow'];

// The pairs: a name, the foreground's layers, the background's layers, the
// ratio needed. A layer is a token name; `@closest` fades it as BRIGHTEST says.
type Pair = { name: string; fore: string[]; back: string[]; min: number };
const PAIRS: Pair[] = [
  { name: 'shell text on the window surface', fore: ['color.shell-text'], back: ['color.shell-surface'], min: 4.5 },
  { name: 'shell text on the raised window surface', fore: ['color.shell-text'], back: ['color.shell-raised'], min: 4.5 },
  { name: 'bar and dock text on the brightest wallpaper', fore: ['color.chrome-text'], back: BRIGHTEST, min: 4.5 },
  { name: "the phone home screen's labels on the brightest wallpaper", fore: ['color.shell-text'], back: BRIGHTEST, min: 4.5 },
  { name: 'the accent on the shell surface', fore: ['color.shell-accent'], back: ['color.shell-surface'], min: 3 },
  { name: 'the focus indicator on the shell surface', fore: ['color.focus-shell'], back: ['color.shell-surface'], min: 3 },
  { name: 'the focus indicator on the raised surface', fore: ['color.focus-shell'], back: ['color.shell-raised'], min: 3 },
  { name: 'the focus indicator on the panel', fore: ['color.focus-shell'], back: ['color.playground.panel'], min: 3 },
  { name: 'the focus indicator on the brightest wallpaper', fore: ['color.focus-shell'], back: BRIGHTEST, min: 3 },
  { name: "the Playground's primary button text on its fill", fore: ['color.playground.primary-text'], back: ['color.playground.primary'], min: 4.5 },
  { name: "the Terminal's selection text on its fill", fore: ['color.terminal-selection-text'], back: ['color.terminal-selection'], min: 4.5 },
  { name: 'code text on the code selection', fore: ['color.code.text'], back: ['color.code.surface', 'color.code.selection'], min: 4.5 },
  { name: "the selected preset's ring and check on the picker's surface", fore: ['color.shell-accent'], back: ['color.playground.panel'], min: 3 },
];

// Every pair that fails in a preset, as "<preset>: <pair> is <ratio>, under <min>".
function failures(preset: string, values: Values): string[] {
  const closest = 1 - CLOSEST / (0.6 * parseFloat(values['size.wallpaper-glow']!));
  const layer = (name: string): Layer => {
    const [token, fade] = name.split('@');
    return { colour: values[token!]!, fade: fade === 'closest' ? closest : 1 };
  };
  return PAIRS.flatMap(({ name, fore, back, min }) => {
    const background = over(...back.map(layer));
    const foreground = over(...back.map(layer), ...fore.map(layer));
    const found = ratio(foreground, background);
    return found >= min ? [] : [`${preset}: ${name} is ${found.toFixed(2)}:1, under ${min}:1`];
  });
}

describe('SETTINGS-013 SETTINGS-044: every pair in every preset at its ratio, over the brightest wallpaper too', () => {
  test('all five presets pass every pair', () => {
    expect(['graphite', 'ocean', 'ember', 'forest', 'violet'].flatMap((preset) => failures(preset, valuesOf(preset)))).toEqual([]);
  });

  test("the brightest wallpaper fades the second glow to what it gives 64 px from its centre", () => {
    const dimmer = { ...valuesOf('forest'), 'color.wallpaper-glow': '#4ade8061' };
    expect(failures('forest', dimmer)).toEqual([
      'forest: bar and dock text on the brightest wallpaper is 4.41:1, under 4.5:1',
      "forest: the phone home screen's labels on the brightest wallpaper is 4.41:1, under 4.5:1",
    ]);
  });

  test('a preset that fails a pair is named with the pair and its ratio', () => {
    const broken = { ...valuesOf('ocean'), 'color.playground.primary': '#1b1c24' };
    expect(failures('ocean', broken)).toEqual(["ocean: the Playground's primary button text on its fill is 1.14:1, under 4.5:1"]);
  });
});
