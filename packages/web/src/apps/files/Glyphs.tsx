// Files' glyphs (design/files/wireframes.md Legend): each entry's kind by its shape
// as well as its words (FILES-002, FILES-004), the lock beside "Read only", and the
// toolbar's arrows. Decorative: the words beside them carry the meaning.
import type { FileKind } from '../../files/kinds.ts';

type GlyphName = FileKind | 'lock' | 'up' | 'back' | 'external' | 'newFolder' | 'newFile' | 'more' | 'done' | 'warn' | 'error' | 'info' | 'close';

const PATHS: Readonly<Record<GlyphName, readonly string[]>> = {
  folder: ['M2.5 4.5a1 1 0 0 1 1-1h3l1.5 1.5h4.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z'],
  cv: ['M4 2.5h6l2.5 2.5v8.5h-8.5z', 'M6.5 7h4', 'M6.5 9.5h4', 'M6.5 12h2.5'],
  spec: ['M4 2.5h6l2.5 2.5v8.5h-8.5z', 'M10 2.5v2.5h2.5', 'M6 8h4.5', 'M6 10.5h4.5'],
  code: ['M6 3.5c-1.5 0-1.5 1-1.5 2v1c0 .8-.6 1.5-1.5 1.5.9 0 1.5.7 1.5 1.5v1c0 1 0 2 1.5 2', 'M10 3.5c1.5 0 1.5 1 1.5 2v1c0 .8.6 1.5 1.5 1.5-.9 0-1.5.7-1.5 1.5v1c0 1 0 2-1.5 2'],
  text: ['M3 4.5h10', 'M3 7h10', 'M3 9.5h10', 'M3 12h6'],
  lock: ['M4.5 7.5h7v6h-7z', 'M6 7.5v-2a2 2 0 0 1 4 0v2'],
  up: ['M8 13V3', 'M4 7l4-4 4 4'],
  back: ['M10 3L5 8l5 5'],
  external: ['M6 4h6v6', 'M12 4l-7.5 7.5'],
  newFolder: ['M2.5 4.5a1 1 0 0 1 1-1h3l1.5 1.5h4.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z', 'M8 7v4', 'M6 9h4'],
  newFile: ['M4 2.5h6l2.5 2.5v8.5h-8.5z', 'M8.25 7v4', 'M6.25 9h4'],
  more: ['M3.5 8h.01', 'M8 8h.01', 'M12.5 8h.01'],
  done: ['M3.5 8.5l3 3 6-7'],
  warn: ['M8 2.5l6 11H2z', 'M8 6.5v3', 'M8 11.5h.01'],
  error: ['M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11', 'M6 6l4 4', 'M10 6l-4 4'],
  info: ['M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11', 'M8 7.5v3.5', 'M8 5h.01'],
  close: ['M4 4l8 8', 'M12 4l-8 8'],
};

export function Glyph({ name, className = '' }: { name: GlyphName; className?: string }) {
  return (
    <svg className={`files-glyph-icon files-glyph-${name} ${className}`.trimEnd()} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
