// A view's spec view (inspector contracts/inspector.md The spec view): in place of
// the app's content, in the same scroller, a sticky bar with "Back to
// [view]" and "What's this?", the heading, the lede, the build line, then
// one group per spec once the requirement data is here. About this site's
// view is the shell's own.
import { useRef, useState } from 'react';
import type { Dispatch } from 'react';
import type { SiteData } from '@cv/content';
import { viewOf } from '@cv/os-core';
import type { OsAction, WindowId } from '@cv/os-core';
import { fill, siteText } from '../site-text.ts';
import { retry, useRequirements } from './data.ts';
import { deriveView } from './derive.ts';
import { BuildLine, FailedNote, OfflineNote, UncommittedNote, useOffline } from './Notes.tsx';
import { SpecGroup } from './SpecGroup.tsx';
import { WhatsThisButton, WhatsThisPanel } from './WhatsThis.tsx';

export function SpecView({ view, name, siteData, dispatch }: { view: WindowId; name: string; siteData: SiteData; dispatch: Dispatch<OsAction> }) {
  const text = siteText.inspector;
  const requirements = useRequirements();
  const [whatsThis, setWhatsThis] = useState(false);
  const offline = useOffline();
  const heading = useRef<HTMLHeadingElement>(null);
  // "Try again" leaves with its note, so focus goes to the heading first.
  const onRetry = () => {
    heading.current?.focus();
    retry();
  };
  // About this site lists the shell's own requirements (INSPECT-011).
  const title = view === 'about' ? text.shellName : name;
  const model = requirements.status === 'ready' ? deriveView(requirements.data, viewOf(view), title) : null;
  const content = (
    <>
      <div className="spec-bar">
        <button type="button" className="spec-back" onClick={() => dispatch({ type: 'showApp', view })} data-req="INSPECT-003 INSPECT-017">
          {fill(text.back, { view: name })}
        </button>
        <WhatsThisButton view={view} open={whatsThis} onToggle={() => setWhatsThis((open) => !open)} />
      </div>
      <div className="spec-page">
        <WhatsThisPanel view={view} open={whatsThis} siteData={siteData} />
        <h1 ref={heading} className="spec-heading" tabIndex={-1} data-req="INSPECT-017 INSPECT-018">
          {fill(text.heading, { view: title })}
        </h1>
        <p className="spec-lede">{view === 'about' ? text.ledeShell : fill(text.ledeApp, { view: name })}</p>
        <p className="spec-build" data-req="INSPECT-010 INSPECT-013">
          {model !== null && <BuildLine model={model} siteData={siteData} />}
        </p>
        {model !== null && <UncommittedNote model={model} />}
        {offline && <OfflineNote />}
        {!offline && requirements.status === 'failed' && <FailedNote onRetry={onRetry} />}
        {model?.groups.map((group) => (
          <SpecGroup key={group.spec.area} view={view} group={group} commit={model.version.commit} siteData={siteData} />
        ))}
      </div>
    </>
  );
  const label = fill(text.region, { view: title });
  // `data-req` is written out in each, so traceability reads it: About this site's
  // view is the shell's own (INSPECT-011, INSPECT-012).
  return view === 'about' ? (
    <section
      className="spec-view"
      aria-label={label}
      data-view={view}
      data-req="INSPECT-002 INSPECT-006 INSPECT-011 INSPECT-012 INSPECT-018 INSPECT-020 INSPECT-024"
    >
      {content}
    </section>
  ) : (
    <section
      className="spec-view"
      aria-label={label}
      data-view={view}
      data-req="INSPECT-002 INSPECT-006 INSPECT-018 INSPECT-020 INSPECT-024"
    >
      {content}
    </section>
  );
}
