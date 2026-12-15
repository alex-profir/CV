// The words only Files' and the picker's bundles show (010-files-app
// design/wireframes.md Site text and frames, contracts/files-app.md
// Announcements). Patterns hold `{key}` placeholders, filled by `fill`. The
// menu's words, and the ones the Playground shares, are in site-text.ts.
export const filesText = Object.freeze({
  // The toolbar, the list's columns and the status bar (D01, D02).
  label: 'Files',
  up: 'Up',
  home: 'Home',
  back: 'Back',
  place: 'Place',
  newFolder: 'New Folder',
  newFile: 'New File',
  actions: 'Actions',
  columns: { name: 'Name', kind: 'Kind', size: 'Size', changed: 'Changed' },
  items: { one: '{n} item', other: '{n} items' },
  // A visitor's file's size, as the frames write it: B under 1 KB (D01).
  bytes: '{n} B',
  kilobytes: '{n} KB',
  empty: 'This folder is empty.',
  // Each entry's kind in words (FR-004).
  kinds: { folder: 'Folder', cv: 'CV', spec: 'Spec', code: 'Code', text: 'Text' },
  readOnly: 'Read only',
  readOnlyHere: 'Read only here',
  // A code file on a phone (FR-012, P08).
  codeOnPhone: 'This runs in the Playground on a desktop, or in the Terminal with node or ts-node.',
  siteEntry: "{name} is part of the site and can't be changed.",
  // Refused names (FR-033), in the order checked.
  refusals: {
    empty: 'Give it a name.',
    dots: ". and .. can't be names.",
    slash: "A name can't hold /.",
    long: 'A name can be at most 255 characters.',
    taken: 'A file named {name} is already in this folder. Pick another name.',
    protected: "{name} is part of the site and can't be changed.",
    // Save As onto a file open in another Playground window, unsaved (T108).
    openElsewhere: '{name} is open in another window with unsaved changes. Save or close it there first.',
  },
  nameField: 'Name',
  // Dialogs (D07, D08, D09).
  deleteHeading: 'Delete {name}?',
  deleteFolder: { one: '{name} holds {n} item. They are deleted for good, and Files has no trash.', other: '{name} holds {n} items. They are deleted for good, and Files has no trash.' },
  deleteFile: 'It is deleted for good, and Files has no trash.',
  keepIt: 'Keep it',
  delete: 'Delete',
  resetHeading: 'Reset my files?',
  resetText: "This removes the {folders} and {files} you made, in every app. The site's own files stay. The Playground's code is not touched.",
  folders: { one: '{n} folder', other: '{n} folders' },
  files: { one: '{n} file', other: '{n} files' },
  keepThem: 'Keep them',
  reset: 'Reset',
  unsavedHeading: 'Save changes to {name}?',
  unsavedText: "Your changes will be lost if you don't save them.",
  save: 'Save',
  dontSave: "Don't save",
  cancel: 'Cancel',
  // Too many Playground windows (D27); its text is the `os` script's.
  tooManyHeading: 'Close a Playground window first',
  ok: 'OK',
  // The preview and the editor (D03, D04, D11).
  saved: 'Saved',
  unsaved: 'Unsaved changes',
  noName: '(no name)',
  savedNotice: 'Saved {name}.',
  openSpec: 'Open the spec',
  editor: 'Text of {name}',
  // A visitor's file's facts under its name in the preview (D04).
  previewFacts: '{kind} · {size} · changed {time}',
  closePreview: 'Close',
  // Notices (D10 to D15).
  notSavedSpace: 'Not saved. Your files would pass the 1 MB limit. Make room, then save again.',
  showTheirs: 'Show their version',
  notKept: "This browser can't keep your files. They stay until you close this page.",
  namesChanged: 'The site now has a {name} folder. Yours is now called {newName}.',
  unreadable: "Your files couldn't be read. The site's own files are still here.",
  resetAction: 'Reset my files',
  dismiss: 'Dismiss',
  // The space (FR-023).
  spaceUsed: '{used} of 1 MB used',
  megabyte: '1 MB',
  // The folder shown was deleted elsewhere (D21).
  folderGone: '{name} was deleted elsewhere. Files went up to {place}.',
  // Save As and Open (D18, D19), the picker and Files' gone file.
  saveAs: 'Save As',
  open: 'Open',
  untitledCode: 'untitled.ts',
  // Save As would replace a file (D23, FR-052).
  replaceHeading: 'Replace {name}?',
  replaceText: 'A file with that name is already in {folder}. Replacing it puts your code in its place.',
  replace: 'Replace',
  // Announcements (contracts/files-app.md, FR-036).
  announce: {
    folder: { one: '{place}, {n} item', other: '{place}, {n} items' },
    made: 'Made {name}',
    renamed: 'Renamed {old} to {new}',
    deleted: 'Deleted {name}',
    saved: 'Saved {name}',
    reset: 'Your files were reset',
  },
});

export type FilesText = typeof filesText;
