import fs from 'node:fs';
import path from 'node:path';

export type DonePlan = { key: string; file: string; ids: string[] };

// The values of a header line of an asf plan, such as `status`, in order. The
// header runs from the second line to the first blank one, so a line quoted
// further down is not part of it.
export function headerValues(text: string, name: string): string[] {
  const lines = text.split(/\r?\n/).slice(1);
  const end = lines.findIndex((line) => line.trim() === '');
  return lines
    .slice(0, end === -1 ? undefined : end)
    .filter((line) => line.startsWith(`${name}:`))
    .map((line) => line.slice(name.length + 1).trim());
}

// The finished plans of asf's work folders: each `work/<key>/plan.md` whose
// header says `status: done`, with the requirements its `specs:` line names.
export function donePlans(root: string): DonePlan[] {
  let keys: string[];
  try {
    keys = fs.readdirSync(path.join(root, 'work')).sort();
  } catch {
    return [];
  }
  return keys.flatMap((key) => {
    const file = `work/${key}/plan.md`;
    let text: string;
    try {
      text = fs.readFileSync(path.join(root, file), 'utf8');
    } catch {
      return [];
    }
    const value = (name: string) => headerValues(text, name).at(-1) ?? '';
    if (value('status') !== 'done') return [];
    return [{ key, file, ids: value('specs').split(',').map((id) => id.trim()).filter(Boolean) }];
  });
}
