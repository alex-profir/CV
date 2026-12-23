// What the status region says after a command (terminal research R13, TERM-028):
// the output's text when it is at most 5 rows at the desktop window's column
// count, else `{command}: {count} {unit}`, counting what the output lists.
import { plainText } from './block.ts';
import type { Announcement, Block, Node } from './block.ts';

const FULL_ROWS = 5;

// The rows a block takes: a line of text wraps every `columns` characters,
// and each line, heading, list item and row takes at least one, as does
// each of `ls`'s names, which are a list.
export function rows(block: Block, columns: number): number {
  const names = block.reduce((sum, node) => sum + (node.kind === 'columns' ? node.cells.length : 0), 0);
  const rest = block.filter((node) => node.kind !== 'columns');
  const lines = rest.length === 0 ? [] : plainText(rest).split('\n');
  return names + lines.reduce((sum, text) => sum + Math.max(1, Math.ceil(text.length / columns)), 0);
}

// What a long output counts, by the first node that lists something; `help`
// counts its standard group's names with its table's (design). Text the
// shell printed counts its lines.
export function counted(block: Block, text = false): Pick<Extract<Announcement, { count: number }>, 'count' | 'unit'> {
  if (text) return { count: plainText(block).split('\n').length, unit: 'lines' };
  const find = <K extends Node['kind']>(kind: K) => block.find((node): node is Extract<Node, { kind: K }> => node.kind === kind);
  const table = find('rows');
  const standard = block.find((node) => node.kind === 'columns' && node.req === 'standard');
  if (table !== undefined) return { count: table.rows.length + (standard?.kind === 'columns' ? standard.cells.length : 0), unit: table.req === 'specs' ? 'specs' : 'commands' };
  const columns = find('columns');
  if (columns !== undefined) return { count: columns.cells.length, unit: 'entries' };
  const entries = block.filter((node) => node.kind === 'heading' && node.depth === 1).length;
  if (entries > 0) return { count: entries, unit: 'entries' };
  const items = find('list');
  if (items !== undefined) return { count: items.items.length, unit: items.req === 'history' ? 'lines' : 'entries' };
  return { count: plainText(block).split('\n').length, unit: 'lines' };
}

export function announce(command: string, block: Block, columns: number): Announcement {
  if (rows(block, columns) <= FULL_ROWS) return { full: plainText(block) };
  return { command, ...counted(block) };
}

// A program's output reaches screen readers in batches (NODE-040): at most one a
// second, of the text since the last one, cut to what can be listened to.
const BATCH_MS = 1000;
const BATCH_CHARS = 1000;

export function batched(say: (text: string) => void) {
  let text = '';
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    timer = null;
    if (text !== '') say(text.slice(-BATCH_CHARS));
    text = '';
  };
  return {
    add(more: string) {
      text += more;
      if (text.length > BATCH_CHARS) text = text.slice(-BATCH_CHARS);
      timer ??= setTimeout(flush, BATCH_MS);
    },
    // At the end: nothing more is said of the output. What's left goes with the
    // end's own words, as a region says only the last of what a turn gives it.
    stop(): string {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      const left = text.slice(-BATCH_CHARS);
      text = '';
      return left;
    },
  };
}
