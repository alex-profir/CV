// The specs of a repository, for tests that compare what the site lists with
// what `specs/` holds.
import fs from 'node:fs';
import path from 'node:path';
import { specArea } from '../../../../tools/traceability/src/files.ts';

// Every spec of `specs/`, in file-name order. Other files there, such as asf's
// `_questions.md`, are no specs.
export const specFiles = (root: string): string[] =>
  fs
    .readdirSync(path.join(root, 'specs'))
    .filter((name) => specArea(`specs/${name}`) !== undefined)
    .sort();
