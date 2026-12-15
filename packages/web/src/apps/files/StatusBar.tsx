// The status bar (010-files-app design D01, D10): the folder's entry count,
// and the space the visitor's files and the Terminal's /tmp use of 1 MB
// (FR-023), in words and as a bar: amber from 90%, rose when full.
import type { HTMLAttributes } from 'react';
import { SPACE } from '../../files/store.ts';
import { itemsText, spaceText } from './words.ts';

export function StatusBar({ count, bytes, inert }: { count: number; bytes: number; inert?: HTMLAttributes<HTMLElement>['inert'] }) {
  const share = Math.min(1, bytes / SPACE);
  const level = share >= 1 ? 'full' : share >= 0.9 ? 'high' : undefined;
  return (
    <footer className="files-status" inert={inert}>
      <span className="files-count">{itemsText(count)}</span>
      <span className="files-space" data-level={level} data-req="010-files-app-FR-023">
        <span className="files-space-text">{spaceText(bytes)}</span>
        <span className="files-space-bar" aria-hidden="true">
          <span className="files-space-used" style={{ inlineSize: `${share * 100}%` }} />
        </span>
      </span>
    </footer>
  );
}
