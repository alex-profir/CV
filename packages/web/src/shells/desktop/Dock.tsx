// The dock (005 contracts/shell.md Desktop shell, FR-011, FR-012, FR-064):
// one item per app that declares the desktop, in APPS order, each with its
// name below its icon at all times and its open mark, a filled dot when
// open and a hollow one when minimized. The state is in the item's name.
// It is one Tab stop with a roving tabindex: Left and Right move, Home and
// End go to the ends, Enter or Space activate. After it, where the browser
// bends content, the lens of its liquid glass, with the SVG filter that bends
// what is behind it by a map at the dock's own size and fringes its colour
// (FR-068 as amended by 012-settings FR-083, research R20).
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { appsFor } from '@cv/os-core';
import { bendsContent, lensMap } from '../../os/lens.ts';
import { DOCK_BEVEL, DOCK_FRINGE, DOCK_LENS, DOCK_RADIUS } from '../../os/metrics.ts';
import type { ShellProps } from '../../os/shell-props.ts';
import { fill, siteText } from '../../site-text.ts';

// The lens's map, drawn at the dock's size; data for the filter, not a
// colour of the design.
function mapImage(width: number, height: number): string {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  canvas.getContext('2d')!.putImageData(new ImageData(lensMap(width, height, DOCK_RADIUS, DOCK_BEVEL), width, height), 0, 0);
  return canvas.toDataURL();
}

// The colour matrices that keep one channel of what is behind, and its alpha.
const KEEP = {
  red: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0',
  green: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0',
  blue: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0',
};

// One channel of what is behind, pushed by the map `scale` px at most.
const channel = (name: keyof typeof KEEP, scale: number) => (
  <>
    <feDisplacementMap in="SourceGraphic" in2="map" scale={Math.round(scale * 100) / 100} xChannelSelector="R" yChannelSelector="G" />
    <feColorMatrix type="matrix" values={KEEP[name]} result={name} />
  </>
);

export function Dock({ state, dispatch, apps }: ShellProps) {
  const items = appsFor(apps, 'desktop');
  const [active, setActive] = useState(0);
  // The lens's map and the size it was drawn at, where the browser bends
  // content: drawn again only when the dock's size changes.
  const dock = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{ image: string; width: number; height: number } | null>(null);
  useEffect(() => {
    const element = dock.current!;
    if (!bendsContent()) return undefined;
    const observer = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = element;
      if (width > 0) setLens((drawn) => (drawn?.width === width && drawn.height === height ? drawn : { image: mapImage(width, height), width, height }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const list = [...event.currentTarget.querySelectorAll<HTMLElement>('.dock-item')];
    const at = list.indexOf(document.activeElement as HTMLElement);
    const go = (index: number) => {
      event.preventDefault();
      const next = (index + list.length) % list.length;
      setActive(next);
      list[next]?.focus();
    };
    if (event.key === 'ArrowRight') go(at + 1);
    else if (event.key === 'ArrowLeft') go(at - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(list.length - 1);
  };

  return (
    <>
      <div ref={dock} className="dock" role="toolbar" aria-label={siteText.desktop.dock} aria-orientation="horizontal" onKeyDown={onKeyDown} data-req="005-os-shell-FR-003 005-os-shell-FR-039 005-os-shell-FR-068">
        {items.map((app, index) => {
          // One item for all an app's windows (010 D25): open while any shows.
          const mine = state.windows.filter((candidate) => candidate.view === app.id);
          const status = mine.length === 0 ? 'closed' : mine.every((window) => window.minimized) ? 'minimized' : 'open';
          const label = status === 'closed' ? app.name : fill(siteText.desktop.dockItem, { app: app.name, state: siteText.desktop.dockStates[status] });
          const Icon = app.Icon;
          return (
            <button
              key={app.id}
              type="button"
              className={`dock-item is-${status}`}
              data-app={app.id}
              aria-label={label}
              tabIndex={index === Math.min(active, items.length - 1) ? 0 : -1}
              onFocus={() => setActive(index)}
              onClick={() => dispatch({ type: 'open', view: app.id as 'cv' })}
              data-req="005-os-shell-FR-011 005-os-shell-FR-012 005-os-shell-FR-064"
            >
              <span className="dock-icon">
                <Icon />
              </span>
              <span className="dock-name">{app.name}</span>
              <span className="open-mark" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {lens !== null && (
        <div className="dock-lens" aria-hidden="true" data-req="005-os-shell-FR-068">
          <svg className="dock-lens-filter" focusable="false">
            <filter id="dock-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feImage href={lens.image} x="0" y="0" width={lens.width} height={lens.height} preserveAspectRatio="none" result="map" />
              {channel('red', DOCK_LENS * (1 + DOCK_FRINGE))}
              {channel('green', DOCK_LENS)}
              {channel('blue', DOCK_LENS * (1 - DOCK_FRINGE))}
              <feBlend in="red" in2="green" mode="screen" />
              <feBlend in2="blue" mode="screen" />
            </filter>
          </svg>
        </div>
      )}
    </>
  );
}
