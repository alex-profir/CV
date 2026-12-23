// The HTML document both pages share (cv-page contracts/page.md Document). Link
// previews read the same title and description as the browser (PAGE-036), with
// no image. A page with an address declares it as its canonical link and
// og:url, and may carry structured data about the owner (PAGE-017, PAGE-060);
// the not-found page has neither. The description tags are left out when
// there is none, so nothing empty is declared (PAGE-037). The only script with
// code is the service worker's registration, which also starts the
// visit counts on the deployed site.
import type { ReactNode } from 'react';
import { structuredDataText } from '../format/meta.ts';

// `requirements`: the root's requirement data file (inspector research R9), on
// `#os` for the inspector to fetch once the shell is ready.
// `playground`: the Playground engine's manifest and its total size (playground
// contracts/site.md step 4).
export type PageAssets = { css: string[]; scripts: string[]; preloadFonts: string[]; requirements?: string; playground?: { manifest: string; bytes: number }; program?: string; files?: BundleAssets; picker?: BundleAssets; settings?: BundleAssets; wallpaper?: string; build?: string; specText?: string };

// A bundle loaded on first use: its script and its style sheet (files
// contracts/site.md).
export type BundleAssets = { script: string; style: string };

// A page's own address and structured data (PAGE-017, PAGE-060), for both
// documents' heads. Each tag is left out when its value is.
export type PageIdentity = { address?: string | undefined; structuredData?: object | undefined };

export function IdentityTags({ address, structuredData }: PageIdentity) {
  return (
    <>
      {address !== undefined && <link rel="canonical" href={address} />}
      {address !== undefined && <meta property="og:url" content={address} />}
      {structuredData !== undefined && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataText(structuredData) }} />}
    </>
  );
}

export function Document({ title, description, identity, assets, children }: { title: string; description?: string | undefined; identity?: PageIdentity; assets: PageAssets; children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light" />
        <title>{title}</title>
        {description !== undefined && <meta name="description" content={description} />}
        <meta property="og:title" content={title} />
        {description !== undefined && <meta property="og:description" content={description} />}
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary" />
        <IdentityTags {...identity} />
        <link rel="icon" href="data:," />
        {assets.preloadFonts.map((href) => (
          <link key={href} rel="preload" as="font" type="font/woff2" crossOrigin="" href={href} />
        ))}
        {assets.css.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        {assets.scripts.map((src) => (
          <script key={src} type="module" src={src} />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}
