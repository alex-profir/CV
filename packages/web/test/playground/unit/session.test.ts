// The Playground's session store (data-model.md Session).
import { describe, expect, test } from 'vitest';
import { createStore, initialSession } from '../../../src/apps/playground/session.ts';
import { addLogs } from '../../../src/apps/playground/logbook.ts';
import { HOME, pickerAt } from '../../helpers/picker.ts';
import { refusalText } from '../../../src/apps/files/words.ts';

describe('008-typescript-playground-FR-005 008-typescript-playground-FR-061: the session outlives every view of it', () => {
  test("the initial state: download idle, the JavaScript pane, no panel, no popup, keeping, no pending link", () => {
    const state = createStore().get();
    expect(state).toMatchObject({ download: { kind: 'idle' }, pane: 'javascript', panel: 'none', popup: 'none', keeping: 'yes', pendingLink: { kind: 'none' }, run: null, message: null, viewState: null });
  });

  test('subscribers see each change, and an unchanged update tells no one', () => {
    const store = createStore();
    const seen: string[] = [];
    store.subscribe(() => seen.push(store.get().pane));
    store.update({ pane: 'errors' });
    store.update((state) => ({ pane: state.pane === 'errors' ? 'logs' : 'javascript' }));
    store.update({ pane: 'logs' });
    expect(seen).toEqual(['errors', 'logs']);
  });

  test('the state survives every subscriber leaving and a new one arriving, as an unmount and a mount', () => {
    const store = createStore();
    const leave = store.subscribe(() => undefined);
    store.update({ options: { noUnusedLocals: true }, pane: 'declarations', viewState: { cursor: 3 } });
    leave();
    let calls = 0;
    store.subscribe(() => (calls += 1));
    expect(store.get()).toMatchObject({ options: { noUnusedLocals: true }, pane: 'declarations', viewState: { cursor: 3 } });
    store.update({ pane: 'logs' });
    expect(calls).toBe(1);
  });

  test('close ends the run, empties the logs, closes popups and panels and clears the message, keeping the options and the view state', () => {
    const store = createStore();
    store.update({
      options: { target: 'ES2020' },
      viewState: { cursor: 9 },
      panel: 'options',
      popup: 'stuck',
      message: { kind: 'info', text: 'sharedOpened', actions: [], id: 1 },
      logs: addLogs(initialSession().logs, [{ id: 1, level: 'log', values: [{ t: 'str', v: 'hi' }] }]),
      run: { id: 1, startedAt: 0, state: 'running', pending: { timers: 1, requests: 0 }, blockedSince: null, stuck: 'no', askAgainAt: null, uncaught: 0, outcome: null },
    });
    store.close();
    expect(store.get()).toMatchObject({ run: null, popup: 'none', panel: 'none', message: null, options: { target: 'ES2020' }, viewState: { cursor: 9 } });
    expect(store.get().logs.entries).toEqual([]);
  });
});

type SaveAsProps = { start: string; name: string; onSave: (folder: string, name: string) => { ok: boolean }; refused?: string };

// A picker holding `~/fizzbuzz.ts` as saved.
function holding(text = 'one') {
  const at = pickerAt(text);
  at.store.makeFile(HOME, 'fizzbuzz.ts', text);
  at.picker.lp(`${HOME}/fizzbuzz.ts`);
  return at;
}

describe('010-files-app-FR-052: Save writes the open file; with no file or a read-only one it is Save As', () => {
  test('Save writes the editor\'s text to the open file and clears unsaved', () => {
    const at = holding();
    at.type('two');
    expect(at.session.get().title).toBe('~/fizzbuzz.ts · Unsaved changes');
    at.picker.run('save');
    expect(at.store.entry(`${HOME}/fizzbuzz.ts`)?.text).toBe('two');
    expect(at.session.get().title).toBe('~/fizzbuzz.ts');
    expect(at.announced).toEqual(['Saved fizzbuzz.ts']);
  });

  test('with no file, Save opens Save As at home with `untitled.ts`, and saving there opens the new file', () => {
    const at = pickerAt('code');
    at.picker.run('save');
    const props = at.props<SaveAsProps>();
    expect([props.start, props.name]).toEqual([HOME, 'untitled.ts']);
    expect(props.onSave(HOME, 'untitled.ts').ok).toBe(true);
    expect(at.store.entry(`${HOME}/untitled.ts`)?.text).toBe('code');
    expect(at.session.get().file).toEqual({ path: `${HOME}/untitled.ts`, saved: 'code', readOnly: false });
    expect(at.dialog()).toBeNull();
  });

  test('a read-only file\'s Save is Save As, and its file is left unwritten', () => {
    const at = pickerAt('code');
    at.session.update({ file: { path: `${HOME}/site.ts`, saved: 'code', readOnly: true } });
    at.picker.run('save');
    expect(at.props<SaveAsProps>().name).toBe('untitled.ts');
  });

  test('Save As refuses a taken name and a site folder, saying why, and writes nothing', () => {
    const at = holding();
    at.store.makeFile(HOME, 'other.ts', 'other');
    at.picker.run('saveAs');
    const { onSave } = at.props<SaveAsProps>();
    expect(onSave(HOME, 'other.ts')).toEqual({ ok: false, refusal: 'taken' });
    expect(onSave(`${HOME}/work`, 'x.ts')).toEqual({ ok: false, refusal: 'protected' });
    expect(at.store.entry(`${HOME}/other.ts`)?.text).toBe('other');
    expect(at.session.get().file?.path).toBe(`${HOME}/fizzbuzz.ts`);
  });

  test('Save As onto a file another window holds with unsaved changes is refused, saying so, and writes nothing', () => {
    const at = holding();
    at.store.makeFile(HOME, 'other.ts', 'other');
    at.elsewhere.add(`${HOME}/other.ts`);
    at.picker.run('saveAs');
    expect(at.props<{ onReplace: (folder: string, name: string) => unknown }>().onReplace(HOME, 'other.ts')).toEqual({ ok: false, refusal: 'openElsewhere' });
    expect(refusalText('openElsewhere', 'other.ts')).toBe('other.ts is open in another window with unsaved changes. Save or close it there first.');
    expect([at.store.entry(`${HOME}/other.ts`)?.text, at.session.get().file?.path, at.moved]).toEqual(['other', `${HOME}/fizzbuzz.ts`, []]);
  });
});

describe('010-files-app-FR-054: the open file\'s changes elsewhere are followed', () => {
  test('a change with nothing unsaved replaces the text; with unsaved text the text stays and the change is said', () => {
    const at = holding();
    at.store.write(`${HOME}/fizzbuzz.ts`, 'theirs');
    expect(at.code()).toBe('theirs');
    expect(at.session.get().title).toBe('~/fizzbuzz.ts');
    at.type('mine');
    at.store.write(`${HOME}/fizzbuzz.ts`, 'theirs again');
    expect(at.code()).toBe('mine');
    expect(at.session.get().title).toBe('~/fizzbuzz.ts · Unsaved changes');
    expect(at.messages).toEqual([{ text: 'fileChanged', name: 'fizzbuzz.ts' }]);
  });

  test('a rename follows the new path; a deletion leaves no file, the text unsaved, and says so', () => {
    const at = holding();
    at.store.rename(`${HOME}/fizzbuzz.ts`, 'fb.ts');
    expect(at.session.get().file?.path).toBe(`${HOME}/fb.ts`);
    expect(at.session.get().title).toBe('~/fb.ts');
    at.store.remove(`${HOME}/fb.ts`);
    expect(at.session.get().file).toBeNull();
    expect(at.code()).toBe('one');
    expect(at.session.get().title).toBe('Playground · Unsaved changes');
    expect(at.messages).toEqual([{ text: 'fileGone', name: 'fb.ts' }]);
    // The window now holds no file, so its id names none.
    expect(at.moved).toEqual([`${HOME}/fb.ts`, undefined]);
  });

  test("a rename onto a file another window holds with unsaved changes leaves that window its file: this one loses its file and keeps its text", () => {
    const at = holding();
    at.store.makeFile(HOME, 'other.ts', 'other');
    at.elsewhere.add(`${HOME}/other.ts`);
    at.store.apply({ set: [{ path: `${HOME}/other.ts`, kind: 'file', text: 'one', time: 1 }], removed: [`${HOME}/fizzbuzz.ts`], moved: [{ from: `${HOME}/fizzbuzz.ts`, to: `${HOME}/other.ts` }] }, 'terminal');
    expect([at.session.get().file, at.code(), at.session.get().title, at.moved]).toEqual([null, 'one', 'Playground · Unsaved changes', [undefined]]);
    expect(at.messages).toEqual([{ text: 'fileGone', name: 'fizzbuzz.ts' }]);
  });
});

describe('010-files-app-FR-055: anything that replaces unsaved text asks first', () => {
  test('nothing unsaved: nothing asked, and the action runs', () => {
    const at = holding();
    let ran = 0;
    expect(at.picker.ask(() => (ran += 1))).toBe(false);
    expect(ran).toBe(0);
  });

  test('unsaved: Cancel keeps everything; Don\'t save runs the action once; Save writes the file, then runs it', () => {
    const at = holding();
    at.type('mine');
    let ran = 0;
    const action = () => {
      // The action asks again, as an example or Reset does: answered, it passes.
      if (!at.picker.ask(action)) ran += 1;
    };
    expect(at.picker.ask(action)).toBe(true);
    at.answer('Cancel');
    expect([ran, at.dialog()]).toEqual([0, null]);
    expect(at.picker.ask(action)).toBe(true);
    at.answer("Don't save");
    expect([ran, at.store.entry(`${HOME}/fizzbuzz.ts`)?.text]).toEqual([1, 'one']);
    expect(at.picker.ask(action)).toBe(true);
    at.answer('Save');
    expect([ran, at.store.entry(`${HOME}/fizzbuzz.ts`)?.text]).toEqual([2, 'mine']);
  });

  test('Open asks nothing when unsaved: the chosen file goes to a window of its own and this one keeps its text', () => {
    const at = holding();
    at.type('mine');
    at.picker.run('open');
    at.props<{ onOpen: (path: string) => void }>().onOpen(`${HOME}/other.ts`);
    expect(at.opened).toEqual([{ app: 'playground', path: `${HOME}/other.ts` }]);
    expect([at.dialog(), at.code(), at.session.get().title]).toEqual([null, 'mine', '~/fizzbuzz.ts · Unsaved changes']);
  });
});
