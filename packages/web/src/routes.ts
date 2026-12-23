// The site's addresses, in one place (cv-page research R3, cv-page data-model.md Route
// table). The build copies the table into the site manifest, and the local
// server, the service worker and the checks all answer from it. Pure: no
// Node or DOM import.
import { deepFreeze } from './freeze.ts';

export type PageRoute = { path: string; aliases: string[]; file: string };

export type RedirectRoute = { from: string; to: string; status: number };

export type NotFoundRoute = { file: string; status: number };

export type Routes = {
  pages: PageRoute[];
  redirects: RedirectRoute[];
  notFound: NotFoundRoute;
};

export type SiteManifest = {
  version: string;
  routes: Routes;
  files: { path: string; hash: string; type: string }[];
};

export type RouteMatch =
  | { kind: 'page'; file: string }
  | { kind: 'redirect'; to: string; status: number }
  | { kind: 'not-found'; file: string; status: number };

// The root is the OS shell (os-shell research R14). The redirect type stays: the
// server, the worker and the checks read it.
export const ROUTES: Routes = deepFreeze({
  pages: [
    { path: '/', aliases: [], file: 'index.html' },
    { path: '/cv', aliases: ['/cv/'], file: 'cv.html' },
  ],
  redirects: [],
  notFound: { file: '404.html', status: 404 },
});

// The CV as a PDF, made by the build from the built /cv (cv-pdf research R8).
// A served file, not a page: `ROUTES.pages` doesn't list it. The build, the
// page, the worker and the checks all read the path from here.
export const CV_PDF = { path: '/cv.pdf', file: 'cv.pdf' } as const;

// The PDF's margin on every side, in inches: Chromium's own print default, a
// renderer setting rather than a design value (cv-pdf research R3). The build
// prints with it, and the site check's pdf part measures against it.
export const CV_PDF_MARGIN_INCHES = 0.4;

// What a path answers. `pathname` has no query string or fragment: the
// caller strips them. Matching is exact, so `/cv.html` and `/cv/x` are
// not found.
export function resolveRoute(routes: Routes, pathname: string): RouteMatch {
  for (const page of routes.pages) {
    if (page.path === pathname || page.aliases.includes(pathname)) return { kind: 'page', file: page.file };
  }
  for (const redirect of routes.redirects) {
    if (redirect.from === pathname) return { kind: 'redirect', to: redirect.to, status: redirect.status };
  }
  return { kind: 'not-found', file: routes.notFound.file, status: routes.notFound.status };
}
