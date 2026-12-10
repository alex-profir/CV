// What Files' bundle knows of the page (012-files-app research R9): the host
// `mount` was given, and the site's own tree, built once with the Terminal's
// `buildFileSystem` from the CV document and site data the shell lends and
// the spec list, so Files' names can't differ from `ls`.
import specList from 'virtual:cv-spec-list';
import { engineContext } from '../terminal/engine/commands.ts';
import type { RunContext } from '../terminal/engine/commands.ts';
import type { Folder } from '../terminal/engine/files.ts';
import { dateRange } from '../../format/dates.ts';
import { locationLine } from '../../format/location.ts';
import { withoutScheme } from '../../format/url.ts';
import { fullText } from '../../shell-text.ts';
import type { FilesHost } from './host.ts';

let given: FilesHost | null = null;
let context: RunContext | null = null;

export function setHost(host: FilesHost): void {
  given = host;
  context = engineContext({ text: fullText, format: { dateRange, locationLine, withoutScheme }, resume: host.resume, siteData: host.siteData, specs: specList, cvJson: JSON.stringify(host.resume, null, 2) });
}

export function host(): FilesHost {
  if (given === null) throw new Error('Files was rendered before mount');
  return given;
}

// The site's tree, and the context its files' blocks are built in.
export const siteTree = (): Folder => siteContext().fs;
export function siteContext(): RunContext {
  if (context === null) throw new Error('Files was rendered before mount');
  return context;
}

export { specList };

// Every spec's text, fetched once in a visit from `#os`'s `data-spec-text`,
// the first time a spec opens. Here, not in the `os` script, which has no
// room to spare (research R1).
let specs: Promise<Readonly<Record<string, string>>> | null = null;
export function specText(): Promise<Readonly<Record<string, string>>> {
  specs ??= fetch(document.getElementById('os')?.dataset['specText'] ?? '').then((response) => {
    if (!response.ok) throw new Error(`the specs' text didn't load: ${response.status}`);
    return response.json() as Promise<Readonly<Record<string, string>>>;
  });
  specs.catch(() => (specs = null));
  return specs;
}
