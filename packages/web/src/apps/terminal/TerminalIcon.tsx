// The Terminal's icon in the dock and on the home screen: an original glyph,
// a mint prompt mark and a periwinkle underscore on a dark screen in a grey
// frame (design/terminal/wireframes.md, TERM-031; docs/backlog.md). Its colors come
// from the style sheet, through classes. Like every app icon it is one of the
// shell's own SVG components (SHELL-044).
export function TerminalIcon() {
  return (
    <svg className="app-glyph terminal-glyph" viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-req="SHELL-044 TERM-001">
      <rect className="terminal-tile" width="64" height="64" />
      <rect className="terminal-inset" x="4" y="4" width="56" height="56" />
      <path className="terminal-mark" d="M15 19l10 10-10 10" />
      <path className="terminal-underscore" d="M30 43h16" />
    </svg>
  );
}
