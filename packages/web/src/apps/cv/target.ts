// The CV app's open target (012-files-app research R11, FR-011): a section,
// or an entry by its index among the section's entries, scrolled into view,
// its heading focused and announced; with no section, the start. The heading
// takes `tabindex="-1"` only while it holds focus.
import { useEffect, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';
import { announce } from '../../os/announce.ts';
import { moveFocus } from '../../os/focus.ts';
import { subscribeTargets, takeTarget, targetFor } from '../targets.ts';

const CV = 'cv';

// The heading a target names inside the CV app's root, or null.
function headingFor(root: HTMLElement, section: string | undefined, index: number | undefined): HTMLElement | null {
  if (section === undefined || section === 'basics') return root.querySelector('h1');
  const heading = root.querySelector<HTMLElement>(`h2#section-${CSS.escape(section)}`);
  if (index === undefined || heading === null) return heading;
  return heading.closest('section')?.querySelectorAll<HTMLElement>('.timeline > li > h3')[index] ?? heading;
}

function show(heading: HTMLElement, start: boolean): void {
  heading.setAttribute('tabindex', '-1');
  heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
  if (start) heading.closest('.window-content, .view-content')?.scrollTo({ top: 0 });
  else heading.scrollIntoView({ block: 'start' });
  moveFocus(heading, true);
  announce(heading.textContent ?? '');
}

// Shows the target the CV app was last opened with, once it has rendered and
// after the shell has moved focus to its window.
export function useCvTarget(root: RefObject<HTMLElement | null>): void {
  const sent = useSyncExternalStore(subscribeTargets, () => targetFor(CV), () => null);
  useEffect(() => {
    if (sent === null || sent.target.app !== 'cv') return undefined;
    const { section, index } = sent.target;
    const frame = requestAnimationFrame(() => {
      const heading = root.current === null ? null : headingFor(root.current, section, index);
      if (heading !== null) show(heading, section === undefined);
      takeTarget(CV, sent.id);
    });
    return () => cancelAnimationFrame(frame);
  }, [sent, root]);
}
