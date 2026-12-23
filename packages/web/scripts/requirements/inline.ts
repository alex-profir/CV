// A requirement's text as a tree of inline nodes (inspector research R7,
// inspector data-model.md Inline). Nothing here makes markup: the browser renders every
// node as React text, so a spec can't put HTML in the page. Only the marks
// the specs use are read; anything else stays text, as written.
import path from 'node:path';

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'strong' | 'em' | 's'; children: Inline[] }
  | { kind: 'link'; href: string; children: Inline[] }
  | { kind: 'file'; path: string; children: Inline[] }
  | { kind: 'ref'; area: string; id: string; line: number };

export type InlineContext = {
  // The spec the text is from, from the repository root: 'specs/os-shell.md'.
  file: string;
  // Where each requirement is defined.
  places: ReadonlyMap<string, { area: string; line: number }>;
};

type Mark = '**' | '~~' | '*' | '_';

const REFERENCE = /^[A-Z][A-Z0-9]{1,9}-\d{3}(?![\w-])/;
const WORD = /[\p{L}\p{N}_]/u;
const SPACE = /\s/;

const isWord = (char: string | undefined) => char !== undefined && WORD.test(char);
const isSpace = (char: string | undefined) => char === undefined || SPACE.test(char);

// The code span whose opening backtick run starts at `start`: its end and
// its text, or null when no run of the same length closes it.
function codeSpan(text: string, start: number): { end: number; code: string } | null {
  let open = start;
  while (text[open] === '`') open += 1;
  const size = open - start;
  for (let at = open; at < text.length; ) {
    const next = text.indexOf('`', at);
    if (next === -1) return null;
    let end = next;
    while (text[end] === '`') end += 1;
    if (end - next === size) {
      let code = text.slice(open, next);
      // As CommonMark: one space each side is dropped, so a span can start
      // or end with a backtick.
      if (code.length > 2 && code.startsWith(' ') && code.endsWith(' ') && code.trim() !== '') code = code.slice(1, -1);
      return { end, code };
    }
    at = end;
  }
  return null;
}

// The index of the bracket or parenthesis closing the one at `start`, or -1.
function closing(text: string, start: number, open: string, close: string): number {
  let depth = 0;
  for (let at = start; at < text.length; at += 1) {
    if (text[at] === '`') {
      at = (codeSpan(text, at)?.end ?? at + 1) - 1;
      continue;
    }
    if (text[at] === open) depth += 1;
    if (text[at] === close && --depth === 0) return at;
  }
  return -1;
}

// A link target from a spec: an http or https address, or a repository path
// resolved from the spec's folder. Anything else is null.
function target(address: string, specDir: string): { kind: 'link'; href: string } | { kind: 'file'; path: string } | null {
  if (/^https?:\/\/\S+$/i.test(address)) return { kind: 'link', href: address };
  if (/^[a-z][a-z0-9+.-]*:/i.test(address) || address.startsWith('/') || address.startsWith('#') || address.startsWith('\\')) return null;
  const file = address.replace(/[?#].*$/, '');
  if (file === '') return null;
  const resolved = path.posix.normalize(path.posix.join(specDir, file));
  return resolved.startsWith('../') || resolved === '..' || path.posix.isAbsolute(resolved) ? null : { kind: 'file', path: resolved };
}

export function parseInline(text: string, context: InlineContext): Inline[] {
  // Positions where a mark was looked for and never closed, so a text full
  // of lone marks is read in linear passes, not exponential ones.
  const unclosed = new Set<string>();

  // Whether the mark at `at` can open or close emphasis there.
  const opens = (mark: Mark, at: number) => {
    if (isSpace(text[at + mark.length])) return false;
    return mark !== '_' || !isWord(text[at - 1]);
  };
  const closes = (mark: Mark, at: number) => {
    if (isSpace(text[at - 1])) return false;
    return mark !== '_' || !isWord(text[at + 1]);
  };
  const markAt = (at: number): Mark | null => {
    if (text.startsWith('**', at)) return '**';
    if (text.startsWith('~~', at)) return '~~';
    if (text[at] === '*' || text[at] === '_') return text[at] as Mark;
    return null;
  };

  // The nodes from `start` until `closer` closes them, or the text's end
  // when there's no closer. Null when the closer never comes.
  const parse = (start: number, end: number, closer: Mark | null): { nodes: Inline[]; end: number } | null => {
    if (closer !== null && unclosed.has(`${start}:${closer}`)) return null;
    const nodes: Inline[] = [];
    let buffer = '';
    const flush = () => {
      if (buffer !== '') nodes.push({ kind: 'text', text: buffer });
      buffer = '';
    };
    let at = start;
    while (at < end) {
      const char = text[at]!;
      const mark = markAt(at);
      if (closer !== null && mark !== null && text.startsWith(closer, at) && (closer.length === 2 || mark.length === 1 || mark === closer) && closes(closer, at)) {
        flush();
        return { nodes, end: at + closer.length };
      }
      if (char === '`') {
        const span = codeSpan(text, at);
        if (span !== null && span.end <= end) {
          flush();
          nodes.push({ kind: 'code', text: span.code });
          at = span.end;
        } else {
          let run = at;
          while (text[run] === '`') run += 1;
          buffer += text.slice(at, run);
          at = run;
        }
        continue;
      }
      if (mark !== null && opens(mark, at)) {
        const inner = parse(at + mark.length, end, mark);
        if (inner !== null) {
          flush();
          nodes.push({ kind: mark === '**' ? 'strong' : mark === '~~' ? 's' : 'em', children: inner.nodes });
          at = inner.end;
          continue;
        }
        buffer += mark;
        at += mark.length;
        continue;
      }
      if (char === '[') {
        const close = closing(text, at, '[', ']');
        const parenClose = close !== -1 && close < end && text[close + 1] === '(' ? closing(text, close + 1, '(', ')') : -1;
        const address = parenClose === -1 || parenClose >= end ? '' : text.slice(close + 2, parenClose);
        const resolved = address === '' || /\s/.test(address) ? null : target(address, path.posix.dirname(context.file));
        if (resolved !== null) {
          flush();
          const children = parse(at + 1, close, null)!.nodes;
          nodes.push(resolved.kind === 'link' ? { kind: 'link', href: resolved.href, children } : { kind: 'file', path: resolved.path, children });
          at = parenClose + 1;
          continue;
        }
        if (address !== '') {
          // A link with another scheme stays text, as written.
          buffer += text.slice(at, parenClose + 1);
          at = parenClose + 1;
          continue;
        }
      }
      const boundary = !/[\w-]/.test(text[at - 1] ?? ' ');
      const id = boundary ? REFERENCE.exec(text.slice(at, end))?.[0] : undefined;
      const place = id === undefined ? undefined : context.places.get(id);
      if (id !== undefined && place !== undefined) {
        flush();
        nodes.push({ kind: 'ref', area: place.area, id, line: place.line });
        at += id.length;
        continue;
      }
      buffer += char;
      at += 1;
    }
    if (closer !== null) {
      unclosed.add(`${start}:${closer}`);
      return null;
    }
    flush();
    return { nodes, end };
  };

  return merge(parse(0, text.length, null)!.nodes);
}

// Adjacent text nodes joined, at every depth.
function merge(nodes: Inline[]): Inline[] {
  const merged: Inline[] = [];
  for (const node of nodes) {
    const last = merged.at(-1);
    if (node.kind === 'text' && last?.kind === 'text') merged[merged.length - 1] = { kind: 'text', text: last.text + node.text };
    else merged.push('children' in node ? { ...node, children: merge(node.children) } : node);
  }
  return merged;
}
