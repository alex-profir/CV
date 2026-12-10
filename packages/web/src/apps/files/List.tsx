// The list (012-files-app design D01, D02, P02, P03; research R16): one
// list box with one Tab stop, its active option named by
// `aria-activedescendant`. Each option shows its kind's glyph, its name (a
// folder's with a trailing slash), its kind and "Read only" in words, and a
// visitor's entry's size and time; the visitor's entries follow a hairline.
import { useEffect, useId, useRef } from "react";
import type { FocusEvent, KeyboardEvent } from "react";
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
  optionName,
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

// The name field (D05, D06): the whole name selected, Enter confirms,
// Escape keeps the name it had, and a refusal shows under it in words with
// the typed name kept.
function NameField({
  naming,
  refusalId,
}: {
  naming: Naming;
  refusalId: string;
}) {
  const field = useRef<HTMLInputElement>(null);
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
      field.current
        ?.closest('[role="option"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [naming.refusal]);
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
            const shown = row.kind === "folder" ? `${row.name}/` : row.name;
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
                aria-label={optionName(row.name, kind, row.readOnly)}
                title={row.name}
                data-path={row.path}
                data-kind={row.kind}
                data-first-visitor={
                  index === firstVisitor && index > 0 ? "" : undefined
                }
                data-naming={named === null ? undefined : ""}
                onClick={(event) =>
                  named !== null && event.target instanceof HTMLInputElement
                    ? undefined
                    : touch
                      ? onOpen(row)
                      : onSelect(row.path)
                }
                onDoubleClick={() => !touch && named === null && onOpen(row)}
              >
                <Glyph name={row.kind} className="files-kind-glyph" />
                {named === null ? (
                  <span className="files-name">{shown}</span>
                ) : (
                  <NameField naming={named} refusalId={refusalId} />
                )}
                <span className="files-kind" data-req="012-files-app-FR-004">
                  {kind}
                </span>
                <span
                  className="files-mark"
                  data-req={row.readOnly ? "012-files-app-FR-004" : undefined}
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
        {/* The list's focus ring, over the rows, which a scrolling list's own
          outline would sit under (FR-035). */}
        <span className="files-list-ring" aria-hidden="true" />
      </div>
      {rows.length === 0 && <p className="files-empty">{filesText.empty}</p>}
    </div>
  );
}
