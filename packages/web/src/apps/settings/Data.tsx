// Data (012-settings design D12 to D16, research R14, contracts/settings-app.md):
// what the site keeps on this device, with sizes, and the two resets, each
// after a question. Reset my files is Files' own, with Files' dialog and
// words, through the files store the shell lends (FR-061); Reset settings
// puts every setting back by the same path as a choice, so the theme change
// animates back and is said as the picker says it, and touches nothing else
// (FR-025, FR-062). The not-kept notice is here and nowhere else (FR-063).
import { useState, useSyncExternalStore } from 'react';
import { defaults, KEY } from '../../settings/core.ts';
import { counted, fill } from '../../site-text.ts';
import { KEPT_KEY } from '../playground/kept.ts';
import { filesText } from '../files/files-text.ts';
import { Frame } from '../files/Frame.tsx';
import { Glyph } from '../files/Glyphs.tsx';
import { sizeText } from '../files/words.ts';
import { host, settingsStore, useKeptWindows, useSettings } from './lent.ts';
import { settingsText } from './settings-text.ts';

const words = settingsText.data;
const HOME = '.settings [data-focus-first]';

const count = (forms: { one: string; other: string }, n: number) => fill(counted(forms, n), { n });

// A key's kept text, or null when nothing is kept or storage can't be read.
function kept(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

type Line = { what: string; value: string | null };

function Cells({ what, value }: Line) {
  return (
    <>
      <span className="settings-data-what">{what}</span>
      <span className="settings-data-size" data-empty={value === null ? '' : undefined}>
        {value ?? words.nothing}
      </span>
    </>
  );
}

const Row = (line: Line) => <li><Cells {...line} /></li>;

export function Data() {
  const files = host().store;
  const shared = useSyncExternalStore(files.subscribe, files.get);
  useSettings();
  const windows = useKeptWindows();
  const [asking, setAsking] = useState<'files' | 'settings' | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const entries = [...shared.entries.values()];
  const folders = entries.filter((entry) => entry.kind === 'folder').length;
  const made = entries.length - folders;
  const playground = kept(KEPT_KEY);
  const settings = kept(KEY);
  const close = () => setAsking(null);
  return (
    <>
      {!settingsStore().kept() && !dismissed && (
        <div className="files-notice" data-tone="warn" data-req="012-settings-FR-063">
          <Glyph name="warn" className="files-notice-glyph" />
          <p className="files-notice-text">{settingsText.notKept}</p>
          <button type="button" className="files-icon-button files-dismiss" aria-label={settingsText.dismiss} onClick={() => setDismissed(true)}>
            <Glyph name="close" />
          </button>
        </div>
      )}
      <div className="settings-field">
        <ul className="settings-data" data-req="012-settings-FR-060">
          <Row what={words.files} value={entries.length === 0 ? null : fill(words.withSize, { count: `${count(words.folders, folders)}, ${count(words.fileCount, made)}`, size: sizeText(shared.bytes) })} />
          <Row what={words.playground} value={playground === null ? null : fill(words.withSize, { count: count(words.programs, 1), size: sizeText(playground.length) })} />
          <Row what={words.settings} value={settings === null ? null : count(words.settingsCount, 5)} />
          {/* The kept layout has no reset of its own: closing windows empties it (FR-079). */}
          <li data-req="012-settings-FR-079">
            <Cells what={words.layout} value={windows === 0 ? null : count(words.windowCount, windows)} />
          </li>
        </ul>
        <p className="settings-note">
          <Glyph name="info" />
          {words.line}
        </p>
      </div>
      <hr className="settings-rule" />
      <div className="settings-row">
        <div>
          <span className="settings-label">{settingsText.resetFiles.label}</span>
          <p className="settings-hint">{settingsText.resetFiles.hint}</p>
        </div>
        <button type="button" className="files-button" data-req="012-settings-FR-061" onClick={() => setAsking('files')}>
          {settingsText.resetFiles.button}
        </button>
      </div>
      <div className="settings-row">
        <div>
          <span className="settings-label">{settingsText.resetSettings.label}</span>
          <p className="settings-hint">{settingsText.resetSettings.hint}</p>
        </div>
        <button type="button" className="files-button" data-req="012-settings-FR-062" onClick={() => setAsking('settings')}>
          {settingsText.resetSettings.button}
        </button>
      </div>
      {asking === 'files' && (
        <Frame
          heading={filesText.resetHeading}
          text={fill(filesText.resetText, { folders: count(filesText.folders, folders), files: count(filesText.files, made) })}
          data-req="012-settings-FR-061"
          home={HOME}
          buttons={[
            { label: filesText.keepThem, run: close, safe: true },
            {
              label: filesText.reset,
              tone: 'danger',
              run: () => {
                files.reset();
                host().announce(filesText.announce.reset);
                close();
              },
            },
          ]}
        />
      )}
      {asking === 'settings' && (
        <Frame
          heading={settingsText.resetSettings.heading}
          text={settingsText.resetSettings.body}
          data-req="012-settings-FR-062"
          home={HOME}
          buttons={[
            { label: settingsText.resetSettings.keep, run: close, safe: true },
            {
              label: settingsText.resetSettings.confirm,
              tone: 'danger',
              run: () => {
                const before = settingsStore().get().palette;
                const { palette } = defaults();
                settingsStore().reset();
                if (before !== palette) host().announce(fill(settingsText.announceTheme, { name: settingsText.presets[palette] }));
                close();
              },
            },
          ]}
        />
      )}
    </>
  );
}
