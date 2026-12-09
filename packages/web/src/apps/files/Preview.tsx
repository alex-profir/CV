// The preview (012-files-app design D03, P04; FR-013, FR-014): a file's
// name and kind, then its text as `cat` shows it, as text and never as
// markup. A site file is read only. A spec shows the heading `cat` shows for
// it (number, name, status, active requirements, the repository's link),
// then the spec's full text from the build's spec text, fetched once.
import { useEffect, useState } from 'react';
import type { SpecEntry } from '../../../scripts/spec-list.ts';
import { blockText } from '../terminal/engine/block.ts';
import { counted, fill } from '../../site-text.ts';
import { kindOf, nameOf, siteNode } from '../../files/kinds.ts';
import { filesText } from './files-text.ts';
import { Glyph } from './Glyphs.tsx';
import { host, siteContext, siteTree, specList } from './site.ts';

type PreviewProps = { path: string; onClose: () => void };

// A site file's text as `cat` prints it (006 FR-047).
function siteText(path: string): string | null {
  const node = siteNode(path, siteTree());
  return node?.kind === 'file' ? `${node.text ?? blockText(node.show())}\n` : null;
}

function SpecHeading({ entry }: { entry: SpecEntry }) {
  const { text, siteData } = siteContext();
  const href = fill(text.terminal.specs.link, { repository: siteData.repository ?? '', folder: entry.folder });
  return (
    <div className="files-spec-heading" data-req="012-files-app-FR-014">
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
    host()
      .specText()
      .then(
        (texts) => live && setText(texts[folder] ?? ''),
        () => undefined,
      );
    return () => {
      live = false;
    };
  }, [folder]);
  return (
    <pre className="files-text files-code" tabIndex={0} data-req="012-files-app-FR-014" aria-busy={text === null}>
      {text ?? ''}
    </pre>
  );
}

export function Preview({ path, onClose }: PreviewProps) {
  const tree = siteTree();
  const entry = host().store.entry(path);
  const kind = kindOf(path, tree, entry?.kind);
  const site = siteText(path);
  const readOnly = site !== null;
  const spec = kind === 'spec' ? specList.find((candidate) => candidate.folder === nameOf(path)) : undefined;
  const name = nameOf(path);
  return (
    <section className="files-preview" aria-label={name} data-req="012-files-app-FR-013">
      <header className="files-preview-head">
        <button type="button" className="files-button files-back" onClick={onClose}>
          <Glyph name="back" />
          <span>{filesText.back}</span>
        </button>
        <span className="files-preview-name">{name}</span>
        <span className="files-preview-kind">{filesText.kinds[kind]}</span>
        {readOnly && (
          <span className="files-mark files-preview-mark">
            <Glyph name="lock" />
            <span>{filesText.readOnly}</span>
          </span>
        )}
        <button type="button" className="files-button files-close-preview" onClick={onClose}>
          {filesText.closePreview}
        </button>
      </header>
      {spec !== undefined && <SpecHeading entry={spec} />}
      {spec !== undefined ? (
        <SpecText folder={spec.folder} />
      ) : (
        <pre className="files-text" tabIndex={0}>
          {site ?? entry?.text ?? ''}
        </pre>
      )}
    </section>
  );
}
