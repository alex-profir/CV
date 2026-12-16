// A choice of two or three (012-settings design D09 to D11, wireframes
// Accessibility): a radio group named by its label, the chosen one filled,
// ticked and bold; Arrow keys move and choose, Home and End go to the first
// and last, and only the chosen one is in the tab order.
import { useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { SettingsGlyph } from './Glyphs.tsx';

export type Option<T extends string> = { value: T; label: string };

// The index Arrow, Home or End moves to from `at`, or -1 for another key.
export function moveBy(key: string, at: number, count: number): number {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
  return step === undefined ? -1 : (at + step + count) % count;
}

// Keys for a roving radio group: the moved-to item is chosen and focused.
export function useRoving(count: number, choose: (index: number) => void) {
  const items = useRef<(HTMLElement | null)[]>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>, at: number) => {
    const next = moveBy(event.key, at, count);
    if (next < 0) return;
    event.preventDefault();
    choose(next);
    items.current[next]?.focus();
  };
  const ref = (index: number) => (element: HTMLElement | null) => void (items.current[index] = element);
  return { onKeyDown, ref };
}

export function Choices<T extends string>({ label, hint, options, value, onChoose, 'data-req': req, children }: { label: string; hint: string; options: readonly Option<T>[]; value: T; onChoose: (value: T) => void; 'data-req': string; children?: ReactNode }) {
  const at = Math.max(0, options.findIndex((option) => option.value === value));
  const { onKeyDown, ref } = useRoving(options.length, (index) => onChoose(options[index]!.value));
  const id = `settings-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="settings-field">
      <span className="settings-label" id={`${id}-label`}>
        {label}
      </span>
      <p className="settings-hint" id={`${id}-hint`}>
        {hint}
      </p>
      {children ?? (
        <div className="settings-seg" role="radiogroup" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`} data-req={req}>
          {options.map((option, index) => (
            <button key={option.value} ref={ref(index)} type="button" role="radio" aria-checked={index === at} tabIndex={index === at ? 0 : -1} onClick={() => onChoose(option.value)} onKeyDown={(event) => onKeyDown(event, index)}>
              {index === at && <SettingsGlyph name="check" />}
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
