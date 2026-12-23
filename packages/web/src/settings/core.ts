// The visitor's settings (settings research R7, settings contracts/keeping.md,
// settings data-model.md Settings): their names, values and defaults, and the one
// reading of the kept record. The inline script, the `os` script's tab
// listener and Settings' store all read through `parseSettings`, so the rules
// exist once. Kept small: it is part of the inline script.
export const KEY = 'cv-settings';

export const CHOICES = {
  palette: ['graphite', 'ocean', 'ember', 'forest', 'violet'],
  wallpaper: ['moving', 'still'],
  motion: ['system', 'reduce'],
  transparency: ['system', 'solid'],
  text: ['default', 'larger', 'largest'],
} as const;

type Choices = typeof CHOICES;
export type Field = keyof Choices;
export type Settings = { [K in Field]: Choices[K][number] };
export type Palette = Settings['palette'];

export const FIELDS = Object.keys(CHOICES) as Field[];

// The first value of each list is its default.
export const defaults = (): Settings => Object.fromEntries(FIELDS.map((field) => [field, CHOICES[field][0]])) as Settings;

// The kept text as settings, never throwing (SETTINGS-066): the defaults for
// nothing, damaged text, a non-object or a format other than 1; otherwise
// each field alone, a value outside its list taking that field's default.
export function parseSettings(raw: string | null): Settings {
  const settings = defaults();
  let record: unknown;
  try {
    record = JSON.parse(raw ?? '');
  } catch {
    return settings;
  }
  if (typeof record !== 'object' || record === null || (record as { format?: unknown }).format !== 1) return settings;
  for (const field of FIELDS) {
    const value = (record as Record<string, unknown>)[field];
    if ((CHOICES[field] as readonly unknown[]).includes(value)) (settings as Record<Field, unknown>)[field] = value;
  }
  return settings;
}

// Sets the five attributes on the root (settings contracts/keeping.md The attributes).
export function applySettings(settings: Settings, root: HTMLElement = document.documentElement): void {
  for (const field of FIELDS) root.dataset[field] = settings[field];
}
