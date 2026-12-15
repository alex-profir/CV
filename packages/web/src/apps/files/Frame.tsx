// A question inside an app's window (010-files-app design D07 to D09, D20,
// P07, P09, P11): the scrim over that window's content only, focus on the
// safe button, Escape for it, and focus back where it was after, or on
// `home` when that has gone. Focus is never trapped (005 FR-030). Files' and
// the picker's bundles each compile it.
import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

// `safe`: Escape's, and focused at first unless another is `first`, as D20's
// Save is (010-files-app design D20, D26).
export type Button = { label: string; run: () => void; tone?: 'primary' | 'danger'; safe?: boolean; first?: boolean };

// Where focus goes when what had it has gone: an element by selector, or a
// Playground window's own editor (010-files-app FR-050), which a selector
// can't tell from the other windows'.
export type Home = string | (() => void);
export const focusHome = (home: Home) => (typeof home === 'string' ? document.querySelector<HTMLElement>(home)?.focus() : home());

// `data-req` is written on the element by name, so the requirements' reader
// finds a literal one where the dialog is used.
// `toHome`: focus goes to `home` after, not back where it was, as D26's
// Cancel puts it in the editor.
export function Frame({ heading, text, buttons, 'data-req': req, home = '.files [data-focus-home]', toHome = false }: { heading: string; text: ReactNode; buttons: readonly Button[]; 'data-req'?: string; home?: Home; toHome?: boolean }) {
  const id = useId();
  const safe = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    safe.current?.focus();
    return () => {
      // A dialog opened from a menu that has closed finds focus on the page.
      if (!toHome && before?.isConnected === true && before !== document.body) before.focus();
      else focusHome(home);
    };
  }, []);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    buttons.find((button) => button.safe)?.run();
  };
  return (
    <div className="files-scrim">
      <div className="files-dialog" role="dialog" aria-labelledby={`${id}-heading`} aria-describedby={`${id}-text`} data-req={req} onKeyDown={onKeyDown}>
        <h2 id={`${id}-heading`}>{heading}</h2>
        <p id={`${id}-text`}>{text}</p>
        <div className="files-dialog-buttons">
          {buttons.map((button) => (
            <button key={button.label} ref={(buttons.some((each) => each.first) ? button.first : button.safe) === true ? safe : undefined} type="button" className="files-button" data-tone={button.tone} onClick={button.run}>
              {button.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

