// One spec's group in a spec view (inspector contracts/inspector.md): its name,
// how many of its requirements are planned when any are, how many the view
// doesn't list, the link to the spec, and the requirements it does list.
import type { SiteData } from '@cv/content';
import type { WindowId } from '@cv/os-core';
import { fileUrl } from '../format/repository.ts';
import { counted, fill, siteText } from '../site-text.ts';
import type { SpecGroupModel } from './derive.ts';
import { Requirement } from './Requirement.tsx';
import { Arrow } from '../cv/Arrow.tsx';

export function SpecGroup({ view, group, commit, siteData }: { view: WindowId; group: SpecGroupModel; commit: string; siteData: SiteData }) {
  const { spec, requirements, notShown } = group;
  const text = siteText.inspector;
  const headingId = `spec-${view}-${spec.area}`;
  const repository = siteData.repository;
  return (
    <section className="spec-group" aria-labelledby={headingId} data-area={spec.area} data-req="INSPECT-006">
      <h2 id={headingId}>
        <span className="spec-title">{spec.title}</span>
        {spec.planned > 0 && (
          <>
            {' '}
            <span className="planned">{fill(text.planned, { n: spec.planned })}</span>
          </>
        )}
      </h2>
      {notShown > 0 && <p className="not-shown">{fill(counted(text.notShown, notShown), { n: notShown })}</p>}
      {repository === undefined || repository === '' ? (
        <span className="open-spec">{text.openSpec}</span>
      ) : (
        <a className="open-spec" href={fileUrl(repository, commit, spec.file)} data-req="INSPECT-010">
          {text.openSpec}
          <Arrow kind="up-right" />
        </a>
      )}
      <ul className="requirements">
        {requirements.map((requirement) => (
          <Requirement key={requirement.id} requirement={requirement} file={spec.file} links={{ repository, commit }} />
        ))}
      </ul>
    </section>
  );
}
