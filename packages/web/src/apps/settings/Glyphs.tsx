// Settings' own glyphs (012-settings design wireframes, Legend): one per
// section and the picker's check. Files' glyphs serve the rest.
const PATHS = {
  appearance: ['M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11', 'M8 2.5v11', 'M8 2.5a5.5 5.5 0 0 0 0 11'],
  accessibility: ['M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11', 'M6 6.5h.01', 'M10 6.5h.01', 'M5.5 9.5c1.2 1.6 3.8 1.6 5 0'],
  data: ['M3 4.5h10', 'M3 8h10', 'M3 11.5h10'],
  about: ['M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11', 'M8 7.5v3.5', 'M8 5h.01'],
  check: ['M3.5 8.5l3 3 6-7'],
  chevron: ['M6 3l5 5-5 5'],
} as const;

export type SettingsGlyphName = keyof typeof PATHS;

export function SettingsGlyph({ name, className = '' }: { name: SettingsGlyphName; className?: string }) {
  return (
    <svg className={`settings-glyph-icon ${className}`.trimEnd()} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
