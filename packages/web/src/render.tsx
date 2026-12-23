// The pages' render functions, built by Vite's SSR build and called by
// build-site.ts once per route (cv-page research R1, R2). Each returns a
// complete HTML document. Only the root's `#os` is hydrated (os-shell research
// R1): it is rendered with renderToString, the rest as static markup.
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { shellQuery } from '@cv/os-core';
import type { Resume, SiteData } from '@cv/content';
import { Document } from './pages/Document.tsx';
import type { PageAssets } from './pages/Document.tsx';
import { CvPage } from './pages/CvPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { ShellPage, withShellPicker } from './pages/ShellPage.tsx';
import { NoScript } from './os/NoScript.tsx';
import { Os } from './os/Os.tsx';
import { METRICS } from './os/metrics.ts';
import { APPS } from './apps/index.ts';
import { pageAddress, pageMeta, personData, shellTitle } from './format/meta.ts';
import type { PageIdentity } from './pages/Document.tsx';
import { siteText } from './site-text.ts';

export type { PageAssets };

const DOCTYPE = '<!doctype html>';

// A page's address and the owner's structured data, from the site's origin
// and the CV document (PAGE-017, PAGE-060).
function identity(resume: Resume, siteData: SiteData, routePath: string): PageIdentity {
  return { address: pageAddress(siteData.origin, routePath), structuredData: personData(resume.basics, siteData.origin) };
}

// The site root: the shell, both shells pre-rendered, with the CV window
// open on the desktop, so its first title is the CV's (SHELL-042).
export function renderShell({ resume, siteData, assets, boot }: { resume: Resume; siteData: SiteData; assets: PageAssets; boot?: string }): string {
  const { description } = pageMeta(resume.basics);
  const osHtml = renderToString(<Os resume={resume} siteData={siteData} apps={APPS} />);
  const document = renderToStaticMarkup(
    <ShellPage
        title={shellTitle(resume, siteText.os.views.cv)}
        description={description}
        identity={identity(resume, siteData, '/')}
        assets={assets}
        noScript={<NoScript resume={resume} siteData={siteData} />}
        osHtml={osHtml}
      />,
  );
  return DOCTYPE + withShellPicker(document, shellQuery(METRICS), boot);
}

export function renderCv({ resume, siteData, assets }: { resume: Resume; siteData: SiteData; assets: PageAssets }): string {
  // The name and role as the title, the summary or role as the description
  // (PAGE-036, PAGE-037).
  const { title, description } = pageMeta(resume.basics);
  return (
    DOCTYPE +
    renderToStaticMarkup(
      <Document title={title} description={description} identity={identity(resume, siteData, '/cv')} assets={assets}>
        <CvPage resume={resume} siteData={siteData} />
      </Document>,
    )
  );
}

export function renderNotFound({ siteData, assets }: { siteData: SiteData; assets: PageAssets }): string {
  return (
    DOCTYPE +
    renderToStaticMarkup(
      <Document title={siteText.notFound.label} assets={assets}>
        <NotFoundPage siteData={siteData} />
      </Document>,
    )
  );
}
