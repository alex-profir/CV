// The status bar (012-files-app design D01): the folder's entry count.
import { itemsText } from './words.ts';

export function StatusBar({ count }: { count: number }) {
  return (
    <footer className="files-status">
      <span className="files-count">{itemsText(count)}</span>
    </footer>
  );
}
