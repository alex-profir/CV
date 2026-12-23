// The page's title and description, for the browser tab and link previews
// (PAGE-036, PAGE-037, cv-page research R10, cv-page data-model.md Page title and description).
import type { ResumeBasics } from '@cv/content';
import { present } from '../cv/join.tsx';
import { siteText } from '../site-text.ts';

export type PageMeta = { title: string; description?: string };

// Shown the same way the page shows it, so the title and the h1 agree.
const shown = (value: string | undefined): value is string => present(value);

// The name and the role joined by the title separator, or whichever is
// present, else the site heading. The description is the summary, else the
// role; with neither, none is declared.
export function pageMeta(basics: ResumeBasics | undefined): PageMeta {
  const { name, label, summary } = basics ?? {};
  const parts = [name, label].filter(shown);
  const title = parts.length === 0 ? siteText.siteHeading : parts.join(siteText.titleSeparator);
  const description = shown(summary) ? summary : shown(label) ? label : undefined;
  return description === undefined ? { title } : { title, description };
}

// The site's name: the CV document's name, else the site heading, as /cv's
// h1 (SHELL-066, cv-page data-model.md Site name and title).
export function siteName(resume: { basics?: ResumeBasics | undefined }): string {
  const name = resume.basics?.name;
  return shown(name) ? name : siteText.siteHeading;
}

// The shell's page title: the focused window's or open app's name, then
// the site name, or the site name alone (SHELL-042).
export function shellTitle(resume: { basics?: ResumeBasics | undefined }, appName?: string): string {
  const site = siteName(resume);
  return appName === undefined ? site : `${appName}${siteText.os.titleSeparator}${site}`;
}

// A page's full public address: the site's origin, then the route's path
// (PAGE-017, PAGE-060). None without an origin, so nothing is declared
// before the site has one.
export function pageAddress(origin: string | undefined, routePath: string): string | undefined {
  return shown(origin) ? `${origin}${routePath}` : undefined;
}

// Who the site is about, as schema.org structured data, so a search engine
// can tie the owner's name to the site (PAGE-060). Built from the CV document
// alone: the name, the role and the profile links. The email is left out.
// None without a name or an origin.
export function personData(basics: ResumeBasics | undefined, origin: string | undefined): object | undefined {
  const { name, label, profiles } = basics ?? {};
  if (!shown(name) || !shown(origin)) return undefined;
  const sameAs = (profiles ?? []).map((profile) => profile.url).filter(shown);
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    ...(shown(label) ? { jobTitle: label } : {}),
    url: `${origin}/`,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

// Structured data as the text of a script element: `<` escaped, so no value
// can close the element early.
export function structuredDataText(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
