// A file's kind and where it opens (files research R9, R11;
// files data-model.md File kind and Open target): one rule for Files, the picker
// and the Terminal's `open`. Pure, with only the Terminal's own `folded`, so
// the shell worker and both bundles can import it.
import { folded } from '../apps/terminal/engine/files.ts';
import type { Folder, FsNode } from '../apps/terminal/engine/files.ts';

export const HOME = '/home/guest';

export type FileKind = 'folder' | 'cv' | 'spec' | 'code' | 'text';

export type OpenTarget =
  | { app: 'files'; folder: string; file?: string } // a folder, or a file in the preview
  | { app: 'cv'; section?: string; index?: number } // no section: the start (cv.json)
  | { app: 'playground'; path: string }; // desktop only

const CODE = /\.(?:ts|mts|cts|js|mjs|cjs)$/;

// The files built from a CV section, and the section the CV app shows them in.
const SECTION_FILES: Readonly<Record<string, string>> = { about: 'basics', contact: 'basics', skills: 'skills', languages: 'languages', interests: 'interests' };
const ENTRY_FOLDERS = new Set(['work', 'projects', 'education']);

export const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/';
export const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

// The parts of a path under home, or null for home itself or a path outside it.
function partsOf(path: string): string[] | null {
  if (!path.startsWith(`${HOME}/`)) return null;
  return path.slice(HOME.length + 1).split('/');
}

// The site node at a path, matched as the Terminal matches names (TERM-045).
export function siteNode(path: string, tree: Folder): FsNode | null {
  if (path === HOME) return tree;
  const parts = partsOf(path);
  if (parts === null) return null;
  let node: FsNode = tree;
  for (const part of parts) {
    if (node.kind !== 'folder') return null;
    const next: FsNode | undefined = node.children.find((child) => folded(child.name) === folded(part));
    if (next === undefined) return null;
    node = next;
  }
  return node;
}

// The kind of the entry at `path`: the site's from its place in the tree, a
// visitor's from `entryKind` and its name.
export function kindOf(path: string, tree: Folder, entryKind?: 'file' | 'folder'): FileKind {
  const node = siteNode(path, tree);
  if (node !== null) {
    if (node.kind === 'folder') return 'folder';
    const parts = partsOf(path) ?? [];
    if (parts.length === 2 && folded(parts[0]!) === 'specs') return 'spec';
    if (parts.length === 2 && ENTRY_FOLDERS.has(folded(parts[0]!))) return 'cv';
    if (parts.length === 1 && (node.name === 'cv.json' || node.name in SECTION_FILES)) return 'cv';
    return CODE.test(node.name) ? 'code' : 'text';
  }
  if (entryKind === 'folder') return 'folder';
  return CODE.test(nameOf(path)) ? 'code' : 'text';
}

// Where the entry at `path` opens in this shell (FILES-010 to FILES-014).
export function openTarget(path: string, tree: Folder, shell: 'desktop' | 'mobile', entryKind?: 'file' | 'folder'): OpenTarget {
  const kind = kindOf(path, tree, entryKind);
  const preview: OpenTarget = { app: 'files', folder: parentOf(path), file: path };
  if (kind === 'folder') return { app: 'files', folder: path };
  if (kind === 'code') return shell === 'desktop' ? { app: 'playground', path } : preview;
  if (kind !== 'cv') return preview;
  const node = siteNode(path, tree)!;
  if (node.name === 'cv.json') return { app: 'cv' };
  const parts = partsOf(path)!;
  if (parts.length === 1) return { app: 'cv', section: SECTION_FILES[node.name]! };
  const folder = siteNode(parentOf(path), tree) as Folder;
  return { app: 'cv', section: folder.name, index: folder.children.indexOf(node) };
}
