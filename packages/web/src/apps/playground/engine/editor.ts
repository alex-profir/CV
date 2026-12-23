// Monaco, set up as the Playground's editor (playground research R1, R6, R9, R10, R12,
// R14, R23): only the features PLAY-015 and PLAY-081 to PLAY-085 need, Monaco's
// TypeScript language features over our worker, one model for each window's
// code (FILES-050, FILES-057), all sharing Monaco and the worker.
// Monaco's TypeScript features first: through their worker manager they
// register every editor contribution and its services, which must happen
// before `monaco-editor/editor` starts the editor's services, or a
// contribution finds its service missing.
// These two register services, and must come first. Imported only through the
// language features they register too late, and the code lens and drop
// contributions throw on every editor start for want of them.
import 'monaco-editor/editor/contrib/codelens/browser/codeLensCache';
import 'monaco-editor/editor/common/services/treeViewsDndService';
import { getTypeScriptWorker, typescriptDefaults } from 'monaco-editor/languages/features/typescript/register';
import 'monaco-editor/languages/definitions/typescript/register';
import { KeyCode, KeyMod, MarkerSeverity, Uri, editor, languages } from 'monaco-editor/editor';
import { conf, language } from 'monaco-editor/languages/definitions/typescript/typescript';
import 'monaco-editor/features/anchorSelect/register';
import 'monaco-editor/features/bracketMatching/register';
import 'monaco-editor/features/caretOperations/register';
import 'monaco-editor/features/clipboard/register';
import 'monaco-editor/features/codeAction/register';
import 'monaco-editor/features/codicon/register';
import 'monaco-editor/features/comment/register';
import 'monaco-editor/features/contextmenu/register';
import 'monaco-editor/features/cursorUndo/register';
import 'monaco-editor/features/documentSymbols/register';
import 'monaco-editor/features/find/register';
import 'monaco-editor/features/folding/register';
import 'monaco-editor/features/format/register';
import 'monaco-editor/features/gotoError/register';
import 'monaco-editor/features/gotoLine/register';
import 'monaco-editor/features/gotoSymbol/register';
import 'monaco-editor/features/hover/register';
import 'monaco-editor/features/indentation/register';
import 'monaco-editor/features/lineSelection/register';
import 'monaco-editor/features/linesOperations/register';
import 'monaco-editor/features/multicursor/register';
import 'monaco-editor/features/parameterHints/register';
import 'monaco-editor/features/quickCommand/register';
import 'monaco-editor/features/quickHelp/register';
import 'monaco-editor/features/quickOutline/register';
import 'monaco-editor/features/readOnlyMessage/register';
import 'monaco-editor/features/referenceSearch/register';
import 'monaco-editor/features/rename/register';
import 'monaco-editor/features/semanticTokens/register';
import 'monaco-editor/features/smartSelect/register';
import 'monaco-editor/features/snippet/register';
import 'monaco-editor/features/suggest/register';
import 'monaco-editor/features/toggleTabFocusMode/register';
import 'monaco-editor/features/wordHighlighter/register';
import 'monaco-editor/features/wordOperations/register';
import 'monaco-editor/features/wordPartOperations/register';
// Tab moving focus is one setting for every editor of the page; the
// editor's option doesn't report its changes, so its emitter is read.
import { TabFocus } from 'monaco-editor/editor/browser/config/tabFocus';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import TsWorker from './ts.worker.ts?worker';
import type { Refactor, Runnable } from './ts.worker.ts';
import { compilerOptions } from '../compiler-options.ts';
import type { ChangedOptions, CheckResult } from '../types.ts';
import { mendListAria } from './aria.ts';
import type { EditorTheme, EditorView, EngineInit, OutputView } from './contract.ts';
import { THEME, defineTheme } from './theme.ts';

export const CODE_URI = Uri.parse('file:///playground.ts');

// A language for the output panes: TypeScript's colors with no language
// service, so their text is never checked as code.
const OUTPUT_LANGUAGE = 'playground-output';

// Monaco reads Linux from the user agent too, and has keys of its own there.
const LINUX = navigator.userAgent.includes('Linux');

// How long a check may stay out before it counts as lost.
const CHECK_LIMIT_MS = 15_000;

let set = false;

// The engines holding each model, by its address. An engine given up on
// while it started is disposed only when it finishes, perhaps with a newer
// one already using the model, so the last to go disposes it.
const modelUsers = new Map<string, number>();

// The windows' code models (FILES-050): the only models typed in
// and checked. Anything else an editor shows, as Peek shows `cv`'s types,
// is read only.
const codeModels = new Set<editor.ITextModel>();
const isCode = (model: editor.ITextModel | null) => model !== null && codeModels.has(model);

// The compiler options set in the worker, shared by every window (FILES-057),
// and each engine's way to start its check over when they change.
let optionsSet = '';
const restarts = new Set<() => void>();

const worker = async (uri: Uri): Promise<WorkerProxy> => {
  const get = await getTypeScriptWorker();
  return (await get(uri)) as unknown as WorkerProxy;
};

// Monaco's workers, from the engine's own folder (playground research R3, R6), and what
// serves every window's model alike, registered once.
function setUp(init: EngineInit): void {
  if (set) return;
  set = true;
  (globalThis as { MonacoEnvironment?: unknown }).MonacoEnvironment = {
    getWorker: (_id: string, label: string) => (label === 'typescript' || label === 'javascript' ? new TsWorker({ name: label }) : new EditorWorker({ name: label })),
  };
  languages.register({ id: OUTPUT_LANGUAGE });
  languages.setLanguageConfiguration(OUTPUT_LANGUAGE, conf as languages.LanguageConfiguration);
  languages.setMonarchTokensProvider(OUTPUT_LANGUAGE, language as languages.IMonarchLanguage);
  defineTheme(init.theme);
  typescriptDefaults.setEagerModelSync(true);
  typescriptDefaults.setExtraLibs([
    { content: init.cvTypes, filePath: 'file:///cv.d.ts' },
    { content: init.globalsTypes, filePath: 'file:///playground-globals.d.ts' },
  ]);
  // Our markers come from getCheck (R7).
  typescriptDefaults.setModeConfiguration({
    completionItems: true,
    hovers: true,
    documentSymbols: true,
    definitions: true,
    references: true,
    documentHighlights: true,
    rename: true,
    diagnostics: false,
    documentRangeFormattingEdits: true,
    signatureHelp: true,
    onTypeFormattingEdits: true,
    codeActions: true,
    inlayHints: false,
  });

  // Names colored by what TypeScript knows they are (PLAY-068): the theme's
  // `function`, `property` and `type` rules, for what the tokenizer can't
  // tell from the text alone. TypeScript's 2020 kinds, by their number.
  const NAME_KINDS = ['type', 'type', 'type', 'type', 'type', 'type', 'parameter', 'variable', 'property', 'property', 'function', 'function'];
  const legend = { tokenTypes: [...new Set(NAME_KINDS)], tokenModifiers: [] };
  languages.registerDocumentRangeSemanticTokensProvider('typescript', {
    getLegend: () => legend,
    provideDocumentRangeSemanticTokens: async (asked, range) => {
      if (!isCode(asked)) return null;
      const version = asked.getVersionId();
      const start = asked.getOffsetAt(range.getStartPosition());
      const spans = await (await worker(asked.uri)).getNameKinds(asked.uri.toString(), start, asked.getOffsetAt(range.getEndPosition()) - start);
      if (asked.isDisposed() || asked.getVersionId() !== version) return null;
      const data: number[] = [];
      let lastLine = 0;
      let lastColumn = 0;
      for (let at = 0; at + 2 < spans.length; at += 3) {
        const kind = NAME_KINDS[(spans[at + 2]! >> 8) - 1];
        if (kind === undefined) continue;
        const where = asked.getPositionAt(spans[at]!);
        const line = where.lineNumber - 1;
        const column = where.column - 1;
        data.push(line - lastLine, line === lastLine ? column - lastColumn : column, spans[at + 1]!, legend.tokenTypes.indexOf(kind), 0);
        lastLine = line;
        lastColumn = column;
      }
      return { data: new Uint32Array(data) };
    },
  });

  // A definition in another file, as `cv`'s or `console`'s, can't open in an
  // editor of its own: it shows in place, as Peek shows it (PLAY-081).
  editor.registerEditorOpener({
    openCodeEditor: (source, resource) => {
      if ([...codeModels].some((model) => model.uri.toString() === resource.toString())) return false;
      source.trigger('playground', 'editor.action.peekDefinition', null);
      return true;
    },
  });

  // What Peek shows of another file can't be typed in: only the code has a
  // check, and a change there would show nowhere (PLAY-015, PLAY-029).
  editor.onDidCreateEditor((created) => {
    created.onDidChangeModel(() => {
      const shown = created.getModel() as editor.ITextModel | null;
      if (shown !== null) (created as editor.IStandaloneCodeEditor).updateOptions({ readOnly: !isCode(shown) });
    });
  });

  // TypeScript's refactorings, at the selection, from the keyboard and the
  // lightbulb (PLAY-082): Monaco's own features ask only for fixes to marked errors.
  languages.registerCodeActionProvider(
    'typescript',
    {
      provideCodeActions: async (asked, range, context) => {
        if (!isCode(asked)) return { actions: [], dispose: () => undefined };
        const version = asked.getVersionId();
        const start = asked.getOffsetAt(range.getStartPosition());
        const found = await (await worker(asked.uri)).getRefactors(asked.uri.toString(), start, asked.getOffsetAt(range.getEndPosition()), context.trigger === languages.CodeActionTriggerType.Invoke);
        if (asked.isDisposed() || asked.getVersionId() !== version) return { actions: [], dispose: () => undefined };
        return {
          actions: found.map((action) => ({
            title: action.title,
            kind: action.kind,
            edit: {
              edits: action.edits.map((change) => {
                const from = asked.getPositionAt(change.start);
                const to = asked.getPositionAt(change.start + change.length);
                return { resource: asked.uri, versionId: version, textEdit: { range: { startLineNumber: from.lineNumber, startColumn: from.column, endLineNumber: to.lineNumber, endColumn: to.column }, text: change.text } };
              }),
            },
          })),
          dispose: () => undefined,
        };
      },
    },
    { providedCodeActionKinds: ['refactor'] },
  );
}

// Sets the compiler options every window shares (FILES-057). Setting them
// restarts the worker, so only when they differ, and a check out on the old
// worker gives way, in every window, to one with the new options: true then.
function shareOptions(options: ChangedOptions): boolean {
  const key = JSON.stringify(compilerOptions(options));
  if (key === optionsSet) return false;
  optionsSet = key;
  typescriptDefaults.setCompilerOptions(compilerOptions(options) as never);
  return true;
}

type WorkerProxy = {
  getCheck(fileName: string, packagesMessage: string): Promise<CheckResult | null>;
  getNameKinds(fileName: string, start: number, length: number): Promise<number[]>;
  getRunnable(fileName: string): Promise<Runnable | null>;
  getRefactors(fileName: string, start: number, end: number, invoked: boolean): Promise<Refactor[]>;
  getVersion(): Promise<string>;
};

const SEVERITY: Record<string, MarkerSeverity> = { error: MarkerSeverity.Error, warning: MarkerSeverity.Warning };

export type Editing = ReturnType<typeof createEditing>;

export function createEditing(init: EngineInit) {
  setUp(init);
  shareOptions(init.options);
  const uri = init.uri === undefined ? CODE_URI : Uri.parse(init.uri);
  const model = editor.getModel(uri) ?? editor.createModel(init.code, 'typescript', uri);
  const address = uri.toString();
  modelUsers.set(address, (modelUsers.get(address) ?? 0) + 1);
  codeModels.add(model);
  model.updateOptions({ tabSize: 2, insertSpaces: true });
  let view: editor.IStandaloneCodeEditor | null = null;
  let checking: symbol | null = null;
  let again = false;

  const changes = model.onDidChangeContent(() => init.onChange(model.getVersionId()));
  const restart = () => {
    checking = null;
    check();
  };
  restarts.add(restart);

  const ownWorker = () => worker(model.uri);

  // Whether a result came. One past the limit still counts while it's for the
  // code and options as they are; only a worker that restarted never answers.
  async function checkOnce(asked: symbol, optionsAsked: string): Promise<boolean> {
    const result = await (await ownWorker()).getCheck(address, init.text.packages);
    if (model.isDisposed()) return true;
    const late = asked !== checking;
    if (late && (result === null || optionsAsked !== optionsSet || result.version !== model.getVersionId())) return true;
    if (result === null) return false;
    if (result.version === model.getVersionId()) {
      editor.setModelMarkers(
        model,
        'playground',
        result.diagnostics.map((entry) => ({ startLineNumber: entry.line, startColumn: entry.column, endLineNumber: entry.endLine, endColumn: Math.max(entry.endColumn, entry.column + (entry.endLine === entry.line ? 1 : 0)), message: entry.message, code: entry.code === 0 ? undefined : String(entry.code), severity: SEVERITY[entry.category] ?? MarkerSeverity.Error, source: 'ts' })),
      );
    }
    init.onCheck(result);
    return true;
  }

  // One check at a time; a change while one is out queues one more (R7). A
  // check on a worker that restarted may never settle, so one that takes too
  // long counts as lost, and is still taken if it comes.
  function check(): void {
    if (checking !== null) {
      again = true;
      return;
    }
    const mine = (checking = Symbol('check'));
    const settled = (came: boolean) => {
      if (checking !== mine) return;
      clearTimeout(limit);
      checking = null;
      if (!came) init.onCheckLost();
      if (again) {
        again = false;
        check();
      }
    };
    const limit = setTimeout(() => settled(false), CHECK_LIMIT_MS);
    void checkOnce(mine, optionsSet)
      .catch(() => false)
      .then(settled);
  }

  function mountEditor(element: HTMLElement, viewState: unknown | null, description: string): EditorView {
    const describedBy = `playground-editor-description-${Math.random().toString(36).slice(2)}`;
    const note = document.createElement('p');
    note.id = describedBy;
    note.hidden = true;
    note.textContent = description;
    element.append(note);
    const created = editor.create(element, {
      model,
      theme: THEME,
      ariaLabel: init.text.editorName,
      accessibilitySupport: 'on',
      editContext: false,
      automaticLayout: true,
      minimap: { enabled: false },
      fontFamily: init.theme.fontFamily,
      fontSize: init.theme.fontSize,
      lineHeight: init.theme.lineHeight,
      lineDecorationsWidth: 0,
      lineNumbersMinChars: 3,
      padding: { top: init.theme.inset },
      // The gutter holds the lightbulb, before the line numbers (PLAY-082).
      glyphMargin: true,
      // Folding by its keys and the palette: the design's gutter draws no
      // folding controls.
      folding: true,
      showFoldingControls: 'never',
      scrollBeyondLastLine: false,
      renderLineHighlight: 'all',
      cursorBlinking: 'solid',
      fixedOverflowWidgets: false,
      lightbulb: { enabled: editor.ShowLightbulbIconMode.OnCode },
      tabSize: 2,
      insertSpaces: true,
      stickyScroll: { enabled: false },
      // A setting Monaco keeps for every editor: the output panes' language
      // has no provider, so it colors only the code.
      'semanticHighlighting.enabled': true,
    });
    view = created;
    // The gutter is the design's width, the lightbulb's lane and the line
    // numbers, and the code starts the inset after it; refitted as the
    // numbers grow or the font loads.
    const fitGutter = () => {
      const layout = created.getLayoutInfo();
      const rest = Math.max(0, init.theme.gutter + init.theme.inset - layout.glyphMarginWidth - layout.lineNumbersWidth);
      if (rest !== layout.decorationsWidth) created.updateOptions({ lineDecorationsWidth: rest });
    };
    fitGutter();
    created.onDidLayoutChange(fitGutter);
    const input = created.getDomNode()?.querySelector('textarea');
    input?.setAttribute('aria-describedby', describedBy);
    // Keys a browser keeps (R12, PLAY-084): Ctrl+Shift+P opens Firefox's private
    // window, Ctrl+L the address bar in every browser. And VoiceOver keeps
    // Ctrl+Option with the arrows on a Mac.
    editor.addKeybindingRules([
      { keybinding: KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.KeyP, command: '-editor.action.quickCommand' },
      { keybinding: KeyMod.CtrlCmd | KeyCode.KeyL, command: '-expandLineSelection' },
      { keybinding: KeyMod.WinCtrl | KeyMod.Alt | KeyCode.LeftArrow, command: '-cursorWordPartLeft' },
      { keybinding: KeyMod.WinCtrl | KeyMod.Alt | KeyCode.RightArrow, command: '-cursorWordPartRight' },
      // Each has another key, free of all of those (PLAY-084).
      { keybinding: KeyMod.chord(KeyMod.CtrlCmd | KeyCode.KeyK, KeyCode.KeyL), command: 'expandLineSelection', when: 'textInputFocus' },
      // Run has Monaco's key for this one (PLAY-083).
      { keybinding: KeyMod.CtrlCmd | KeyCode.Enter, command: '-editor.action.insertLineAfter' },
      { keybinding: KeyMod.chord(KeyMod.CtrlCmd | KeyCode.KeyK, KeyCode.Enter), command: 'editor.action.insertLineAfter', when: 'editorTextFocus && !editorReadonly' },
      ...(init.mac
        ? [
            { keybinding: KeyMod.chord(KeyMod.CtrlCmd | KeyCode.KeyK, KeyCode.LeftArrow), command: 'cursorWordPartLeft', when: 'textInputFocus' },
            { keybinding: KeyMod.chord(KeyMod.CtrlCmd | KeyCode.KeyK, KeyCode.RightArrow), command: 'cursorWordPartRight', when: 'textInputFocus' },
          ]
        : []),
    ]);
    // On Linux, the list's keys in place of Monaco's own (PLAY-083): its format
    // key is Ctrl+Shift+I, the developer tools', and it gives Shift+Alt with the
    // arrows to adding cursors, which keep Ctrl+Shift with the arrows.
    if (LINUX) {
      const editable = 'editorTextFocus && !editorReadonly';
      editor.addKeybindingRules([
        { keybinding: KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.KeyI, command: '-editor.action.formatDocument' },
        { keybinding: KeyMod.Shift | KeyMod.Alt | KeyCode.KeyF, command: 'editor.action.formatDocument', when: `editorHasDocumentFormattingProvider && ${editable}` },
        { keybinding: KeyMod.CtrlCmd | KeyMod.Shift | KeyMod.Alt | KeyCode.DownArrow, command: '-editor.action.copyLinesDownAction' },
        { keybinding: KeyMod.Shift | KeyMod.Alt | KeyCode.DownArrow, command: '-editor.action.insertCursorBelow' },
        { keybinding: KeyMod.Shift | KeyMod.Alt | KeyCode.DownArrow, command: 'editor.action.copyLinesDownAction', when: editable },
        { keybinding: KeyMod.CtrlCmd | KeyMod.Shift | KeyMod.Alt | KeyCode.UpArrow, command: '-editor.action.copyLinesUpAction' },
        { keybinding: KeyMod.Shift | KeyMod.Alt | KeyCode.UpArrow, command: '-editor.action.insertCursorAbove' },
        { keybinding: KeyMod.Shift | KeyMod.Alt | KeyCode.UpArrow, command: 'editor.action.copyLinesUpAction', when: editable },
        { keybinding: KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.F10, command: '-editor.action.peekDefinition' },
        { keybinding: KeyMod.Alt | KeyCode.F12, command: 'editor.action.peekDefinition', when: 'editorHasDefinitionProvider && editorTextFocus && !isInEmbeddedEditor' },
      ]);
    }
    created.addAction({ id: 'playground.run', label: init.text.runCommand, keybindings: [KeyMod.CtrlCmd | KeyCode.Enter], run: () => init.onCommand('playground.run') });
    created.addAction({ id: 'playground.keys', label: init.text.keysCommand, keybindings: [KeyMod.Alt | KeyCode.F1], run: () => init.onCommand('playground.keys') });
    if (viewState !== null) created.restoreViewState(viewState as editor.ICodeEditorViewState);
    created.onDidChangeCursorPosition((event) => init.onCursor?.({ line: event.position.lineNumber, column: event.position.column }));
    // The message of the first mark on the cursor's line, after the line,
    // as the design shows it (PLAY-016).
    const inline = created.createDecorationsCollection();
    const showInline = () => {
      const line = created.getPosition()?.lineNumber;
      const mark = line === undefined ? undefined : editor.getModelMarkers({ resource: model.uri, owner: 'playground' }).find((entry) => entry.startLineNumber === line);
      if (line === undefined || mark === undefined) return inline.clear();
      const end = model.getLineMaxColumn(line);
      inline.set([
        {
          range: { startLineNumber: line, startColumn: end, endLineNumber: line, endColumn: end },
          options: { showIfCollapsed: true, after: { content: mark.message.split('\n')[0]!, inlineClassName: mark.severity === MarkerSeverity.Warning ? 'playground-inline-message is-warning' : 'playground-inline-message' } },
        },
      ]);
    };
    created.onDidChangeCursorPosition(showInline);
    const markers = editor.onDidChangeMarkers((uris) => {
      if (uris.some((uri) => uri.toString() === model.uri.toString())) showInline();
    });
    const tabFocus = TabFocus.onDidChangeTabFocus((on) => init.onTabFocus?.(on));
    const unmend = mendListAria(element.closest('.playground') ?? element);
    created.onDidDispose(() => {
      unmend();
      markers.dispose();
      tabFocus.dispose();
    });
    showInline();
    return {
      saveViewState: () => created.saveViewState(),
      focus: () => created.focus(),
      layout: () => created.layout(),
      dispose: () => {
        if (view === created) view = null;
        created.dispose();
        note.remove();
      },
    };
  }

  function mountOutput(element: HTMLElement, kind: 'javascript' | 'declarations'): OutputView {
    const output = editor.createModel('', OUTPUT_LANGUAGE, Uri.parse(`playground-output:///${kind}-${Math.random().toString(36).slice(2)}`));
    const created = editor.create(element, {
      model: output,
      theme: THEME,
      readOnly: true,
      domReadOnly: true,
      ariaLabel: kind === 'javascript' ? init.text.javascriptName : init.text.declarationsName,
      lineNumbers: 'off',
      minimap: { enabled: false },
      automaticLayout: true,
      fontFamily: init.theme.fontFamily,
      fontSize: init.theme.fontSize,
      lineHeight: init.theme.lineHeight,
      folding: false,
      glyphMargin: false,
      lineDecorationsWidth: init.theme.inset,
      scrollBeyondLastLine: false,
      renderLineHighlight: 'none',
      editContext: false,
      contextmenu: false,
      stickyScroll: { enabled: false },
    });
    return {
      setText: (text) => {
        if (output.getValue() !== text) output.setValue(text);
      },
      layout: () => created.layout(),
      dispose: () => {
        created.dispose();
        output.dispose();
      },
    };
  }

  function replaceCode(code: string): void {
    model.pushStackElement();
    model.pushEditOperations([], [{ range: model.getFullModelRange(), text: code }], () => null);
    model.pushStackElement();
    // The old code's marks don't belong to the new code: none shows until
    // its own check comes back.
    editor.setModelMarkers(model, 'playground', []);
    view?.setPosition({ lineNumber: 1, column: 1 });
  }

  function setOptions(options: ChangedOptions): void {
    if (shareOptions(options)) for (const restartOne of [...restarts]) restartOne();
    else check();
  }

  function reveal(line: number, column: number): void {
    if (view === null) return;
    view.setPosition({ lineNumber: line, column });
    view.revealPositionInCenterIfOutsideViewport({ lineNumber: line, column });
    view.focus();
  }

  type KeybindingService = { lookupKeybinding(id: string): { getLabel(): string | null } | undefined };

  function commands(): { id: string; label: string; keys: string[] }[] {
    if (view === null) return [];
    const keys = (view as unknown as { _standaloneKeybindingService?: KeybindingService })._standaloneKeybindingService;
    return view
      .getSupportedActions()
      .map((action) => ({ id: action.id, label: action.label, keys: [keys?.lookupKeybinding(action.id)?.getLabel() ?? ''].filter((key) => key !== '') }))
      .filter((action) => action.label !== '');
  }

  function runCommand(id: string): void {
    if (view === null) return;
    view.focus();
    const action = view.getAction(id);
    if (action !== null) void action.run();
    else view.trigger('playground', id, null);
  }

  return {
    model,
    worker: ownWorker,
    check,
    mountEditor,
    mountOutput,
    replaceCode,
    setOptions,
    reveal,
    commands,
    runCommand,
    undo: () => (view !== null ? view.trigger('playground', 'undo', null) : void model.undo()),
    getCode: () => model.getValue(),
    version: () => model.getVersionId(),
    dispose: () => {
      view?.dispose();
      changes.dispose();
      restarts.delete(restart);
      const users = (modelUsers.get(address) ?? 1) - 1;
      modelUsers.set(address, users);
      if (users > 0) return;
      modelUsers.delete(address);
      codeModels.delete(model);
      model.dispose();
    },
  };
}
