// Settings' icon in the dock and on the home screen (012-settings design
// D20, review.md): an original glyph, a six-toothed white cog with soft
// teeth on a mid-grey tile with the shell's corners, the only grey tile in
// the dock. Its colours come from the style sheet, through classes. Like
// every app icon it is one of the shell's own SVG components (005 FR-044).
import { useId } from 'react';

export function SettingsIcon() {
  const gradient = `settings-tile-${useId()}`;
  return (
    <svg className="app-glyph settings-glyph" viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-req="005-os-shell-FR-044 012-settings-FR-001">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="settings-grad-top" />
          <stop offset="1" className="settings-grad-bottom" />
        </linearGradient>
      </defs>
      <rect className="settings-tile" width="64" height="64" fill={`url(#${gradient})`} />
      <path
        className="settings-cog"
        fillRule="evenodd"
        d="M27.36 17.73 L27.43 10.48 L36.57 10.48 L36.64 17.73 L42.04 20.85 L48.35 17.28 L52.92 25.20 L46.67 28.88 L46.67 35.12 L52.92 38.80 L48.35 46.72 L42.04 43.15 L36.64 46.27 L36.57 53.52 L27.43 53.52 L27.36 46.27 L21.96 43.15 L15.65 46.72 L11.08 38.80 L17.33 35.12 L17.33 28.88 L11.08 25.20 L15.65 17.28 L21.96 20.85ZM40.5 32a8.5 8.5 0 1 0-17 0a8.5 8.5 0 1 0 17 0Z"
      />
    </svg>
  );
}
