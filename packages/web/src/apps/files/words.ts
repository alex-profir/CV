// Files' words filled in (012-files-app design Site text): the place as the
// Terminal's prompt writes it, counts, sizes and times.
import { counted, fill } from '../../site-text.ts';
import { HOME } from '../../files/kinds.ts';
import { filesText } from './files-text.ts';
import { SPACE } from '../../files/store.ts';
import type { Refusal } from '../../files/store.ts';

export { fill };

// `~`, `~/work` (FR-003).
export const placeOf = (folder: string): string => (folder === HOME ? '~' : `~${folder.slice(HOME.length)}`);

export const itemsText = (n: number): string => fill(counted(filesText.items, n), { n });

// B under 1 KB, then KB with no decimals.
export const sizeText = (bytes: number): string => (bytes < 1024 ? fill(filesText.bytes, { n: bytes }) : fill(filesText.kilobytes, { n: Math.round(bytes / 1024) }));

const DAY = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const DAY_YEAR = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' });

// `Dec 9`, with the year when it isn't this one.
export const timeText = (time: number, now = Date.now()): string => (new Date(time).getFullYear() === new Date(now).getFullYear() ? DAY : DAY_YEAR).format(time);

// An option's accessible name: its name, kind, and read only (FR-036).
export const optionName = (name: string, kind: string, readOnly: boolean): string => fill(readOnly ? filesText.optionNameReadOnly : filesText.optionName, { name, kind });

// Why a name was refused, under the name field (FR-033, FR-034).
export function refusalText(refusal: Refusal, name: string): string {
  if (refusal === 'full') return filesText.notSavedSpace;
  if (refusal === 'missing') return '';
  return fill(filesText.refusals[refusal], { name });
}

// `38 KB of 1 MB used`, and `1 MB of 1 MB used` once the kilobytes round
// to 1,024 (FR-023, D10).
export const spaceText = (bytes: number): string => fill(filesText.spaceUsed, { used: Math.round(bytes / 1024) >= SPACE / 1024 ? filesText.megabyte : sizeText(bytes) });

export { counted };
