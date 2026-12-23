// The spec list (terminal research R10, terminal contracts/site.md The spec
// list): every `specs/<area>.md` read when the site is built, with the
// traceability check's own reader, so a spec's counts are what `npm run
// traceability` reads. It reaches the bundle as the virtual module
// `virtual:cv-spec-list`, which only `src/apps/terminal/data.ts` imports.
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { specArea } from '../../../tools/traceability/src/files.ts';
import { compare } from '../../../tools/traceability/src/report.ts';
import { parseSpec, requirementsOf } from '../../../tools/traceability/src/specs.ts';

export type SpecEntry = {
  // The file's name, 'terminal.md'.
  file: string;
  // The spec's title, 'The Terminal'.
  name: string;
  // Active requirements, as the traceability check counts them.
  requirements: number;
  // Requirements that aren't built yet.
  planned: number;
};

export type SpecList = readonly SpecEntry[];

// The repository this script is part of.
export const REPOSITORY_ROOT = path.resolve(import.meta.dirname, '../../..');

const MODULE = 'virtual:cv-spec-list';
const RESOLVED = `\0${MODULE}`;

export const EMPTY_MESSAGE = 'the spec list is empty';

// The spec files the list reads, in name order.
function specFiles(root: string): string[] {
  let names: string[];
  try {
    names = fs.readdirSync(path.join(root, 'specs'));
  } catch {
    return [];
  }
  return names.filter((name) => specArea(`specs/${name}`) !== undefined).sort(compare);
}

// The list and every listed spec's text, by file name, read in one pass, so a
// spec can't be listed without its text (files research R10).
export function readSpecs(root: string = REPOSITORY_ROOT): { list: SpecList; texts: Readonly<Record<string, string>> } {
  const list: SpecEntry[] = [];
  const texts: Record<string, string> = {};
  for (const file of specFiles(root)) {
    let text: string;
    try {
      text = fs.readFileSync(path.join(root, 'specs', file), 'utf8');
    } catch {
      // The traceability check reports an unreadable spec; the list leaves it out.
      continue;
    }
    const spec = parseSpec(specArea(`specs/${file}`)!, `specs/${file}`, text);
    const states = requirementsOf(spec).map((requirement) => requirement.state);
    list.push({ file, name: spec.title ?? spec.area, requirements: states.filter((state) => state === 'active').length, planned: states.filter((state) => state === 'planned').length });
    texts[file] = text;
  }
  return { list, texts };
}

export const readSpecList = (root: string = REPOSITORY_ROOT): SpecList => readSpecs(root).list;

// Every listed spec's text (FILES-014); throws naming a spec whose text is empty.
export function checkSpecTexts(root: string = REPOSITORY_ROOT): Readonly<Record<string, string>> {
  const { texts } = readSpecs(root);
  for (const [file, text] of Object.entries(texts)) if (text.trim() === '') throw new Error(`the spec ${file} has no text`);
  return texts;
}

// Throws `the spec list is empty` when the root holds no spec: the build ran
// from the wrong root.
export function checkSpecList(root: string = REPOSITORY_ROOT): SpecList {
  const list = readSpecList(root);
  if (list.length === 0) throw new Error(EMPTY_MESSAGE);
  return list;
}

export function specListPlugin(root: string = REPOSITORY_ROOT): Plugin {
  return {
    name: 'cv-spec-list',
    resolveId: (id) => (id === MODULE ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null;
      const list = checkSpecList(root);
      for (const { file } of list) this.addWatchFile(path.join(root, 'specs', file));
      return `export default ${JSON.stringify(list)};`;
    },
  };
}
