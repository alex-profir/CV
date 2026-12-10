// Files' icon in the dock and on the home screen (010-files-app design,
// FR-001): an original glyph, a folder with a tab in night on a mint-to-teal
// tile with the shell's corners. Its colors come from the style sheet,
// through classes. Like every app icon it is one of the shell's own SVG
// components (005 FR-044).
import { useId } from 'react';

export function FilesIcon() {
  // Each copy of the icon (the dock, the home screen) needs its own
  // gradient id.
  const gradient = `files-tile-${useId().replace(/[^\w-]/g, '')}`;
  return (
    <svg className="app-glyph files-glyph" viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-req="005-os-shell-FR-044 010-files-app-FR-001">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="files-tile-top" />
          <stop offset="1" className="files-tile-bottom" />
        </linearGradient>
      </defs>
      <rect className="files-tile" width="64" height="64" fill={`url(#${gradient})`} />
      <path className="files-folder" d="M13 21a3 3 0 0 1 3-3h9.5l4 4H48a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" />
      <path className="files-flap" d="M13 29h38" />
    </svg>
  );
}
