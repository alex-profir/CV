// The picker bundle (010-files-app research R2, R14): the Playground's Open
// and Save As dialogs, the unsaved question (D20), and the rules of its open
// file, loaded the first time the Playground needs them. Its one export,
// `mount`, fills the React shim from the `os` script's React as Files'
// bundle does, and works on the Playground through the `PickerLink` the `os`
// script lends: its session holds the open file, the title and the dialog.
import { fillReact } from './host-react.ts';
import type { FileAction, FilesHost, PickerFiles, PickerLink, PlaygroundFile } from './host.ts';
import { HOME, nameOf, parentOf } from '../../files/kinds.ts';
import { siteText } from '../../site-text.ts';
import { filesText } from './files-text.ts';
import { Frame } from './Frame.tsx';
import { siteNamesOf } from './listing.ts';
import { Open } from './Open.tsx';
import { SaveAs } from './SaveAs.tsx';
import type { Said } from './SaveAs.tsx';
import { setHost, siteTree } from './site.ts';
import { movedTo, watchStore } from './watch.ts';
import { fill, placeOf, refusalText } from './words.ts';
import './files.css';

const UNSAVED = ` · ${filesText.unsaved}`;

export function mount(host: FilesHost): (link: PickerLink) => PickerFiles & { Open: typeof Open; SaveAs: typeof SaveAs } {
  fillReact(host.react, host.jsx);
  setHost(host);
  host.store.configure({ site: siteNamesOf(siteTree()) });
  return (link) => windowFiles(host, link);
}

// One Playground window's files (010-files-app plan.md "Playground
// instances"): the bundle mounts once a page, and each window lends its own
// `PickerLink`.
function windowFiles(host: FilesHost, link: PickerLink): PickerFiles & { Open: typeof Open; SaveAs: typeof SaveAs } {
  const { store } = host;
  const { s: session, e: engine, m: message, w: withdraw, k: keep, f: focus, r: moveTo, o: openElsewhere } = link;
  // Text whose file went elsewhere: unsaved with no file (FR-054).
  let orphan = false;
  // The unsaved question was answered: the action it held runs unasked.
  let passing = false;

  const file = (): PlaygroundFile | null => session.get().file ?? null;
  const code = (): string | null => engine()?.getCode() ?? null;
  const unsaved = (): boolean => {
    const open = file();
    const now = code();
    return open === null ? orphan : now !== null && now !== open.saved;
  };
  // `~/fizzbuzz.ts`, then ` · Unsaved changes` while unsaved (FR-051, FR-053).
  const retitle = () => {
    const open = file();
    const mark = unsaved() ? UNSAVED : '';
    session.update({ title: open === null ? (orphan ? `${siteText.os.views.playground}${mark}` : null) : `${placeOf(open.path)}${mark}` });
  };
  const setFile = (next: PlaygroundFile | null) => {
    session.update({ file: next });
    keep();
    retitle();
  };
  const show = (dialog: unknown) => session.update({ fileDialog: dialog as never });
  const shut = () => show(null);
  const folderOf = (open: PlaygroundFile | null) => (open !== null && (parentOf(open.path) === HOME || store.entry(parentOf(open.path))?.kind === 'folder') ? parentOf(open.path) : HOME);

  // D20 (FR-055): true when it asks, running `go` after Save or Don't save.
  // Closing the window (D26) puts focus back in the editor after Cancel.
  const ask = (go: () => void, closing = false): boolean => {
    if (passing || !unsaved()) return false;
    const open = file();
    const then = () => {
      shut();
      passing = true;
      try {
        go();
      } finally {
        passing = false;
      }
    };
    show(
      <Frame
        heading={fill(filesText.unsavedHeading, { name: open === null ? filesText.noName : nameOf(open.path) })}
        text={filesText.unsavedText}
        data-req="010-files-app-FR-055"
        home={focus}
        toHome={closing}
        buttons={[
          { label: filesText.save, tone: 'primary', first: true, run: () => save(then) },
          { label: filesText.dontSave, run: then },
          { label: filesText.cancel, safe: true, run: shut },
        ]}
      />,
    );
    return true;
  };
  // Saved, Saved As or Replaced: a file gone before is no longer news
  // (010-files-app FR-054).
  const saved = (path: string, text: string, after?: () => void) => {
    orphan = false;
    withdraw('fileGone');
    setFile({ path, saved: text, readOnly: false });
    // The window is the file's now (FR-052).
    moveTo(path);
    host.announce(fill(filesText.announce.saved, { name: nameOf(path) }));
    after?.();
  };

  // The editor's text to `path` (or by `make`), then that file opened.
  const write = (path: string, after?: () => void, make = () => store.write(path, code() ?? '', 'playground')) => {
    const text = code() ?? '';
    const outcome = make();
    if (outcome.ok) {
      shut();
      saved(path, text, after);
      focus();
    }
    return outcome;
  };

  // Save As (D18, FR-052): a name and a folder, from the open file's or home,
  // refusing names as FR-033 and the site's folders as FR-034.
  const saveAs = (after?: () => void, refused = '') => {
    const open = file();
    show(
      <SaveAs
        start={folderOf(open)}
        name={open === null || open.readOnly ? filesText.untitledCode : nameOf(open.path)}
        refused={refused}
        home={focus}
        data-req="010-files-app-FR-050 010-files-app-FR-052"
        onCancel={shut}
        onSave={(folder, name) => {
          const path = `${folder}/${name}`;
          if (open !== null && !open.readOnly && open.path === path) return write(path, after);
          return write(path, after, () => store.makeFile(folder, name, code() ?? '', 'playground'));
        }}
        // A taken name's file, once the visitor says Replace (D23), unless
        // another window holds it with unsaved changes (FR-052).
        onReplace={(folder, name): Said => (openElsewhere(`${folder}/${name}`) ? { ok: false, refusal: 'openElsewhere' } : write(`${folder}/${name}`, after))}
      />,
    );
  };

  // Save (FR-052): to the open file; Save As with none or a read-only one.
  const save = (after?: () => void) => {
    const open = file();
    const text = code();
    if (text === null) return;
    if (open === null || open.readOnly) return saveAs(after);
    const outcome = store.write(open.path, text, 'playground');
    if (!outcome.ok) return saveAs(after, refusalText(outcome.refusal, nameOf(open.path)));
    shut();
    saved(open.path, text, after);
  };

  // Open (D19): the chosen file in its own window, or its window to the
  // front (FR-050, FR-051); this window's text stays.
  const showOpen = () =>
    show(
      <Open
        start={folderOf(file())}
        onOpen={(path) => {
          shut();
          host.open('playground', { app: 'playground', path });
        }}
        onCancel={shut}
        home={focus}
      />,
    );

  // The engine may still be starting when a file comes from elsewhere.
  const whenReady = (go: () => void) => {
    if (engine() !== null) return go();
    const stop = session.subscribe(() => {
      if (engine() === null) return;
      stop();
      go();
    });
  };

  // The store's changes to the open file (FR-054): a move followed, a
  // deletion leaving the text unsaved with no file, new text taken unless
  // unsaved, when the visitor's is kept and the change said.
  // Its file gone, the window keeps its text unsaved with no file, and an id
  // naming none (FR-054).
  const lose = (path: string) => {
    orphan = true;
    moveTo();
    setFile(null);
    message('warn', 'fileGone', [], { name: nameOf(path) });
  };
  watchStore(store, (change, _before, after) => {
    const open = file();
    if (open === null || change.source === 'playground') return;
    const moved = movedTo(open.path, change);
    // The window follows its file's new name, its id too (FR-054), unless
    // another window holds that name with unsaved changes: that window keeps
    // its file and its text, and this one loses its file.
    if (moved !== null && after.entries.has(moved)) return openElsewhere(moved) ? lose(open.path) : (setFile({ ...open, path: moved }), moveTo(moved));
    const now = after.entries.get(open.path);
    if (now === undefined) return lose(open.path);
    const text = now.text ?? '';
    if (now.kind !== 'file' || text === open.saved) return;
    const kept = unsaved();
    session.update({ file: { ...open, saved: text } });
    if (kept) message('warn', 'fileChanged', [], { name: nameOf(open.path) });
    else engine()?.replaceCode(text);
    retitle();
  });

  const run = (action: FileAction) => {
    // A key pressed while a dialog shows doesn't open another.
    if (code() === null || session.get().fileDialog != null) return;
    if (action === 'open') showOpen();
    else if (action === 'save') save();
    else saveAs();
  };

  return {
    run,
    ask,
    u: unsaved,
    // The window's file, once its editor holds the file's text or its kept
    // unsaved text, marked unsaved (FR-051, FR-053).
    lp: (path) =>
      whenReady(() => {
        const entry = store.entry(path);
        if (entry?.kind === 'file') setFile({ path, saved: entry.text ?? '', readOnly: false });
      }),
    // D27 (FR-050): `text` names the file that didn't open.
    tm: (text) =>
      show(<Frame heading={filesText.tooManyHeading} text={text} data-req="010-files-app-FR-050" home={focus} buttons={[{ label: filesText.ok, tone: 'primary', safe: true, run: shut }]} />),
    close() {
      orphan = false;
      moveTo();
      setFile(null);
    },
    changed: retitle,
    Open,
    SaveAs,
  };
}
