import fs from 'node:fs';
import path from 'node:path';

export type DonePlan = { key: string; file: string };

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
// header says `status: done`. A folder without a plan holds a ticket nobody
// has started. Any other plan that can't be read is listed with its error code.
export function donePlans(root: string): { plans: DonePlan[]; unreadable: { file: string; code: string }[] } {
  const plans: DonePlan[] = [];
  const unreadable: { file: string; code: string }[] = [];
  const attempt = <T>(file: string, read: () => T): T | null => {
    try {
      return read();
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code ?? 'unknown error';
      if (code !== 'ENOENT' && code !== 'ENOTDIR') unreadable.push({ file, code });
      return null;
    }
  };
  for (const key of (attempt('work', () => fs.readdirSync(path.join(root, 'work'))) ?? []).sort()) {
    const file = `work/${key}/plan.md`;
    const text = attempt(file, () => fs.readFileSync(path.join(root, file), 'utf8'));
    if (text !== null && headerValues(text, 'status').at(-1) === 'done') plans.push({ key, file });
  }
  return { plans, unreadable };
}
