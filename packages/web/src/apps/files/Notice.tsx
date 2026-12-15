// Files' notice (010-files-app design D10 to D15, P10): one line under the
// toolbar with a glyph and a colored edge, its words, its action and a
// dismiss control; one at a time, and only inside Files (FR-022).
import { siteText } from '../../site-text.ts';
import { showTheirs } from './actions.ts';
import { filesText } from './files-text.ts';
import { Glyph } from './Glyphs.tsx';
import type { Notice as NoticeState } from './view.ts';
import { fill } from './words.ts';

type Tone = 'done' | 'warn' | 'error' | 'info';

const SHOWN: Readonly<Record<NoticeState['kind'], { tone: Tone; 'data-req': string }>> = {
  saved: { tone: 'done', 'data-req': '010-files-app-FR-015' },
  full: { tone: 'error', 'data-req': '010-files-app-FR-023' },
  site: { tone: 'info', 'data-req': '010-files-app-FR-034' },
  renamed: { tone: 'info', 'data-req': '010-files-app-FR-027' },
  notKept: { tone: 'warn', 'data-req': '010-files-app-FR-022' },
  unreadable: { tone: 'error', 'data-req': '010-files-app-FR-028' },
  changed: { tone: 'warn', 'data-req': '010-files-app-FR-017' },
  gone: { tone: 'warn', 'data-req': '010-files-app-FR-017' },
  folderGone: { tone: 'info', 'data-req': '010-files-app-FR-024' },
};

function words(notice: NoticeState): string {
  switch (notice.kind) {
    case 'saved':
      return fill(filesText.savedNotice, { name: notice.name });
    case 'full':
      return filesText.notSavedSpace;
    case 'site':
      return fill(filesText.siteEntry, { name: notice.name });
    case 'renamed':
      return fill(filesText.namesChanged, { name: notice.name, newName: notice.newName });
    case 'notKept':
      return filesText.notKept;
    case 'unreadable':
      return filesText.unreadable;
    case 'changed':
      return fill(siteText.files.fileChanged, { name: notice.name });
    case 'gone':
      return fill(siteText.files.fileGone, { name: notice.name });
    case 'folderGone':
      return fill(filesText.folderGone, { name: notice.name, place: notice.place });
  }
}

export function Notice({ notice, onDismiss, onReset, inert }: { notice: NoticeState; onDismiss: () => void; onReset: () => void; inert?: boolean }) {
  const { tone, 'data-req': req } = SHOWN[notice.kind];
  return (
    <div className="files-notice" data-tone={tone} data-kind={notice.kind} data-req={req} inert={inert}>
      <Glyph name={tone} className="files-notice-glyph" />
      <p className="files-notice-text">{words(notice)}</p>
      {notice.kind === 'changed' && (
        <button type="button" className="files-button" onClick={showTheirs}>
          {filesText.showTheirs}
        </button>
      )}
      {notice.kind === 'unreadable' && (
        <button type="button" className="files-button" data-req="010-files-app-FR-026" onClick={onReset}>
          {filesText.resetAction}
        </button>
      )}
      <button type="button" className="files-icon-button files-dismiss" aria-label={filesText.dismiss} onClick={onDismiss}>
        <Glyph name="close" />
      </button>
    </div>
  );
}
