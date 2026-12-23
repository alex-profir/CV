# The CV as a PDF
prefix: PDF
code: packages/web/scripts/cv-pdf.ts, packages/web/src/cv/Intro.tsx, packages/web/src/format/file-name.ts, packages/web/test/pdf.test.ts, tools/site-check/src/parts/pdf.ts, tools/site-check/test/pdf.test.ts

A link on `/cv` that downloads the CV as a PDF, for recruiters who file CVs. The build prints the
PDF from `/cv` itself, so the two always match.

**Shells**: neither. The link is on `/cv` only, at phone and desktop widths. Each shell's CV app
shows the CV with no download link, and the Terminal has no command for it (PDF-005).

**Offline**: after one complete online visit, the link downloads the PDF stored with the page
(PDF-031). The first visit needs the network, to fetch the site. Without a stored PDF the browser
shows its own message and `/cv` stays as it was (PDF-032).

## The link

### PDF-001 Download link in the intro
`/cv` MUST show a download link in its intro block, placed as the approved mockup places it. The
link's text MUST come from the site text and name the action and the format ("Download PDF"), so its
purpose is clear from its own text (PAGE-013).

### PDF-002 Plain link, with or without scripting
The link MUST be a plain link to the site's PDF of the CV that downloads it with scripting turned
off, and MUST behave the same with scripting on.

### PDF-003 File named after the owner
The link MUST suggest a file name built from the owner's name in the CV document: its words joined
by hyphens, followed by a suffix from the site text, giving `Alex-Profir-CV.pdf` for "Alex Profir".
Accented letters MUST be kept, and characters a file name can't hold (such as `/`, `\` and `:`) MUST
be dropped. With no name in the CV document, the suggested name MUST be the site text's fallback,
`CV.pdf`. No part of the owner's name is written anywhere but the CV document.

### PDF-004 Link left out of print
The link is a site element. It MUST be left out of print, and so out of the PDF.

### PDF-005 No PDF in the shells
The link MUST appear on `/cv` only. The OS shell's CV app and the Terminal MUST show no link and
offer no command for the PDF.

### PDF-006 Only site element inside main
The download link MUST sit in the intro block, inside the page's main landmark, and MUST be the only
site element there. Every other site element sits outside the main landmark (PAGE-025).

## The PDF

### PDF-010 Served at /cv.pdf
The site MUST serve the CV as a PDF at `/cv.pdf`, with a PDF content type. The site MUST NOT force a
download: opened directly, the browser shows or saves the PDF as it chooses.

### PDF-011 Same content as the print view
The PDF MUST be the print view of the `/cv` page built in the same build: the same text in the same
order, every link's address shown as print shows it (PAGE-033), and no site element. It MUST hold
every shown field of the CV document that `/cv` shows.

### PDF-012 Clean A4 pages
The PDF MUST be on A4 pages, with a margin on every side, no text cut off at a page edge and no
section or entry heading as the last line of a page (PAGE-032, PAGE-034). It MUST carry no header,
footer, date, address or page number of its own or of the renderer's.

### PDF-013 Selectable text and working links
The PDF's text MUST be real text, selectable, searchable and extractable in reading order, and each
link in it MUST open its address.

### PDF-014 Title, author and language
The PDF MUST carry the page's title (the owner's name and role, PAGE-036) as its document title, the
owner's name as its author, and English as its language.

### PDF-015 Structure for assistive technology
The PDF MUST expose its structure to assistive technology: its headings, lists and reading order,
matching the page's.

### PDF-016 Embedded fonts, limited size
The PDF MUST use the design's fonts, embedded, so it looks the same on any reader's machine, and
MUST be no larger than 1,000,000 bytes, so storing it for offline use costs little.

## How the PDF is made

### PDF-020 Printed during the site build
The PDF MUST be produced as part of the site build, from the built `/cv` page, with no separate step
for the owner. When it can't be produced (the renderer can't start, the page fails to render, or the
result is missing or empty), the build MUST fail with a message naming the cause, so a site with a
dead link is never published.

### PDF-021 (removed)

## Serving and offline

### PDF-030 Newest version on every request
`/cv.pdf` MUST be served so that every online request checks for a newer version, as `/cv` is, so
the first download after a new version is published is the new PDF. Unknown paths MUST still answer
as not found (PAGE-019). Only the exact path `/cv.pdf` serves the PDF: `/cv.pdf/` and `/CV.pdf` are
unknown paths.

### PDF-031 Stored offline with the page
The PDF MUST be stored with the rest of the site after one complete online visit to `/cv` or the
site root, as part of the same complete version as the page (PAGE-039). Offline, the link MUST
download the PDF of the stored page's version.

### PDF-032 Offline without a stored PDF
When the PDF isn't stored (offline storage unavailable, or no complete online visit yet), activating
the link offline MUST leave `/cv` as it was; the browser's own failed-download or offline message is
shown.

## The checks

### PDF-040 Check of the built PDF
The checks on the built site (PAGE-048) MUST also confirm that `/cv.pdf` is served with a PDF
content type and the caching of PDF-030; that the PDF holds every shown field of the CV document in
the page's order, read from the CV document and not from a hand-written list; that it holds no site
element's text; that its pages are A4; that its title, author and language are those of PDF-014; and
that it is within PDF-016's size. Each failure MUST name what failed, as PAGE-058 asks.

### PDF-041 Offline check of the download
The offline check (PAGE-053) MUST also, after one online visit, turn the network off, activate the
link on `/cv` and confirm that the PDF of the stored version is delivered.

### PDF-042 Page checks with the link present
The keyboard, accessibility and Lighthouse checks of `/cv` (PAGE-050, PAGE-051, PAGE-054) MUST pass
with the link present, at phone and desktop widths.
