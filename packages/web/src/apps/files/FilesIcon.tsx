// Files' icon in the dock and on the home screen (010-files-app design,
// FR-001): an original glyph, an orange folder with a sheet of paper on a
// dark brown tile with the shell's corners. Its colors come from the style
// sheet, through classes. Like every app icon it is one of the shell's own
// SVG components (005 FR-044).
export function FilesIcon() {
  return (
    <svg className="app-glyph files-glyph" viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-req="005-os-shell-FR-044 010-files-app-FR-001">
      <rect className="files-tile" width="64" height="64" />
      <path className="files-folder-back" d="M8 17a4 4 0 0 1 4-4h13l6 6h21a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" />
      <path className="files-sheet" d="M13 22h38v20H13z" />
      <path className="files-folder-front" d="M8 30a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" />
    </svg>
  );
}
