// The page's one store of the visitor's files (010-files-app research R3),
// made on first use with its keeping and its link to other tabs, so nothing is
// read before an app asks (FR-006).
import { createKeeper, pageStorage, tabsListener } from './keep.ts';
import { createFilesStore, filesStore } from './store.ts';
import type { FilesStore } from './store.ts';

export function pageFiles(): FilesStore {
  return filesStore(() => createFilesStore({ keeper: createKeeper(pageStorage), tabs: tabsListener(window, pageStorage) }));
}
