// The page's side of the shell worker (terminal research R26, R34,
// terminal contracts/shell-worker.md Timing): one client per visit, outside React.
// The worker starts when the Terminal first opens, never before (TERM-070),
// runs one line at a time, and is replaced by a new one, restored from the
// last state and files, when a line outruns the watchdog or the visitor
// presses Ctrl+C (TERM-069, TERM-075).
import { INITIAL_STATE, NO_FILES } from './shell/protocol.ts';
import type { Completion, FromWorker, Limit, RunRequest, RunResult, ShellState, ToWorker, VisitorFiles, WriteOutcome, WriteRequest } from './shell/protocol.ts';
import type { FileChanges } from './program/messages.ts';
import { homeOf, joined, tmpOf } from './files-sync.ts';

// The contract's numbers, not design values.
export const TIMING = {
  // No `ready` after `start`: the failure line.
  ready: 10_000,
  // No answer to `run`: 1 s past the shell's own 5 s limit.
  run: 6_000,
  // No answer to `complete` or `write`: nothing runs, so no restart.
  answer: 2_000,
};

export type ClientStatus = 'idle' | 'loading' | 'ready' | 'failed';

// What the client needs of a worker, so a test can give it a fake.
export type WorkerLike = {
  postMessage(message: ToWorker): void;
  terminate(): void;
  onmessage: ((event: { data: FromWorker }) => void) | null;
  onerror: ((event: unknown) => void) | null;
};

export type ShellClient = {
  status(): ClientStatus;
  subscribe(listener: () => void): () => void;
  // Starts the worker, once; again only through `retry`.
  start(): void;
  retry(): void;
  run(request: RunRequest): Promise<RunResult>;
  // Stops the running line at once (TERM-075): the result is the line
  // stopped, its state as before it.
  cancel(): void;
  reset(): void;
  write(request: WriteRequest): Promise<WriteOutcome>;
  // Tab: null while a line runs or the shell isn't ready, when a later Tab
  // replaced this one, or with no answer in time.
  complete(line: string, cursor: number): Promise<Completion | null>;
  // A program's end (terminal-node contracts/program.md): what a restarted worker is given.
  setStatus(state: ShellState): void;
  // What it changed; the files after, or null with no shell to answer.
  apply(id: number, changes: FileChanges): Promise<VisitorFiles | null>;
  // The page's files under home in place of the worker's (files
  // research R6), `/tmp` kept unless `emptyTmp`. False when no worker is
  // ready to take them: nothing was sent.
  sync(files: VisitorFiles, emptyTmp: boolean): boolean;
  // What a restarted worker is given, in place of the last files it had: the
  // store's home and the session's `/tmp`.
  setRestore(files: () => VisitorFiles): void;
  // The worker's protected paths under home, once it is ready (FILES-027).
  site(): readonly string[] | null;
};

type Pending = { request: RunRequest; resolve: (result: RunResult) => void; timer: ReturnType<typeof setTimeout> };

const newWorker = (): WorkerLike => new Worker(new URL('./shell/worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike;

// A stopped line: nothing it printed, the state as it was (TERM-069).
const stopped = (request: RunRequest, limit: Limit | null): RunResult => ({
  id: request.id,
  stdout: '',
  stderr: '',
  status: 130,
  recorded: [],
  effects: [],
  end: 'limit',
  ...(limit === null ? {} : { limit }),
  state: request.state,
});

export function createShellClient(makeWorker: () => WorkerLike = newWorker): ShellClient {
  let worker: WorkerLike | null = null;
  let status: ClientStatus = 'idle';
  let readyTimer: ReturnType<typeof setTimeout> | null = null;
  let pending: Pending | null = null;
  let completing: { id: number; resolve: (completion: Completion | null) => void; timer: ReturnType<typeof setTimeout> } | null = null;
  let completeIds = 0;
  const writes = new Map<number, { path: string; resolve: (outcome: WriteOutcome) => void; timer: ReturnType<typeof setTimeout> }>();
  const applies = new Map<number, (files: VisitorFiles | null) => void>();
  // What a restarted worker is given back (terminal research R26).
  let state: ShellState | null = null;
  let files: VisitorFiles = NO_FILES;
  let restoring: (() => VisitorFiles) | null = null;
  let site: readonly string[] | null = null;
  const listeners = new Set<() => void>();

  const setStatus = (next: ClientStatus) => {
    if (next === status) return;
    status = next;
    for (const listener of listeners) listener();
  };

  const clearReady = () => {
    if (readyTimer !== null) clearTimeout(readyTimer);
    readyTimer = null;
  };

  // The worker is gone: a running line ends with nothing, its state as
  // before it, and a waiting Tab or write gets no answer, so the failure
  // line and its `try again` show at once rather than after the watchdog.
  const fail = () => {
    clearReady();
    worker?.terminate();
    worker = null;
    setStatus('failed');
    if (pending !== null) {
      const { request, resolve, timer } = pending;
      clearTimeout(timer);
      pending = null;
      resolve(stopped(request, null));
    }
    if (completing !== null) {
      const { resolve, timer } = completing;
      clearTimeout(timer);
      completing = null;
      resolve(null);
    }
    for (const [id, { path, resolve, timer }] of writes) {
      clearTimeout(timer);
      resolve({ id, ok: false, error: 'cant-open', path });
    }
    writes.clear();
    for (const answer of applies.values()) answer(null);
    applies.clear();
  };

  const onMessage = (message: FromWorker) => {
    if (message.type === 'ready') {
      if (message.site !== undefined) site = message.site;
      clearReady();
      setStatus('ready');
      return;
    }
    if (message.type === 'failed') {
      fail();
      return;
    }
    if (message.type === 'completion') {
      if (completing === null || message.completion.id !== completing.id) return;
      const { resolve, timer } = completing;
      clearTimeout(timer);
      completing = null;
      resolve(message.completion);
      return;
    }
    if (message.type === 'wrote') {
      const waiting = writes.get(message.outcome.id);
      if (waiting === undefined) return;
      clearTimeout(waiting.timer);
      writes.delete(message.outcome.id);
      if (message.outcome.ok) files = message.outcome.files;
      waiting.resolve(message.outcome);
      return;
    }
    if (message.type === 'applied') {
      files = message.files;
      applies.get(message.id)?.(message.files);
      applies.delete(message.id);
      return;
    }
    if (message.type !== 'result' || pending === null || message.result.id !== pending.request.id) return;
    const { resolve, timer } = pending;
    clearTimeout(timer);
    pending = null;
    state = message.result.state;
    if (message.result.files !== undefined) files = message.result.files;
    resolve(message.result);
  };

  // A new worker; `restore` gives it the last state and files first.
  const boot = (restore: boolean) => {
    clearReady();
    worker?.terminate();
    const next = makeWorker();
    worker = next;
    next.onmessage = (event) => {
      if (worker === next) onMessage(event.data);
    };
    next.onerror = () => {
      if (worker === next) fail();
    };
    readyTimer = setTimeout(fail, TIMING.ready);
    next.postMessage({ type: 'start', data: {} });
    if (restore && state !== null) next.postMessage({ type: 'restore', state, files: restoring?.() ?? files });
  };

  // Ends the running line as stopped and starts over from the last result.
  const restart = (limit: Limit | null) => {
    if (pending === null) return;
    const { request, resolve, timer } = pending;
    clearTimeout(timer);
    pending = null;
    setStatus('loading');
    boot(true);
    resolve(stopped(request, limit));
  };

  return {
    status: () => status,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start() {
      if (status !== 'idle') return;
      setStatus('loading');
      boot(false);
    },
    retry() {
      if (status !== 'failed') return;
      setStatus('loading');
      boot(true);
    },
    run(request) {
      return new Promise((resolve) => {
        if (worker === null || status !== 'ready' || pending !== null) {
          resolve(stopped(request, null));
          return;
        }
        pending = { request, resolve, timer: setTimeout(() => restart('time'), TIMING.run) };
        worker.postMessage({ type: 'run', request });
      });
    },
    cancel() {
      restart('cancelled');
    },
    complete(line, cursor) {
      return new Promise((resolve) => {
        if (completing !== null) {
          clearTimeout(completing.timer);
          completing.resolve(null);
          completing = null;
        }
        if (worker === null || status !== 'ready' || pending !== null) {
          resolve(null);
          return;
        }
        completeIds += 1;
        const id = completeIds;
        const timer = setTimeout(() => {
          completing = null;
          resolve(null);
        }, TIMING.answer);
        completing = { id, resolve, timer };
        worker.postMessage({ type: 'complete', request: { id, line, cursor, state: state ?? INITIAL_STATE } });
      });
    },
    write(request) {
      return new Promise((resolve) => {
        const refused: WriteOutcome = { id: request.id, ok: false, error: 'cant-open', path: request.path };
        if (worker === null || status !== 'ready') {
          resolve(refused);
          return;
        }
        const timer = setTimeout(() => {
          writes.delete(request.id);
          resolve(refused);
        }, TIMING.answer);
        writes.set(request.id, { path: request.path, resolve, timer });
        worker.postMessage({ type: 'write', request });
      });
    },
    setStatus(next) {
      state = next;
    },
    apply(id, changes) {
      return new Promise((resolve) => {
        if (worker === null || status !== 'ready' || pending !== null) {
          resolve(null);
          return;
        }
        const timer = setTimeout(() => {
          applies.delete(id);
          resolve(null);
        }, TIMING.answer);
        applies.set(id, (answer) => {
          clearTimeout(timer);
          resolve(answer);
        });
        worker.postMessage({ type: 'apply', id, changes });
      });
    },
    sync(home, emptyTmp) {
      if (worker === null || status !== 'ready') return false;
      files = joined(homeOf(home), emptyTmp ? homeOf(NO_FILES) : tmpOf(files));
      worker.postMessage({ type: 'files', files: home, emptyTmp });
      return true;
    },
    setRestore(given) {
      restoring = given;
    },
    site: () => site,
    reset() {
      state = null;
      files = NO_FILES;
      if (pending !== null) restart(null);
      worker?.postMessage({ type: 'reset' });
    },
  };
}
