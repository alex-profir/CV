// A folder's rows in Files (files research R9, FILES-002, FILES-004): the
// site's own entries from the Terminal's tree, then the visitor's from the
// store, in the order `ls` lists them: at home the tree's order (TERM-043),
// in the site's other folders their names' order, as TerminalFs reads them.
// In the bundle.
import type { Folder } from '../terminal/engine/files.ts';
import { HOME, kindOf, nameOf, siteNode } from '../../files/kinds.ts';
import type { FileKind } from '../../files/kinds.ts';
import { byCodeUnits, order } from '../../files/names.ts';
import { entryBytes } from '../../files/store.ts';
import type { FilesStore, SiteNames } from '../../files/store.ts';

export type Row = {
  readonly name: string;
  readonly path: string;
  readonly kind: FileKind;
  readonly readOnly: boolean;
  // A visitor's file's bytes, a visitor's folder's entries, and its time.
  readonly size?: number;
  readonly items?: number;
  readonly time?: number;
};

export function listFolder(folder: string, tree: Folder, store: FilesStore): Row[] {
  const site = siteNode(folder, tree);
  const children = site?.kind === 'folder' ? site.children : [];
  const named = folder === HOME ? children : [...children].sort((a, b) => byCodeUnits(a.name, b.name));
  const siteRows: Row[] = named.map((child) => {
    const path = `${folder}/${child.name}`;
    return { name: child.name, path, kind: kindOf(path, tree), readOnly: true };
  });
  const visitorRows: Row[] = store.list(folder).map((entry) => {
    const name = nameOf(entry.path);
    const shared = { name, path: entry.path, kind: kindOf(entry.path, tree, entry.kind), readOnly: false, time: entry.time };
    return entry.kind === 'folder' ? { ...shared, items: store.list(entry.path).length } : { ...shared, size: entryBytes(entry) };
  });
  return order(siteRows, visitorRows);
}

// What the store needs to know of the site's files (files contracts/files-store.md).
export function siteNamesOf(tree: Folder): SiteNames {
  return {
    names: (folder) => {
      const node = siteNode(folder, tree);
      return node?.kind === 'folder' ? node.children.map((child) => child.name) : [];
    },
    isSite: (path) => path !== HOME && siteNode(path, tree) !== null,
  };
}
