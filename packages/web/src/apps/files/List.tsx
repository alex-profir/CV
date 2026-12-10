// The list (012-files-app design D01, D02, P02, P03; research R16): one
// list box with one Tab stop, its active option named by
// `aria-activedescendant`. Each option shows its kind's glyph, its name (a
// folder's with a trailing slash), its kind and "Read only" in words, and a
// visitor's entry's size and time; the visitor's entries follow a hairline.
//
// An option's accessible name is its text (R16), so what it shows is always
// in its name in the same order (WCAG 2.5.3). The kind comes last in the
// document and is placed in its column by the grid; where its column isn't
// shown it stays as hidden text, so the name still holds it (FR-036).
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { FocusEvent, KeyboardEvent, RefObject } from "react";
import {
  askDelete,
  cancelName,
  confirmName,
  goUp,
  startRename,
  typeName,
} from "./actions.ts";
import { filesText } from "./files-text.ts";
import { Glyph } from "./Glyphs.tsx";
import { host } from "./site.ts";
import type { Row } from "./listing.ts";
import type { Naming } from "./view.ts";
import {
  itemsText,
  placeOf,
  refusalText,
  sizeText,
  timeText,
} from "./words.ts";

// Focus back in the list, or in a new file's editor, once a name is settled.
function settle(from: HTMLElement, editor: boolean): void {
  const files = from.closest(".files");
  requestAnimationFrame(() =>
    (
      files?.querySelector<HTMLElement>(
        editor ? ".files-editor" : "[data-focus-home]",
      ) ?? null
    )?.focus(),
  );
}

// Where the name field sits: over its row's name, in the layer over the list.
type Spot = { top: number; left: number; width: number };

// The name field (D05, D06): the whole name selected, Enter confirms,
// Escape keeps the name it had, and a refusal shows under it in words with
// the typed name kept. It sits over its row's name rather than inside the
// row, since an option can't hold a control (its children are presentational).
function NameField({
  naming,
  refusalId,
  list,
}: {
  naming: Naming;
  refusalId: string;
  list: RefObject<HTMLDivElement | null>;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  // Follows the row's name as the list scrolls, resizes or wraps.
  useLayoutEffect(() => {
    const box = list.current;
    if (box === null) return undefined;
    const place = () => {
      const name = box.querySelector<HTMLElement>(
        `[data-path="${CSS.escape(naming.path)}"] .files-name`,
      );
      if (name === null) return setSpot(null);
      const at = name.getBoundingClientRect();
      const from = box.getBoundingClientRect();
      setSpot({
        top: at.top - from.top + at.height / 2,
        left: at.left - from.left,
        width: at.width,
      });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    for (const row of box.children) observer.observe(row);
    box.addEventListener("scroll", place, { passive: true });
    return () => {
      observer.disconnect();
      box.removeEventListener("scroll", place);
    };
  }, [list, naming.path, naming.refusal]);
  useEffect(() => {
    // After the shell's menu has given focus back, so the field keeps it.
    const frame = requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [naming.path]);
  // A refusal under the field is brought into view with it.
  useEffect(() => {
    if (naming.refusal !== null)
      list.current
        ?.querySelector(`[data-path="${CSS.escape(naming.path)}"]`)
        ?.scrollIntoView({ block: "nearest" });
  }, [list, naming.path, naming.refusal]);
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (confirmName()) settle(event.currentTarget, naming.made);
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelName();
      settle(event.currentTarget, naming.made);
    }
  };
  // Leaving the field for somewhere else in Files settles the name, or keeps
  // the old one when the typed name is refused.
  const onBlur = (event: FocusEvent<HTMLInputElement>) => {
    const to = event.relatedTarget;
    if (
      !(to instanceof Node) ||
      event.currentTarget.closest(".files")?.contains(to) !== true
    )
      return;
    if (!confirmName()) cancelName();
  };
  const refused =
    naming.refusal === null ? "" : refusalText(naming.refusal, naming.typed);
  return (
    <input
      ref={field}
      className="files-name-field"
      style={
        spot === null
          ? { visibility: "hidden" }
          : {
              insetBlockStart: spot.top,
              insetInlineStart: spot.left,
              inlineSize: spot.width,
            }
      }
      type="text"
      value={naming.typed}
      aria-label={filesText.nameField}
      aria-invalid={refused === "" ? undefined : true}
      aria-describedby={refused === "" ? undefined : refusalId}
      spellCheck={false}
      autoCapitalize="off"
      autoComplete="off"
      data-req="012-files-app-FR-031 012-files-app-FR-033"
      onChange={(event) => typeName(event.currentTarget.value)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    />
  );
}

type ListProps = {
  folder: string;
  rows: readonly Row[];
  active: string | null;
  naming: Naming | null;
  narrow: boolean;
  touch: boolean;
  onSelect: (path: string) => void;
  onOpen: (row: Row) => void;
};

export function List({
  folder,
  rows,
  active,
  naming,
  narrow,
  touch,
  onSelect,
  onOpen,
}: ListProps) {
  const id = useId();
  const optionId = (index: number) => `${id}-${index}`;
  const list = useRef<HTMLDivElement>(null);
  const at = rows.findIndex((row) => row.path === active);
  const firstVisitor = rows.findIndex((row) => !row.readOnly);

  const move = (index: number) => {
    const row = rows[Math.max(0, Math.min(rows.length - 1, index))];
    if (row === undefined) return;
    onSelect(row.path);
    requestAnimationFrame(() =>
      list.current
        ?.querySelector(`[data-path="${CSS.escape(row.path)}"]`)
        ?.scrollIntoView({ block: "nearest" }),
    );
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // The name field's keys are its own.
    if (event.target !== event.currentTarget) return;
    // Research R13: Up is Backspace, and Cmd+Up on a Mac or Alt+Up elsewhere;
    // Delete is also Cmd+Backspace on a Mac. None is a shell shortcut (FR-007).
    const mac = host().mac;
    const only = (meta: boolean, alt: boolean) =>
      event.metaKey === meta &&
      event.altKey === alt &&
      !event.ctrlKey &&
      !event.shiftKey;
    const chord =
      event.key === "ArrowUp" && (mac ? only(true, false) : only(false, true))
        ? goUp
        : mac && event.key === "Backspace" && only(true, false)
          ? () => askDelete()
          : null;
    if (chord !== null) {
      event.preventDefault();
      return chord();
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const keys: Record<string, () => void> = {
      F2: () => startRename(),
      Delete: () => askDelete(),
      Backspace: goUp,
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
      <div className="files-list-box">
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
            const named =
              naming !== null && naming.path === row.path ? naming : null;
            const refusalId = `${optionId(index)}-refusal`;
            return (
              <div
                key={row.path}
                id={optionId(index)}
                className="files-row"
                role="option"
                aria-selected={index === at}
                title={row.name}
                data-path={row.path}
                data-kind={row.kind}
                data-first-visitor={
                  index === firstVisitor && index > 0 ? "" : undefined
                }
                data-naming={named === null ? undefined : ""}
                onClick={() => (touch ? onOpen(row) : onSelect(row.path))}
                onDoubleClick={() => !touch && named === null && onOpen(row)}
              >
                <Glyph name={row.kind} className="files-kind-glyph" />
                <span className="files-name">
                  {named === null ? row.name : named.typed}
                  {row.kind === "folder" && <span aria-hidden="true">/</span>}
                </span>
                <span
                  className="files-mark"
                  {...(row.readOnly ? { 'data-req': '012-files-app-FR-004' } : {})}
                >
                  {row.readOnly && (
                    <>
                      <Glyph name="lock" />
                      <span>{filesText.readOnly}</span>
                    </>
                  )}
                </span>
                <span className="files-size">
                  {row.items !== undefined
                    ? itemsText(row.items)
                    : row.size !== undefined
                      ? sizeText(row.size)
                      : ""}
                </span>
                <span className="files-time">
                  {row.time === undefined ? "" : timeText(row.time)}
                </span>
                <span className="files-kind" data-req="012-files-app-FR-004">
                  {kind}
                </span>
                {named?.refusal != null && (
                  <p id={refusalId} className="files-refusal">
                    <Glyph name="error" />
                    <span>{refusalText(named.refusal, named.typed)}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
        {/* The name field, over its row's name (D05). */}
        {naming !== null && rows.some((row) => row.path === naming.path) && (
          <div className="files-name-layer">
            <NameField
              naming={naming}
              refusalId={`${optionId(rows.findIndex((row) => row.path === naming.path))}-refusal`}
              list={list}
            />
          </div>
        )}
        {/* The list's focus ring, over the rows, which a scrolling list's own
          outline would sit under (FR-035). */}
        <span className="files-list-ring" aria-hidden="true" />
      </div>
      {rows.length === 0 && <p className="files-empty">{filesText.empty}</p>}
    </div>
  );
}
