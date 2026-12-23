// The requirement IDs the source carries and the specs define, read as the
// traceability check reads them.
import fs from 'node:fs';
import path from 'node:path';
import { listFiles } from '../../../../tools/traceability/src/files.ts';
import { parseSpec, requirementsOf } from '../../../../tools/traceability/src/specs.ts';
import { readUiFile } from '../../../../tools/traceability/src/ui-files.ts';
import { REPO_ROOT } from './copy.ts';

// Every ID of one prefix in a `data-req` of the source under `dir`.
export function carriedIn(dir: string, prefix: string): string[] {
  return listFiles(REPO_ROOT)
    .uiFiles.filter((file) => file.startsWith(`${dir}/`))
    .flatMap((file) => readUiFile(file, fs.readFileSync(path.join(REPO_ROOT, file), 'utf8')).references.map((token) => token.text))
    .filter((id) => id.startsWith(`${prefix}-`));
}

// A spec's requirements that aren't removed.
export function requirementIds(area: string): Set<string> {
  const file = `specs/${area}.md`;
  const spec = parseSpec(area, file, fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'));
  return new Set(requirementsOf(spec).filter((requirement) => requirement.state !== 'removed').map((requirement) => requirement.id));
}
