// The Terminal on the page's files (012-files-app research R6, contracts/terminal.md
// Worker messages): the real session and shell client, the store in memory, and
// a worker in Node that answers each message as the shell worker does, through
// the real adapter. Lines named `hang` are never answered.
import { describe, expect, test, vi } from 'vitest';
import { createSession } from '../../../src/apps/terminal/session.ts';
import { createShellClient } from '../../../src/apps/terminal/shell-client.ts';
import type { WorkerLike } from '../../../src/apps/terminal/shell-client.ts';
import type { FromWorker, ToWorker } from '../../../src/apps/terminal/shell/protocol.ts';
import { createKeeper } from '../../../src/files/keep.ts';
import { createFilesStore } from '../../../src/files/store.ts';
import type { FilesStore } from '../../../src/files/store.ts';
import { shellFor } from '../../terminal/shell/context.ts';

const HOME = '/home/guest';

// Every text a block shows, in order, one string each.
const texts = (value: unknown): string[] => (Array.isArray(value) ? value.flatMap(texts) : value !== null && typeof value === 'object' ? Object.entries(value).flatMap(([key, inner]) => (key === 'text' && typeof inner === 'string' ? [inner] : texts(inner))) : []);

function nodeWorker(posted: ToWorker[]): WorkerLike {
  const shell = shellFor('every-field');
  // One message at a time, in order, as the worker's queue runs them.
  let queue = Promise.resolve();
  const worker: WorkerLike = {
    onmessage: null,
    onerror: null,
    terminate: () => undefined,
    postMessage(message) {
      posted.push(message);
      if (message.type === 'run' && message.request.line === 'hang') return;
      queue = queue.then(async () => {
        const answer = (data: FromWorker) => worker.onmessage?.({ data });
        if (message.type === 'start') {
          await shell.warm();
          answer({ type: 'ready', site: shell.site() });
        } else if (message.type === 'run') answer({ type: 'result', result: await shell.run(message.request) });
        else if (message.type === 'complete') answer({ type: 'completion', completion: await shell.complete(message.request) });
        else if (message.type === 'write') answer({ type: 'wrote', outcome: await shell.write(message.request) });
        else if (message.type === 'apply') answer({ type: 'applied', id: message.id, files: await shell.apply(message.changes) });
        else {
          if (message.type === 'restore') await shell.restore(message.state, message.files);
          else if (message.type === 'files') await shell.sync(message.files, message.emptyTmp);
          else await shell.reset();
          answer({ type: 'ready' });
        }
      });
    },
  };
  return worker;
}

async function setUp(store: FilesStore = createFilesStore()) {
  const posted: ToWorker[] = [];
  const session = createSession(
    createShellClient(() => nodeWorker(posted)),
    async () => ({ start: () => ({ interrupt: () => undefined, close: () => undefined, files: () => undefined }) }),
    () => 0,
    () => store,
  );
  session.start();
  await vi.waitFor(() => expect(session.get().shell).toBe('ready'));
  // A line's output, once it and every line before it have run.
  const run = async (line: string) => {
    const before = session.get().entries.length;
    session.run(line, 'desktop');
    await vi.waitFor(() => {
      const { running, entries } = session.get();
      if (running !== null || entries.length <= before) throw new Error('still running');
    });
    return texts(session.get().entries.at(-1)!.block);
  };
  const types = () => posted.map((message) => message.type);
  return { session, store, posted, types, run };
}

describe('012-files-app-FR-040: the worker gets the store’s files before each request', () => {
  test('`files` goes before `run`, `complete` and `write` when the store changed since, and not when it didn’t', async () => {
    const { session, store, types, run } = await setUp();
    store.makeFile(HOME, 'a.txt', 'from files\n');
    expect(await run('cat a.txt')).toEqual(['from files']);
    expect(types().slice(-2)).toEqual(['files', 'run']);
    await run('true');
    expect(types().slice(-2)).toEqual(['run', 'run']);

    store.makeFile(HOME, 'b.txt');
    await session.complete('cat b', 5);
    expect(types().slice(-2)).toEqual(['files', 'complete']);
    await session.complete('cat a', 5);
    expect(types().slice(-1)).toEqual(['complete']);

    store.write(`${HOME}/b.txt`, 'changed\n');
    await session.write('c.txt', 'vim\n', false);
    expect(types().slice(-2)).toEqual(['files', 'write']);
  });

  test('a kept ~/Work moves to ~/Work-2 when the Terminal reads the store before Files has (012-files-app-FR-027)', async () => {
    const items = new Map([[`cv-files:${HOME}/Work`, JSON.stringify({ format: 1, kind: 'folder', time: 1 })]]);
    const storage = {
      get length() {
        return items.size;
      },
      key: (index: number) => [...items.keys()][index] ?? null,
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
      clear: () => items.clear(),
    } as Storage;
    const { run } = await setUp(createFilesStore({ keeper: createKeeper(() => storage) }));
    expect(await run('echo Work*')).toEqual(['Work-2']);
    expect([...items.keys()]).toContain(`cv-files:${HOME}/Work-2`);
  });
});

describe('012-files-app-FR-024: what a line changes reaches the store', () => {
  test('only the differences under home, as one `terminal` change; a move is a move', async () => {
    const { store, run } = await setUp();
    store.makeFile(HOME, 'old.txt', 'kept\n');
    await run('true');
    const before = store.get().version;
    await run('echo hi > hello.txt; mkdir d; echo t > /tmp/t; mv old.txt d/new.txt');
    const { version, last, entries } = store.get();
    expect(version).toBe(before + 1);
    expect(last).toMatchObject({ source: 'terminal', removed: [`${HOME}/old.txt`], moved: [{ from: `${HOME}/old.txt`, to: `${HOME}/d/new.txt` }] });
    expect([...entries.keys()].sort()).toEqual([`${HOME}/d`, `${HOME}/d/new.txt`, `${HOME}/hello.txt`]);
    expect(entries.get(`${HOME}/hello.txt`)?.text).toBe('hi\n');
    await run('cat hello.txt');
    expect(store.get().version).toBe(before + 1);
  });

  test('a file Files saved while a line ran keeps Files’ text, and the line’s own new file lands beside it', async () => {
    const { session, store, run } = await setUp();
    store.makeFile(HOME, 'a.txt', 'old\n');
    await run('true');
    const ran = run('cat a.txt > copy.txt; echo line > a2.txt');
    store.write(`${HOME}/a.txt`, 'files\n');
    await ran;
    expect(store.entry(`${HOME}/a.txt`)?.text).toBe('files\n');
    expect(store.entry(`${HOME}/copy.txt`)?.text).toBe('old\n');
    expect(store.entry(`${HOME}/a2.txt`)?.text).toBe('line\n');
    expect(await run('cat a.txt')).toEqual(['files']);
    expect(session.get().cwd).toBe(HOME);
  });
});

describe('012-files-app-FR-026: closing the Terminal, a restart and Reset my files', () => {
  test('closing leaves the store as it is and empties the session’s /tmp', async () => {
    const { session, store, run } = await setUp();
    await run('echo a > a.txt; echo t > /tmp/t');
    expect(session.tmpBytes()).toBe(2);
    session.reset();
    expect(store.entry(`${HOME}/a.txt`)?.text).toBe('a\n');
    expect(session.tmpBytes()).toBe(0);
    expect(await run('cat a.txt; ls /tmp')).toEqual(['a']);
  });

  test('a restarted worker gets `restore` with the store’s home and the session’s /tmp', async () => {
    const { session, store, posted, run } = await setUp();
    await run('echo t > /tmp/t');
    store.makeFile(HOME, 'f.txt', 'F');
    session.run('hang', 'desktop');
    session.cancel();
    const restore = posted.findLast((message) => message.type === 'restore');
    expect(restore?.type === 'restore' && Object.keys(restore.files.files).sort()).toEqual([`${HOME}/f.txt`, '/tmp/t']);
    await vi.waitFor(() => expect(session.get().shell).toBe('ready'));
    expect(await run('cat f.txt /tmp/t')).toEqual(['Ft']);
  });

  test('Reset my files sends `files` with nothing and emptyTmp, keeps output, history and variables, and moves a gone working folder home', async () => {
    const { session, store, posted, run } = await setUp();
    await run('mkdir d; cd d; X=kept; echo t > /tmp/t');
    expect(session.get().cwd).toBe(`${HOME}/d`);
    const { entries, history } = session.get();
    store.reset();
    expect(posted.at(-1)).toEqual({ type: 'files', files: { folders: [], files: {}, bytes: 0, times: {} }, emptyTmp: true });
    expect(session.get().cwd).toBe(HOME);
    expect(session.get().entries).toBe(entries);
    expect(session.get().history).toBe(history);
    expect(await run('echo $X; pwd; ls -A /tmp; ls ~ | grep -c "^d$"')).toEqual(['kept', HOME, '0']);
  });
});
