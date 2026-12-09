// The list (012-files-app design D01, D02, P02, P03; research R16): one
// list box with one Tab stop, its active option named by
// `aria-activedescendant`. Each option shows its kind's glyph, its name (a
// folder's with a trailing slash), its kind and "Read only" in words, and a
// visitor's entry's size and time; the visitor's entries follow a hairline.
import { useId, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { filesText } from './files-text.ts';
import { Glyph } from './Glyphs.tsx';
import type { Row } from './listing.ts';
import { itemsText, optionName, placeOf, sizeText, timeText } from './words.ts';

type ListProps = {
  folder: string;
  rows: readonly Row[];
  active: string | null;
  narrow: boolean;
  touch: boolean;
  onSelect: (path: string) => void;
  onOpen: (row: Row) => void;
};

export function List({ folder, rows, active, narrow, touch, onSelect, onOpen }: ListProps) {
  const id = useId();
  const optionId = (index: number) => `${id}-${index}`;
  const list = useRef<HTMLDivElement>(null);
  const at = rows.findIndex((row) => row.path === active);
  const firstVisitor = rows.findIndex((row) => !row.readOnly);

  const move = (index: number) => {
    const row = rows[Math.max(0, Math.min(rows.length - 1, index))];
    if (row === undefined) return;
    onSelect(row.path);
    requestAnimationFrame(() => list.current?.querySelector(`[data-path="${CSS.escape(row.path)}"]`)?.scrollIntoView({ block: 'nearest' }));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const keys: Record<string, () => void> = {
      ArrowDown: () => move(at + 1),
      ArrowUp: () => move(at < 0 ? 0 : at - 1),
      Home: () => move(0),
      End: () => move(rows.length - 1),
      Enter: () => {
        const row = rows[at];
        if (row !== undefined) onOpen(row);
      },
    };
    const run = keys[event.key];
    if (run === undefined) return;
    event.preventDefault();
    run();
  };

  return (
    <div className="files-list-frame">
      {!narrow && (
        <div className="files-columns" aria-hidden="true">
          <span className="files-col-name">{filesText.columns.name}</span>
          <span className="files-col-kind">{filesText.columns.kind}</span>
          <span className="files-col-mark" />
          <span className="files-col-size">{filesText.columns.size}</span>
          <span className="files-col-time">{filesText.columns.changed}</span>
        </div>
      )}
      <div
        ref={list}
        className="files-list"
        role="listbox"
        tabIndex={0}
        aria-label={placeOf(folder)}
        aria-activedescendant={at < 0 ? undefined : optionId(at)}
        data-focus-home=""
        data-req="012-files-app-FR-002 012-files-app-FR-035 012-files-app-FR-036"
        onKeyDown={onKeyDown}
      >
        {rows.map((row, index) => {
          const kind = filesText.kinds[row.kind];
          const shown = row.kind === 'folder' ? `${row.name}/` : row.name;
          return (
            <div
              key={row.path}
              id={optionId(index)}
              className="files-row"
              role="option"
              aria-selected={index === at}
              aria-label={optionName(row.name, kind, row.readOnly)}
              title={row.name}
              data-path={row.path}
              data-kind={row.kind}
              data-first-visitor={index === firstVisitor && index > 0 ? '' : undefined}
              onClick={() => (touch ? onOpen(row) : onSelect(row.path))}
              onDoubleClick={() => !touch && onOpen(row)}
            >
              <Glyph name={row.kind} className="files-kind-glyph" />
              <span className="files-name">{shown}</span>
              <span className="files-kind" data-req="012-files-app-FR-004">
                {kind}
              </span>
              <span className="files-mark" data-req={row.readOnly ? '012-files-app-FR-004' : undefined}>
                {row.readOnly && (
                  <>
                    <Glyph name="lock" />
                    <span>{filesText.readOnly}</span>
                  </>
                )}
              </span>
              <span className="files-size">{row.items !== undefined ? itemsText(row.items) : row.size !== undefined ? sizeText(row.size) : ''}</span>
              <span className="files-time">{row.time === undefined ? '' : timeText(row.time)}</span>
            </div>
          );
        })}
      </div>
      {rows.length === 0 && <p className="files-empty">{filesText.empty}</p>}
    </div>
  );
}
