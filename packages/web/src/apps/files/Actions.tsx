// The Actions menu (010-files-app design D01's `⋯`, P12): New Folder, New
// File, Rename, Delete and Reset my files…, so every action is a tap or a
// click away and none needs a swipe, a long press or a key. On a phone a
// sheet of full-width 44 px items with Cancel; on a desktop a menu under the
// toolbar's `⋯`. Items that can't act here stay reachable and say why
// (FR-034).
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { KeyboardEvent } from 'react';
import { siteText } from '../../site-text.ts';
import { askDelete, askReset, canMakeIn, isVisitor, make, startRename } from './actions.ts';
import { filesText } from './files-text.ts';
import { Glyph } from './Glyphs.tsx';
import { view } from './view.ts';

const words = siteText.files.menu;

export function Actions({ touch }: { touch: boolean }) {
  const state = useSyncExternalStore(view.subscribe, view.get);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const away = (event: PointerEvent) => {
      if (!sheet.current?.contains(event.target as Node) && !button.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  };
  const run = (action: () => void) => () => {
    close(false);
    action();
  };

  const makeable = canMakeIn(state.folder);
  const mine = isVisitor(state.selected);
  const items = [
    { key: 'newFolder', label: words.newFolder, glyph: 'newFolder', off: !makeable, 'data-req': '010-files-app-FR-030', act: () => make('folder') },
    { key: 'newFile', label: words.newFile, glyph: 'newFile', off: !makeable, 'data-req': '010-files-app-FR-030', act: () => make('file') },
    { key: 'rename', label: words.rename, glyph: 'text', off: !mine, 'data-req': '010-files-app-FR-031 010-files-app-FR-033', act: () => startRename() },
    { key: 'delete', label: words.delete, glyph: 'close', off: !mine, 'data-req': '010-files-app-FR-032', act: () => askDelete() },
    { key: 'reset', label: words.reset, glyph: 'warn', off: false, 'data-req': '010-files-app-FR-026', act: askReset },
  ] as const;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const at = list.indexOf(document.activeElement as HTMLElement);
    const step: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 };
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    } else if (event.key === 'Tab') close(false);
    else if (step[event.key] !== undefined) {
      event.preventDefault();
      list[(step[event.key]! + list.length) % list.length]?.focus();
    }
  };

  return (
    <div className="files-actions">
      <button
        ref={button}
        type="button"
        className={touch ? 'files-button files-actions-button' : 'files-tool files-actions-button'}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={touch ? undefined : filesText.actions}
        {...(touch ? { 'data-req': '010-files-app-FR-037' } : {})}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        <Glyph name="more" />
        {touch && <span>{filesText.actions}</span>}
      </button>
      {open && (
        // The phone's Cancel sits under the menu's items, outside the menu,
        // which holds only menu items; the menu's keys work from it too.
        <div className="files-actions-layer" data-touch={touch ? '' : undefined} onKeyDown={onKeyDown}>
          <div ref={sheet} className="files-actions-sheet">
            <div ref={menu} className="files-actions-menu" role="menu" aria-label={filesText.actions}>
              {items.map((item) => (
                <button key={item.key} type="button" role="menuitem" className="files-actions-item" data-action={item.key} aria-disabled={item.off} data-req={item['data-req']} onClick={run(item.act)}>
                  <Glyph name={item.glyph} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            {touch && (
              <button type="button" className="files-button files-actions-cancel" onClick={() => close(true)}>
                {filesText.cancel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
