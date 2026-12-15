// The preview (010-files-app design D03, P04; FR-013, FR-014): a file's
// name and kind, then its text as `cat` shows it, as text and never as
// markup. A site file is read only. A spec shows the heading `cat` shows for
// it (number, name, status, active requirements, the repository's link),
// then the spec's full text from the build's spec text, fetched once.
import { useEffect, useId, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { SpecEntry } from '../../../scripts/spec-list.ts';
import { blockText } from '../terminal/engine/block.ts';
import { counted, fill } from '../../site-text.ts';
import { kindOf, nameOf, siteNode } from '../../files/kinds.ts';
import { entryBytes } from '../../files/store.ts';
import { save, unsaved } from './actions.ts';
import { Editor, SaveButton, SaveState } from './Editor.tsx';
import { filesText } from './files-text.ts';
import { Glyph } from './Glyphs.tsx';
import { host, siteContext, siteTree, specList, specText } from './site.ts';
import type { Preview as PreviewState } from './view.ts';
import { sizeText, timeText } from './words.ts';

type PreviewProps = { preview: PreviewState; shell: 'desktop' | 'mobile'; onClose: () => void };

// A site file's text as `cat` prints it (006 FR-047).
function siteText(path: string): string | null {
  const node = siteNode(path, siteTree());
  return node?.kind === 'file' ? `${node.text ?? blockText(node.show())}\n` : null;
}

function SpecHeading({ entry }: { entry: SpecEntry }) {
  const { text, siteData } = siteContext();
  const href = fill(text.terminal.specs.link, { repository: siteData.repository ?? '', folder: entry.folder });
  return (
    <div className="files-spec-heading" data-req="010-files-app-FR-014">
      <h2>
        <span className="files-spec-number">{entry.number}</span>
        <span aria-hidden="true">{' · '}</span>
        <span className="files-spec-name">{entry.name}</span>
      </h2>
      <p className="files-spec-facts">
        <span className="files-spec-status" data-status={entry.status}>
          {text.terminal.specs.statuses[entry.status]}
        </span>
        <span aria-hidden="true">{' · '}</span>
        <span className="files-spec-count">{fill(counted(text.terminal.specs.requirements, entry.requirements), { n: entry.requirements })}</span>
      </p>
      <a className="files-spec-link" href={href} target="_blank" rel="noopener noreferrer">
        {filesText.openSpec}
        <Glyph name="external" />
      </a>
    </div>
  );
}

function SpecText({ folder }: { folder: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    specText().then(
        (texts) => live && setText(texts[folder] ?? ''),
        () => undefined,
      );
    return () => {
      live = false;
    };
  }, [folder]);
  return (
    <pre className="files-text files-code" tabIndex={0} data-req="010-files-app-FR-014" aria-busy={text === null}>
      {text ?? ''}
    </pre>
  );
}

export function Preview({ preview, shell, onClose }: PreviewProps) {
  const { path } = preview;
  const tree = siteTree();
  const entry = preview.gone === true ? null : host().store.entry(path);
  const stateId = useId();
  const kind = kindOf(path, tree, entry?.kind);
  const site = siteText(path);
  const readOnly = site !== null;
  // A visitor's code file on a phone: read only here, with where it runs (FR-012, P08).
  const codeHere = !readOnly && kind === 'code' && shell === 'mobile';
  const spec = kind === 'spec' ? specList.find((candidate) => candidate.folder === nameOf(path)) : undefined;
  // A file gone elsewhere has no name until Save As gives it one (D11).
  const name = preview.gone === true ? filesText.noName : nameOf(path);
  const editable = preview.gone === true || (entry !== null && entry.kind === 'file' && kind === 'text');
  const changed = editable && unsaved();
  // Cmd+S on a Mac, Ctrl+S elsewhere, while focus is in the preview (R12).
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!editable || event.key.toLowerCase() !== 's' || event.shiftKey || event.altKey || !(host().mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)) return;
    event.preventDefault();
    save();
  };
  return (
    <section className="files-preview" aria-label={name} data-req="010-files-app-FR-013" onKeyDown={onKeyDown}>
      <header className="files-preview-head">
        <button type="button" className="files-button files-back" onClick={onClose}>
          <Glyph name="back" />
          <span>{filesText.back}</span>
        </button>
        <span className="files-preview-name">{name}</span>
        <span className="files-preview-kind">{entry === null || entry.kind === 'folder' ? filesText.kinds[kind] : fill(filesText.previewFacts, { kind: filesText.kinds[kind], size: sizeText(entryBytes(entry)), time: timeText(entry.time) })}</span>
        {readOnly && (
          <span className="files-mark files-preview-mark">
            <Glyph name="lock" />
            <span>{filesText.readOnly}</span>
          </span>
        )}
        {codeHere && (
          <span className="files-mark files-preview-mark">
            <Glyph name="lock" />
            <span>{filesText.readOnlyHere}</span>
          </span>
        )}
        {editable && (
          <span className="files-save-bar">
            <SaveState unsaved={changed} id={stateId} />
            <SaveButton />
          </span>
        )}
        <button type="button" className="files-button files-close-preview" onClick={onClose}>
          {filesText.closePreview}
        </button>
      </header>
      {codeHere && (
        <div className="files-notice" data-tone="info" data-req="010-files-app-FR-012">
          <Glyph name="info" className="files-notice-glyph" />
          <p className="files-notice-text">{filesText.codeOnPhone}</p>
        </div>
      )}
      {spec !== undefined && <SpecHeading entry={spec} />}
      {spec !== undefined ? (
        <SpecText folder={spec.folder} />
      ) : editable ? (
        <Editor preview={preview} saved={entry?.text ?? ''} name={name} stateId={stateId} />
      ) : (
        <pre className="files-text" tabIndex={0}>
          {site ?? entry?.text ?? ''}
        </pre>
      )}
    </section>
  );
}
