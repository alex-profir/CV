// The Playground's work outside React (research R2): the engine, once
// loaded, its checks, the kept code and the messages. Like the session it
// lives for the visit, so the content can unmount and mount again (FR-005,
// FR-061) without losing the editor's model or a download in progress.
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
import { runGoing, startRun, stopRun } from './running.ts';
import { asks, linkPicker, pickerFiles } from './files.tsx';
import { session } from './session.ts';
import type { PlaygroundSession } from './session.ts';
import { appLink, holdsCode, holdsLink, LINK_LIMIT, makeLink, readLink } from './share.ts';
import { editorTheme } from './theme-values.ts';
import type { CheckResult, DownloadState, Message, MessageAction, MessageKey } from './types.ts';

const words = siteText.playground;

let engine: Engine | null = null;
let loading: AbortController | null = null;
let mac = false;
let starting: Example | null = null;
// Whether the last edit was a replacement, which Undo takes back, and the
// options from before it.
let undoable = false;
let optionsBefore: ChangedOptions = {};
let messageIds = 0;
let commandHandler: (id: EngineCommand) => void = (id) => {
  if (id === 'playground.run') runCode();
  else session.update({ popup: 'keys' });
};
// The CV document, from the app's props, for the code's `cv` (research R10).
let cvDocument: unknown = null;
const engineListeners = new Set<() => void>();

export const currentEngine = (): Engine | null => engine;

// The editor's view while it is mounted, for the controls that put focus
// back in it (the Errors pane, Reset, the panels' Escape).
let view: EditorView | null = null;

export function setEditorView(next: EditorView | null): void {
  view = next;
}

export function focusEditor(): void {
  view?.focus();
}

export function onEngine(listener: () => void): () => void {
  engineListeners.add(listener);
  return () => void engineListeners.delete(listener);
}

export const startingExample = (): Example => (starting ??= welcome(mac));

export function setCommandHandler(handler: (id: EngineCommand) => void): void {
  commandHandler = handler;
}

export function setCvDocument(resume: unknown): void {
  cvDocument = resume;
}

// Run (FR-032): the code as it is now, with a copy of the CV document; Run
// during a run ends the first, then starts.
export function runCode(): void {
  if (engine === null) return;
  startRun(engine, structuredClone(cvDocument));
}

// Stop (FR-038).
export const stopCode = () => stopRun();

export const canStop = () => runGoing();

// The notices a visitor must read (FR-014, FR-019, FR-056). They wait their
// turn, and one that a new message replaces comes back after it.
const NOTICES: ReadonlySet<MessageKey> = new Set<MessageKey>(['unknownKeptOptions', 'cantKeepTypeScript', 'cantKeepCode', 'unknownOptions']);
type Waiting = Pick<Message, 'kind' | 'text' | 'actions' | 'values'>;
let waitingNotices: Waiting[] = [];

// The one message under the toolbar; a new one replaces it (data-model.md
// Message).
export function showMessage(kind: Message['kind'], text: MessageKey, actions: MessageAction[] = [], values?: Record<string, string | number>, link?: string): void {
  const shown = session.get().message;
  if (shown !== null && NOTICES.has(shown.text)) waitingNotices.unshift(shown);
  messageIds += 1;
  session.update({ message: { kind, text, actions, id: messageIds, ...(values === undefined ? {} : { values }), ...(link === undefined ? {} : { link }) } });
}

// A notice now if nothing shows, or else after what shows; `next` puts it
// first, as the unknown options a shared link set follow the note that it
// opened (contracts/share-link.md).
function showNotice(kind: Message['kind'], text: MessageKey, values?: Record<string, string | number>, next = false): void {
  if (session.get().message === null) return showMessage(kind, text, [], values);
  const notice: Waiting = { kind, text, actions: [], ...(values === undefined ? {} : { values }) };
  if (next) waitingNotices.unshift(notice);
  else waitingNotices.push(notice);
}

export function dismissMessage(): void {
  session.update({ message: null });
  const next = waitingNotices.shift();
  if (next !== undefined) showMessage(next.kind, next.text, next.actions, next.values);
}

// A notice no longer true goes, shown or waiting.
function withdrawNotice(text: MessageKey): void {
  waitingNotices = waitingNotices.filter((notice) => notice.text !== text);
  if (session.get().message?.text === text) dismissMessage();
}

// Kept code (FR-019): read once when the Playground first mounts in a visit,
// and held until an engine has it, so a start that fails and is tried again
// doesn't lose it.
let keptStart: { code: string; options: ChangedOptions } | null = null;
// What is kept (010-files-app FR-053): the plain Playground's code and each
// file's unsaved text, by its path.
let plainCode: string | null = null;
let drafts: Drafts = {};

// A visitor's file's text, or undefined where there is none.
const fileText = (path: string): string | undefined => {
  const entry = pageFiles().entry(path);
  return entry?.kind === 'file' ? (entry.text ?? '') : undefined;
};

function readKeptOnce(): { code: string; options: ChangedOptions } {
  if (engine !== null) return { code: engine.getCode(), options: session.get().options };
  return (keptStart ??= readKeptNow());
}

function readKeptNow(): { code: string; options: ChangedOptions } {
  const start = startingExample();
  const kept = readKept(fileText);
  if (kept.kind === 'no-storage') {
    session.update({ keeping: 'no-storage' });
    return { code: start.code, options: {} };
  }
  if (kept.kind === 'none') return { code: start.code, options: {} };
  session.update({ options: kept.options });
  drafts = kept.drafts;
  if (kept.unknown.length > 0) showNotice('info', 'unknownKeptOptions', { n: kept.unknown.length, names: kept.unknown.join(', ') });
  return { code: (plainCode = kept.code ?? start.code), options: kept.options };
}

// The editor's text to its place in what is kept: its file's draft while it
// differs from the file, or the plain Playground's code with no file.
function holdNow(): void {
  if (engine === null) return;
  const code = engine.getCode();
  const file = session.get().file;
  if (file == null) plainCode = code;
  else if (code === file.saved) delete drafts[file.path];
  else drafts[file.path] = code;
}

let toldCantKeep = false;

function keepNow(): void {
  if (engine === null) return;
  holdNow();
  const { options } = session.get();
  const code = plainCode ?? startingExample().code;
  // A file gone since takes its draft with it (010-files-app FR-053).
  drafts = liveDrafts(drafts, fileText);
  // Back to the starting example with the defaults and no draft, nothing is
  // kept: what was kept before would come back on a reload (FR-019).
  if (!worthKeeping(code, options, startingExample().code, drafts)) return removeKept();
  // Each change tries again: storage that failed once may work now (FR-019).
  if (writeKept(code, options, drafts) === 'no-storage') {
    session.update({ keeping: 'no-storage' });
    if (!toldCantKeep) {
      toldCantKeep = true;
      showNotice('warn', 'cantKeepCode');
    }
  } else if (session.get().keeping === 'no-storage') {
    session.update({ keeping: 'yes' });
    toldCantKeep = false;
    withdrawNotice('cantKeepCode');
  }
}

const keeper = createKeeper(keepNow);

// What the picker bundle may do with the Playground (010-files-app research R14).
// Save As made the plain Playground a file's: its kept code starts over
// (010-files-app FR-052).
linkPicker({ s: session, e: currentEngine, m: showMessage, k: () => keeper.changed(), f: focusEditor, d: (path) => drafts[path], p: () => void (plainCode = startingExample().code) });

// The open file closes unwritten, its draft with it: the unsaved question
// came first (010-files-app FR-055, FR-056).
function closeFile(): void {
  const path = session.get().file?.path;
  if (path !== undefined) delete drafts[path];
  pickerFiles()?.close();
}

// FR-064: the error count, once typing has paused.
function announceErrors(result: CheckResult): void {
  const errors = result.diagnostics.filter((entry) => entry.category === 'error').length;
  const forms = words.announce.errors;
  announce(errors === 0 ? forms.none : fill(counted(forms, errors), { n: errors }));
}

let lastAnnouncedErrors: number | null = null;

const checker = createChecker({
  check: () => engine?.check(),
  setChecking: (on) => session.update({ checking: on }),
});

function onCheck(result: CheckResult): void {
  if (!checker.result(result.version)) return;
  if (engine !== null && result.version !== engine.version()) return;
  session.update({ check: result, checking: false });
  const errors = result.diagnostics.filter((entry) => entry.category === 'error').length;
  if (lastAnnouncedErrors !== errors) {
    lastAnnouncedErrors = errors;
    announceErrors(result);
  }
}

const onCheckLost = () => checker.lost();

function onChange(version: number): void {
  checker.changed(version);
  holdNow();
  keeper.changed();
  pickerFiles()?.changed();
  // Undo would now take back the edit, not the replacement the message names.
  if (undoable) {
    undoable = false;
    session.update(({ message }) => (message === null ? {} : { message: { ...message, actions: message.actions.filter((action) => action !== 'undo') } }));
  }
  const { example } = session.get();
  if (example !== null && engine !== null) {
    const shown = example === startingExample().id ? startingExample().code : null;
    if (shown === null || engine.getCode() !== shown) session.update({ example: null });
  }
}

// The download's announcements (FR-065).
function announceDownload(previous: DownloadState, next: DownloadState): void {
  if (next.kind === 'downloading') {
    if (previous.kind !== 'downloading') announce(words.announce.downloadStarted);
    else if (next.announcedStep > previous.announcedStep && next.announcedStep < 4) announce(fill(words.announce.downloadStep, { percent: next.announcedStep * 25 }));
  } else if (next.kind === 'ready' && previous.kind === 'downloading') announce(words.announce.downloadDone);
  else if (next.kind === 'offline' && previous.kind === 'downloading') announce(next.wontOpen === true ? words.loading.wontOpen : words.announce.downloadFailed);
}

export type StartInput = { manifest: string; bytes: number; mac: boolean };

// A start that failed once the loader had finished: Retry starts over.
let startAgain: (() => void) | null = null;

// The first desktop open of a visit: download or open the stored engine,
// then the editor (FR-007, FR-008).
export function startEngine(input: StartInput): void {
  if (engine !== null || loading !== null) return;
  startAgain = null;
  mac = input.mac;
  starting = welcome(mac);
  addEventListener('pagehide', onPageHide);
  const controller = new AbortController();
  loading = controller;
  let readyState: DownloadState | null = null;
  void loadEngine(
    input.manifest,
    input.bytes,
    {
      onState: (state) => {
        const previous = session.get().download;
        if (state.kind === 'ready') readyState = state;
        else session.update({ download: state });
        announceDownload(previous, state);
      },
    },
    controller.signal,
  )
    .then(async ({ module, kept, manifest }) => {
      const { code, options } = readKeptOnce();
      const creating = module.createEngine({
        code,
        options,
        cvTypes,
        globalsTypes: GLOBALS_TYPES,
        theme: editorTheme(),
        text: { editorName: words.editor.name, packages: words.editor.packages, runCommand: words.editor.runCommand, keysCommand: words.editor.keysCommand, javascriptName: words.panes.javascript, declarationsName: words.panes.declarations },
        mac,
        onChange,
        onCheck,
        onCheckLost,
        onCommand: (id) => commandHandler(id),
        onCursor: (cursor) => session.update({ cursor }),
        onTabFocus: (on) => session.update({ tabMovesFocus: on }),
      });
      const created = await startWithin(creating, (late) => late.dispose()).catch(async (error: unknown) => {
        // A start given up on says nothing of the copy: a newer start restarts
        // the worker under it, so it only ever runs out of time.
        if (!controller.signal.aborted) await forgetCopy(manifest);
        throw error;
      });
      if (controller.signal.aborted) {
        created.dispose();
        return;
      }
      engine = created;
      loading = null;
      if (code === startingExample().code && Object.keys(options).length === 0) session.update({ example: startingExample().id });
      session.update({ download: readyState ?? { kind: 'ready', typescript: created.typescript, kept } });
      if (!kept) showNotice('warn', 'cantKeepTypeScript');
      for (const listener of [...engineListeners]) listener();
      openPendingLink();
    })
    .catch(() => {
      if (loading === controller) loading = null;
      if (controller.signal.aborted) return;
      // The engine won't open: Retry starts over (FR-011).
      session.update({ download: { kind: 'offline', total: input.bytes, stopped: true, wontOpen: true } });
      announce(words.loading.wontOpen);
      startAgain = () => startEngine(input);
    });
}

export function retryDownload(): void {
  if (startAgain !== null) startAgain();
  else requestRetry();
}

// The window closed (FR-046): a download in progress stops; the code is kept.
export function closePlayground(): void {
  stopRun(true);
  keeper.flush();
  waitingNotices = [];
  if (loading !== null) {
    loading.abort();
    loading = null;
    session.update({ download: { kind: 'idle' } });
  }
  session.close();
}

// The page goes: the code is kept now (R15).
export function onPageHide(): void {
  stopRun(true);
  keeper.flush();
}

// Options (FR-025, FR-026): applied at once, kept as code is.
export function setOptions(options: ChangedOptions): void {
  const changed = changedOptions(settle(options));
  session.update({ options: changed });
  if (engine !== null) {
    checker.optionsChanged();
    engine.setOptions(changed);
  }
  keeper.changed();
}

// Replaces the code as one undoable edit (FR-027, FR-057, FR-080). The
// options aren't in the editor's history, so the message's Undo puts them back
// itself; the editor's own undo takes back the code alone.
export function replaceCode(code: string, options: ChangedOptions): void {
  if (engine === null) return;
  optionsBefore = session.get().options;
  engine.replaceCode(code);
  setOptions(options);
  undoable = true;
}

export function undoReplacement(): void {
  if (engine === null) return;
  engine.undo();
  setOptions(optionsBefore);
  // What the link said about its options went with it.
  waitingNotices = waitingNotices.filter((notice) => notice.text !== 'unknownOptions');
  dismissMessage();
}

// The examples for the visitor's system (FR-028).
export const exampleList = (): readonly Example[] => examples(mac);

// An example replaces the code and sets any option it needs as one undoable
// edit, and says so with Undo (FR-027). The visitor's other options stay.
export function chooseExample(example: Example): void {
  if (engine === null || asks(() => chooseExample(example))) return;
  replaceCode(example.code, { ...session.get().options, ...example.options });
  session.update({ example: example.id, panel: 'none' });
  showMessage('info', 'exampleReplaced', ['undo'], { title: example.title });
  requestAnimationFrame(focusEditor);
}

// Reset (FR-080): Welcome and the defaults come back; the code is no longer kept.
// The open file closes unwritten (010-files-app FR-056).
export function resetPlayground(): void {
  if (asks(resetPlayground)) return;
  closeFile();
  stopRun();
  replaceCode(startingExample().code, {});
  // The plain code is no longer kept; each file's draft stays (FR-056).
  keeper.flush();
  session.update({ example: startingExample().id });
  showMessage('done', 'resetDone', ['undo']);
}

export const keepingNow = () => keeper.flush();

// Numbers in messages, grouped as the design writes them (11,240).
const grouped = (n: number) => n.toLocaleString('en');

// The last link Share made, for Share with….
let sharedLink: string | null = null;

const canShareWith = (link: string): boolean => typeof navigator.share === 'function' && (typeof navigator.canShare !== 'function' || navigator.canShare({ url: link }));

// Share (FR-052, FR-055): a link to the code and its changed options,
// copied; in a field to copy by hand when the clipboard refuses; or, when
// too long, an offer to copy the code itself.
export async function shareCode(): Promise<void> {
  if (engine === null) return;
  const { options } = session.get();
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
}

const isCancel = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

// Share with… (FR-052): the device's own sharing, with the link alone.
export function shareWith(): void {
  const link = sharedLink;
  if (link === null) return;
  void navigator.share({ url: link }).catch((error: unknown) => {
    // A cancel says nothing; any other failure leaves the link to copy by hand.
    if (!isCancel(error)) showMessage('info', 'linkField', [], undefined, link);
  });
}

// Copy the code (FR-055).
export async function copyCode(): Promise<void> {
  if (engine === null) return;
  try {
    await navigator.clipboard.writeText(engine.getCode());
    showMessage('done', 'codeCopied');
  } catch {
    // As the phone says it; its Copy stays to try again, or the visitor can
    // copy the code from the editor.
    showMessage('warn', 'codeRefused', ['copy-code']);
  }
}

// A link read on load (contracts/share-link.md Opening a link), once the
// editor is ready: shared code replaces the editor's as one undoable edit;
// a broken link shows the starting example and leaves kept code alone, with
// Undo where the Playground held the visitor's code (FR-056, T238).
// Nothing here runs the code (FR-053).
function openPendingLink(): void {
  const link = session.get().pendingLink;
  if (engine === null || link.kind === 'none' || asks(openPendingLink)) return;
  // The link's code has no file (010-files-app FR-056).
  closeFile();
  session.update({ pendingLink: { kind: 'none' } });
  if (link.kind === 'code') {
    const had = worthKeeping(engine.getCode(), session.get().options, startingExample().code);
    replaceCode(link.code, link.options);
    session.update({ example: null });
    showMessage('info', had ? 'sharedReplaced' : 'sharedOpened', had ? ['undo', 'run'] : ['run']);
    if (link.unknown.length > 0) showNotice('info', 'unknownOptions', { n: link.unknown.length, names: link.unknown.join(', ') }, true);
  } else if (link.kind === 'broken') {
    // The starting example is shown, not chosen, so kept code stays (FR-056).
    const had = worthKeeping(engine.getCode(), session.get().options, startingExample().code);
    replaceCode(startingExample().code, {});
    keeper.cancel();
    undoable = had;
    session.update({ example: startingExample().id });
    showMessage('error', 'brokenLink', had ? ['undo'] : []);
  }
  history.replaceState(history.state, '', '/');
  // The address no longer holds it: the same link pasted again is a new one.
  addressRead = null;
  requestAnimationFrame(focusEditor);
}

function receiveLink(link: PlaygroundSession['pendingLink']): void {
  session.update({ pendingLink: link });
  openPendingLink();
}

// The link in the address, read once each and only on the desktop
// (contracts/shell.md Opening from a link): Os.tsx calls it on load and when
// the fragment changes, and the Playground's desktop content when it first
// mounts, so a link opened on a phone opens once the shell widens (FR-061).
// The phone's screen never decodes it (contracts/share-link.md Mobile).
let addressRead: string | null = null;

export function readAddressLink(): void {
  const href = location.href;
  if (href === addressRead) return;
  addressRead = href;
  if (holdsLink(href)) void readLink(href).then(receiveLink);
}

// The link the phone's screen passes on (FR-059): the shared link it was
// opened with, unchanged; the visitor's code, as Share makes it; or the
// Playground with the starting example.
export async function phoneLink(): Promise<{ link: string } | { tooLong: number; code: string }> {
  const href = location.href;
  if (holdsCode(href)) return { link: href };
  const held = engine !== null ? { code: engine.getCode(), options: session.get().options } : readKept(fileText);
  if ('code' in held && held.code !== undefined && worthKeeping(held.code, held.options, startingExample().code)) {
    const made = await makeLink(location.origin, held.code, held.options);
    return 'tooLong' in made ? { ...made, code: held.code } : made;
  }
  return { link: appLink(location.origin) };
}
