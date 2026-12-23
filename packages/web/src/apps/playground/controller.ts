// The Playground's work outside React (playground research R2): the engine, once
// loaded, its checks, the kept code and the messages. Like the session it
// lives for the visit, so the content can unmount and mount again (PLAY-005,
// PLAY-061) without losing the editor's model or a download in progress.
// Each window has its own Playground (FILES-050): its session, editor model, checks, runs, messages and file.
// The engine's download, the options and what is kept are shared.
import { useContext } from 'react';
import type { WindowId } from '@cv/os-core';
import { osAct } from '../../os/os-state.ts';
import { fileWindow, pathOf } from './windows.ts';
import cvTypes from 'virtual:cv-types';
import { counted, fill, siteText } from '../../site-text.ts';
import { announce } from '../../os/announce.ts';
import { createChecker } from './checker.ts';
import { GLOBALS_TYPES } from './globals-types.ts';
import { changedOptions, differingNames, settle } from './compiler-options.ts';
import type { ChangedOptions } from './compiler-options.ts';
import { examples } from './examples/index.ts';
import { welcome } from './examples/welcome.ts';
import type { Example } from './examples/types.ts';
import { createKeeper, liveDrafts, readKept, removeKept, worthKeeping, writeKept } from './kept.ts';
import type { Drafts } from './kept.ts';
import { pageFiles } from '../../files/page.ts';
import type { EditorView, Engine, EngineCommand } from './engine/contract.ts';
import { forgetCopy, loadEngine, requestRetry, startWithin } from './engine/loader.ts';
import type { Loaded } from './engine/loader.ts';
import { createRunner } from './running.ts';
import { createFiles } from './files.tsx';
import { createStore, Here, initialSession } from './session.ts';
import type { PlaygroundSession } from './session.ts';
import { appLink, holdsCode, holdsLink, LINK_LIMIT, makeLink, readLink } from './share.ts';
import { editorTheme } from './theme-values.ts';
import type { CheckResult, DownloadState, Message, MessageAction, MessageKey } from './types.ts';

const words = siteText.playground;

let mac = false;
let starting: Example | null = null;
let messageIds = 0;
// The CV document, from the app's props, for the code's `cv` (playground research R10).
let cvDocument: unknown = null;

export const startingExample = (): Example => (starting ??= welcome(mac));

export function setCvDocument(resume: unknown): void {
  cvDocument = resume;
}

// The examples for the visitor's system (PLAY-028).
export const exampleList = (): readonly Example[] => examples(mac);

// Every window's Playground, and those waiting for the engine's download.
const all = new Set<Playground>();
const waiting = new Set<Playground>();

// The engine's module, downloaded once for every window, and the download's
// last state, for its announcements and for a window that opens later.
let loads: Promise<Loaded> | null = null;
let loading: AbortController | null = null;
let downloadNow: DownloadState = { kind: 'idle' };
let readyState: DownloadState | null = null;

// What every window shows alike: the options (FILES-057), whether storage
// keeps, the download.
const shared = (patch: Partial<PlaygroundSession>) => all.forEach((each) => each.s.update(patch));

// The notices a visitor must read (PLAY-014, PLAY-019, PLAY-056). They wait their
// turn, and one that a new message replaces comes back after it.
const NOTICES: ReadonlySet<MessageKey> = new Set<MessageKey>(['unknownKeptOptions', 'cantKeepTypeScript', 'cantKeepCode', 'unknownOptions']);
type Waiting = Pick<Message, 'kind' | 'text' | 'actions' | 'values'>;

// Kept code (PLAY-019): read once when the Playground first mounts in a visit,
// and held until an engine has it, so a start that fails and is tried again
// doesn't lose it.
let keptStart: { code: string; options: ChangedOptions } | null = null;
// What is kept (FILES-053): the plain Playground's code and each
// file's unsaved text, by its path.
let plainCode: string | null = null;
let drafts: Drafts = {};

// A visitor's file's text, or undefined where there is none.
const fileText = (path: string): string | undefined => {
  const entry = pageFiles().entry(path);
  return entry?.kind === 'file' ? (entry.text ?? '') : undefined;
};

function readKeptNow(): { code: string; options: ChangedOptions } {
  const start = startingExample();
  const kept = readKept(fileText);
  if (kept.kind === 'no-storage') {
    shared({ keeping: 'no-storage' });
    return { code: start.code, options: {} };
  }
  if (kept.kind === 'none') return { code: start.code, options: {} };
  shared({ options: kept.options });
  drafts = kept.drafts;
  if (kept.unknown.length > 0) plain.n('info', 'unknownKeptOptions', { n: kept.unknown.length, names: kept.unknown.join(', ') });
  return { code: (plainCode = kept.code ?? start.code), options: kept.options };
}

let toldCantKeep = false;

function keepNow(): void {
  const { options, keeping } = plain.s.get();
  all.forEach((each) => each.h());
  const code = plainCode ?? startingExample().code;
  // A file gone since takes its draft with it (FILES-053).
  drafts = liveDrafts(drafts, fileText);
  // Back to the starting example with the defaults and no draft, nothing is
  // kept: what was kept before would come back on a reload (PLAY-019).
  if (!worthKeeping(code, options, startingExample().code, drafts)) return removeKept();
  // Each change tries again: storage that failed once may work now (PLAY-019).
  if (writeKept(code, options, drafts) === 'no-storage') {
    shared({ keeping: 'no-storage' });
    if (!toldCantKeep) {
      toldCantKeep = true;
      plain.n('warn', 'cantKeepCode');
    }
  } else if (keeping === 'no-storage') {
    shared({ keeping: 'yes' });
    toldCantKeep = false;
    plain.w('cantKeepCode');
  }
}

const keeper = createKeeper(keepNow);

export const keepingNow = () => keeper.flush();

// PLAY-064: the error count, once typing has paused.
function announceErrors(result: CheckResult): void {
  const errors = result.diagnostics.filter((entry) => entry.category === 'error').length;
  const forms = words.announce.errors;
  announce(errors === 0 ? forms.none : fill(counted(forms, errors), { n: errors }));
}

// The download's announcements (PLAY-065), once for every window.
function announceDownload(previous: DownloadState, next: DownloadState): void {
  if (next.kind === 'downloading') {
    if (previous.kind !== 'downloading') announce(words.announce.downloadStarted);
    else if (next.announcedStep > previous.announcedStep && next.announcedStep < 4) announce(fill(words.announce.downloadStep, { percent: next.announcedStep * 25 }));
  } else if (next.kind === 'ready' && previous.kind === 'downloading') announce(words.announce.downloadDone);
  else if (next.kind === 'offline' && previous.kind === 'downloading') announce(next.wontOpen === true ? words.loading.wontOpen : words.announce.downloadFailed);
}

export type StartInput = { manifest: string; bytes: number; mac: boolean };

// The engine's module, downloaded or opened from the stored copy once for
// every window (PLAY-007, PLAY-008); its states show in each window waiting.
function loadModule(input: StartInput): Promise<Loaded> {
  const controller = new AbortController();
  loading = controller;
  readyState = null;
  return loadEngine(
    input.manifest,
    input.bytes,
    {
      onState: (state) => {
        if (state.kind === 'ready') readyState = state;
        else waiting.forEach((each) => each.s.update({ download: state }));
        announceDownload(downloadNow, state);
        downloadNow = state;
      },
    },
    controller.signal,
  );
}

// Numbers in messages, grouped as the design writes them (11,240).
const grouped = (n: number) => n.toLocaleString('en');

const canShareWith = (link: string): boolean => typeof navigator.share === 'function' && (typeof navigator.canShare !== 'function' || navigator.canShare({ url: link }));

const isCancel = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

// The page goes: the code is kept now (R15).
export function onPageHide(): void {
  all.forEach((each) => each.x());
  keeper.flush();
}

// Each window's model has its own uri (FILES-057), never its file's: a model
// is found again by its uri, and a later file at the same path is another
// window's. The first Playground's is the engine's own.
let models = 0;

// One window's Playground: a file's window's starts with `path`'s text.
export function createPlayground(path?: string) {
  const uri = all.size ? `file:///${++models}.ts` : undefined;
  const s = createStore(all.size === 0 ? initialSession() : { ...initialSession(), options: plain.s.get().options, keeping: plain.s.get().keeping });
  let engine: Engine | null = null;
  let creating = false;
  // Whether the last edit was a replacement, which Undo takes back, and the
  // options from before it.
  let undoable = false;
  let optionsBefore: ChangedOptions = {};
  let waitingNotices: Waiting[] = [];
  let lastAnnouncedErrors: number | null = null;
  // A start that failed once the loader had finished: Retry starts over.
  let startAgain: (() => void) | null = null;
  // The last link Share made, for Share with….
  let sharedLink: string | null = null;
  // The editor's view while it is mounted, for the controls that put focus
  // back in it (the Errors pane, Reset, the panels' Escape).
  let view: EditorView | null = null;
  // The window's content while mounted, for whether it is on screen (FILES-050).
  let section: HTMLElement | null = null;
  const engineListeners = new Set<() => void>();
  const commandHandler = (id: EngineCommand) => (id === 'playground.run' ? runCode() : s.update({ popup: 'keys' }));

  const focusEditor = () => view?.focus();

  // Whether the window is on screen: open on the desktop, not minimized and
  // not showing its specs (FILES-050).
  const runner = createRunner(s, () => section !== null && !section.classList.contains('is-loading') && section.closest('[hidden]') === null);

  // Run (PLAY-032): the code as it is now, with a copy of the CV document; Run
  // during a run ends the first, then starts.
  function runCode(): void {
    if (engine !== null) runner.startRun(engine, structuredClone(cvDocument));
  }

  // The one message under the toolbar; a new one replaces it (playground data-model.md
  // Message).
  function showMessage(kind: Message['kind'], text: MessageKey, actions: MessageAction[] = [], values?: Record<string, string | number>, link?: string): void {
    const shown = s.get().message;
    if (shown !== null && NOTICES.has(shown.text)) waitingNotices.unshift(shown);
    messageIds += 1;
    s.update({ message: { kind, text, actions, id: messageIds, ...(values === undefined ? {} : { values }), ...(link === undefined ? {} : { link }) } });
  }

  // A notice now if nothing shows, or else after what shows; `next` puts it
  // first, as the unknown options a shared link set follow the note that it
  // opened (playground contracts/share-link.md).
  function notice(kind: Message['kind'], text: MessageKey, values?: Record<string, string | number>, next = false): void {
    if (s.get().message === null) return showMessage(kind, text, [], values);
    const waits: Waiting = { kind, text, actions: [], ...(values === undefined ? {} : { values }) };
    if (next) waitingNotices.unshift(waits);
    else waitingNotices.push(waits);
  }

  function dismissMessage(): void {
    s.update({ message: null });
    const next = waitingNotices.shift();
    if (next !== undefined) showMessage(next.kind, next.text, next.actions, next.values);
  }

  // A notice no longer true goes, shown or waiting.
  function withdraw(text: MessageKey): void {
    waitingNotices = waitingNotices.filter((waits) => waits.text !== text);
    if (s.get().message?.text === text) dismissMessage();
  }

  // The editor's text to its place in what is kept: its file's draft while it
  // differs from the file, the plain Playground's code with no file, and
  // nothing for a file's window whose file went (FILES-053).
  function hold(): void {
    if (engine === null) return;
    const code = engine.getCode();
    const file = s.get().file;
    if (file != null) {
      if (code === file.saved) delete drafts[file.path];
      else drafts[file.path] = code;
    } else if (me === plain) plainCode = code;
  }

  // What the picker bundle may do with this window (files research
  // R14): the window now holds a file, and whether another window holds one
  // with unsaved changes.
  const files = createFiles({ s, e: () => engine, m: showMessage, w: withdraw, k: () => keeper.changed(), f: focusEditor, r: (to?) => moveTo(me, to), o: (at) => openElsewhere(me, at) });
  const { ak: asks, pf: pickerFiles } = files;

  // The open file closes unwritten, its draft with it: the unsaved question
  // came first (FILES-055, FILES-056).
  function closeFile(): void {
    const path = s.get().file?.path;
    if (path !== undefined) delete drafts[path];
    pickerFiles()?.close();
  }

  const checker = createChecker({
    check: () => engine?.check(),
    setChecking: (on) => s.update({ checking: on }),
  });

  function onCheck(result: CheckResult): void {
    if (!checker.result(result.version)) return;
    if (engine !== null && result.version !== engine.version()) return;
    s.update({ check: result, checking: false });
    const errors = result.diagnostics.filter((entry) => entry.category === 'error').length;
    if (lastAnnouncedErrors !== errors) {
      lastAnnouncedErrors = errors;
      announceErrors(result);
    }
  }

  function onChange(version: number): void {
    checker.changed(version);
    hold();
    keeper.changed();
    pickerFiles()?.changed();
    // Undo would now take back the edit, not the replacement the message names.
    if (undoable) {
      undoable = false;
      s.update(({ message }) => (message === null ? {} : { message: { ...message, actions: message.actions.filter((action) => action !== 'undo') } }));
    }
    const { example } = s.get();
    if (example !== null && engine !== null) {
      const shown = example === startingExample().id ? startingExample().code : null;
      if (shown === null || engine.getCode() !== shown) s.update({ example: null });
    }
  }

  // The window's first desktop open: download or open the stored engine
  // once for every window, then this window's editor (PLAY-007, PLAY-008).
  function start(input: StartInput): void {
    if (engine !== null || creating) return;
    startAgain = null;
    mac = input.mac;
    starting = welcome(mac);
    addEventListener('pagehide', onPageHide);
    creating = true;
    waiting.add(me);
    void (loads ??= loadModule(input))
      .then(async ({ module, kept, manifest }) => {
        if (!waiting.has(me)) return;
        // Only the plain Playground starts from the kept code; a file's
        // window from its kept unsaved text or its file (FILES-053), the picker
        // then taking the file. What is kept is read first either way.
        const held = (keptStart ??= readKeptNow());
        const code = path ? (drafts[path] ?? fileText(path) ?? '') : (plainCode ?? held.code);
        const { options } = s.get();
        const created = await startWithin(
          module.createEngine({
            ...(uri ? { uri } : {}),
            code,
            options,
            cvTypes,
            globalsTypes: GLOBALS_TYPES,
            theme: editorTheme(),
            text: { editorName: words.editor.name, packages: words.editor.packages, runCommand: words.editor.runCommand, keysCommand: words.editor.keysCommand, javascriptName: words.panes.javascript, declarationsName: words.panes.declarations },
            mac,
            onChange,
            onCheck,
            onCheckLost: () => checker.lost(),
            onCommand: commandHandler,
            onCursor: (cursor) => s.update({ cursor }),
            onTabFocus: (on) => s.update({ tabMovesFocus: on }),
          }),
          (late) => late.dispose(),
        ).catch(async (error: unknown) => {
          // A start given up on says nothing of the copy: a newer start restarts
          // the worker under it, so it only ever runs out of time.
          if (waiting.has(me)) await forgetCopy(manifest);
          throw error;
        });
        if (!waiting.delete(me)) {
          created.dispose();
          return;
        }
        engine = created;
        creating = false;
        if (waiting.size === 0) loading = null;
        if (code === startingExample().code && Object.keys(options).length === 0) s.update({ example: startingExample().id });
        s.update({ download: readyState ?? { kind: 'ready', typescript: created.typescript, kept } });
        if (!kept) notice('warn', 'cantKeepTypeScript');
        for (const listener of [...engineListeners]) listener();
        if (path) void me.pi().then((value) => value.lp(path));
        else openPendingLink();
      })
      .catch(() => {
        creating = false;
        if (!waiting.delete(me)) return;
        // The engine won't open: Retry starts over (PLAY-011).
        loads = null;
        loading = null;
        s.update({ download: { kind: 'offline', total: input.bytes, stopped: true, wontOpen: true } });
        announce(words.loading.wontOpen);
        startAgain = () => start(input);
      });
  }

  // Options (PLAY-025, PLAY-026): applied at once in every window, kept as code is.
  function setOptions(options: ChangedOptions): void {
    const changed = changedOptions(settle(options));
    shared({ options: changed });
    all.forEach((each) => each.o(changed));
    keeper.changed();
  }

  // Replaces the code as one undoable edit (PLAY-027, PLAY-057, PLAY-080). The
  // options aren't in the editor's history, so the message's Undo puts them back
  // itself; the editor's own undo takes back the code alone.
  function replaceCode(code: string, options: ChangedOptions): void {
    if (engine === null) return;
    optionsBefore = s.get().options;
    engine.replaceCode(code);
    setOptions(options);
    undoable = true;
  }

  // An example replaces the code and sets any option it needs as one undoable
  // edit, and says so with Undo (PLAY-027). The visitor's other options stay.
  function chooseExample(example: Example): void {
    if (engine === null || asks(() => chooseExample(example))) return;
    replaceCode(example.code, { ...s.get().options, ...example.options });
    s.update({ example: example.id, panel: 'none' });
    showMessage('info', 'exampleReplaced', ['undo'], { title: example.title });
    requestAnimationFrame(focusEditor);
  }

  // Reset (PLAY-080): Welcome and the defaults come back; the code is no longer kept.
  // The open file closes unwritten (FILES-056). A file's window is left
  // as it is, and its Reset sets the defaults alone.
  function resetPlayground(): void {
    // In a file's window only the settings reset; its text and file stay (FILES-056).
    if (me !== plain) {
      setOptions({});
      showMessage('done', 'fileResetDone');
      return;
    }
    if (asks(resetPlayground)) return;
    closeFile();
    runner.stopRun();
    replaceCode(startingExample().code, {});
    // The plain code is no longer kept; each file's draft stays (FILES-056).
    keeper.flush();
    s.update({ example: startingExample().id });
    showMessage('done', 'resetDone', ['undo']);
  }

  // A link read on load (playground contracts/share-link.md Opening a link), once the
  // editor is ready: shared code replaces the editor's as one undoable edit;
  // a broken link shows the starting example and leaves kept code alone, with
  // Undo where the Playground held the visitor's code (FILES-056).
  // Nothing here runs the code (PLAY-053).
  function openPendingLink(): void {
    const link = s.get().pendingLink;
    if (engine === null || link.kind === 'none' || asks(openPendingLink)) return;
    // The link's code has no file (FILES-056).
    closeFile();
    s.update({ pendingLink: { kind: 'none' } });
    const had = worthKeeping(engine.getCode(), s.get().options, startingExample().code);
    if (link.kind === 'code') {
      replaceCode(link.code, link.options);
      s.update({ example: null });
      showMessage('info', had ? 'sharedReplaced' : 'sharedOpened', had ? ['undo', 'run'] : ['run']);
      if (link.unknown.length > 0) notice('info', 'unknownOptions', { n: link.unknown.length, names: link.unknown.join(', ') }, true);
    } else if (link.kind === 'broken') {
      // The starting example is shown, not chosen, so kept code stays (PLAY-056).
      replaceCode(startingExample().code, {});
      keeper.cancel();
      undoable = had;
      s.update({ example: startingExample().id });
      showMessage('error', 'brokenLink', had ? ['undo'] : []);
    }
    history.replaceState(history.state, '', '/');
    // The address no longer holds it: the same link pasted again is a new one.
    addressRead = null;
    requestAnimationFrame(focusEditor);
  }

  // Keys short as the os script's budget asks (PLAY-069); components name them
  // in full where they take them from `usePlayground()`.
  const me = {
    // The window's session.
    s,
    // What this window adds to its DOM ids, so two windows repeat none
    // (FILES-050): nothing for the first.
    i: models ? `-${models}` : '',
    // The engine, once this window's editor is ready, and a listener for that.
    e: () => engine,
    l(listener: () => void): () => void {
      engineListeners.add(listener);
      return () => void engineListeners.delete(listener);
    },
    // The editor's view and the window's content, while mounted.
    v: (next: EditorView | null) => void (view = next),
    a: (next: HTMLElement | null) => void (section = next),
    f: focusEditor,
    // Start, and Retry.
    b: start,
    y: () => (startAgain !== null ? startAgain() : requestRetry()),
    // Run, Stop (PLAY-038), whether a run goes on, Keep waiting.
    r: runCode,
    t: () => runner.stopRun(),
    g: runner.runGoing,
    k: runner.keepWaiting,
    d: dismissMessage,
    // For the shared parts, short as the os script's budget asks: a notice,
    // one withdrawn, the text to what is kept, the page going (the run ends
    // saying nothing), and new options.
    n: notice,
    w: withdraw,
    h: hold,
    x: () => runner.stopRun(true),
    o(changed: ChangedOptions) {
      if (engine === null) return;
      checker.optionsChanged();
      engine.setOptions(changed);
    },
    // Options, an example, Reset and the message's Undo.
    p: setOptions,
    c: chooseExample,
    z: resetPlayground,
    u(): void {
      if (engine === null) return;
      engine.undo();
      setOptions(optionsBefore);
      // What the link said about its options went with it.
      waitingNotices = waitingNotices.filter((waits) => waits.text !== 'unknownOptions');
      dismissMessage();
    },
    // Share (PLAY-052, PLAY-055): a link to the code and its changed options,
    // copied; in a field to copy by hand when the clipboard refuses; or, when
    // too long, an offer to copy the code itself.
    async sc(): Promise<void> {
      if (engine === null) return;
      const { options } = s.get();
      const result = await makeLink(location.origin, engine.getCode(), options);
      if ('tooLong' in result) {
        sharedLink = null;
        showMessage('warn', 'tooLong', ['copy-code'], { length: grouped(result.tooLong), limit: grouped(LINK_LIMIT) });
        return;
      }
      sharedLink = result.link;
      try {
        await navigator.clipboard.writeText(result.link);
      } catch {
        showMessage('info', 'linkField', canShareWith(result.link) ? ['share-with'] : [], undefined, result.link);
        return;
      }
      showMessage('done', 'linkCopied', canShareWith(result.link) ? ['share-with'] : [], { n: differingNames(options).length });
    },
    // Share with… (PLAY-052): the device's own sharing, with the link alone.
    sw(): void {
      const link = sharedLink;
      if (link === null) return;
      void navigator.share({ url: link }).catch((error: unknown) => {
        // A cancel says nothing; any other failure leaves the link to copy by hand.
        if (!isCancel(error)) showMessage('info', 'linkField', [], undefined, link);
      });
    },
    // Copy the code (PLAY-055).
    async cc(): Promise<void> {
      if (engine === null) return;
      try {
        await navigator.clipboard.writeText(engine.getCode());
        showMessage('done', 'codeCopied');
      } catch {
        // As the phone says it; its Copy stays to try again, or the visitor can
        // copy the code from the editor.
        showMessage('warn', 'codeRefused', ['copy-code']);
      }
    },
    // A shared link read from the address.
    rl(link: PlaygroundSession['pendingLink']): void {
      s.update({ pendingLink: link });
      openPendingLink();
    },
    // The window closed (PLAY-046): a download in progress stops when no other
    // window waits for it; the code is kept.
    cl(): void {
      runner.stopRun(true);
      // A file's window goes with its model and its kept unsaved text: the
      // close question came first (FILES-055).
      if (me !== plain) {
        delete drafts[s.get().file?.path!];
        // Its picker follows the file no more, so nothing reaches the
        // disposed editor (FILES-054).
        s.update({ file: null });
        engine?.dispose();
        all.delete(me);
        keeper.changed();
      }
      keeper.flush();
      waitingNotices = [];
      if (waiting.delete(me)) {
        creating = false;
        s.update({ download: { kind: 'idle' } });
        if (waiting.size === 0 && loading !== null) {
          loading.abort();
          loading = null;
          loads = null;
          downloadNow = { kind: 'idle' };
        }
      }
      s.close();
    },
    ...files,
  };
  all.add(me);
  return me;
}

export type Playground = ReturnType<typeof createPlayground>;

// The Playground of the window being drawn.
export const usePlayground = () => useContext(Here) as Playground;

// The plain Playground: the dock's, holding the kept code and shared links.
export let plain: Playground = createPlayground();

// Each file's window's Playground (FILES-050), made
// when the window first shows and dropped when it closes.
const instances = new Map<WindowId, Playground>();

export const of = (window: WindowId): Playground =>
  window === 'playground' ? plain : (instances.get(window) ?? instances.set(window, createPlayground(pathOf(window))).get(window)!);

export const drop = (window: WindowId) => instances.delete(window);

// `me`'s window now holds `path` (FILES-052, FILES-054): its id
// follows, and a clean window holding `path` closes. Save As made the plain
// Playground a file's: the dock's next is a new one, from the starting code.
function openElsewhere(me: Playground, path: string): boolean {
  const other = instances.get(fileWindow(path));
  return other !== undefined && other !== me && other.pf()?.u() === true;
}

// With no path the window lost its file: an id naming none, `playground:`
// and a number, so the file's next window is a new one (FILES-053, FILES-054).
let unnamed = 0;
function moveTo(me: Playground, path?: string): void {
  const from = me === plain ? 'playground' : [...instances].find(([, each]) => each === me)?.[0];
  const to: WindowId = path ? fileWindow(path) : `playground:${++unnamed}`;
  if (!from || from === to || (!path && me === plain)) return;
  if (!path) delete drafts[pathOf(from)];
  instances.get(to)?.cl();
  instances.delete(from);
  instances.set(to, me);
  if (me === plain) {
    plain = createPlayground();
    plainCode = startingExample().code;
    keeper.changed();
  }
  osAct({ type: 'rekey', view: from, to });
}

// The link in the address, read once each and only on the desktop
// (playground contracts/shell.md Opening from a link): Os.tsx calls it on load and when
// the fragment changes, and the Playground's desktop content when it first
// mounts, so a link opened on a phone opens once the shell widens (PLAY-061).
// The phone's screen never decodes it (playground contracts/share-link.md Mobile).
let addressRead: string | null = null;

export function readAddressLink(): void {
  const href = location.href;
  if (href === addressRead) return;
  addressRead = href;
  if (holdsLink(href)) void readLink(href).then(plain.rl);
}

// The link the phone's screen passes on (PLAY-059): the shared link it was
// opened with, unchanged; the visitor's code, as Share makes it; or the
// Playground with the starting example.
export async function phoneLink(): Promise<{ link: string } | { tooLong: number; code: string }> {
  const href = location.href;
  if (holdsCode(href)) return { link: href };
  const engine = plain.e();
  const held = engine !== null ? { code: engine.getCode(), options: plain.s.get().options } : readKept(fileText);
  if ('code' in held && held.code !== undefined && worthKeeping(held.code, held.options, startingExample().code)) {
    const made = await makeLink(location.origin, held.code, held.options);
    return 'tooLong' in made ? { ...made, code: held.code } : made;
  }
  return { link: appLink(location.origin) };
}
