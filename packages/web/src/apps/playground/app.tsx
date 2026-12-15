// The Playground's declaration (contracts/shell.md App declaration): both
// shells, nothing needed from the network to open (the engine downloads on
// the first desktop open), focus into the editor once it is ready, its own
// menu items, and the window's close ending what it showed (FR-001, FR-003,
// FR-004, FR-046).
import type { App, AppProps } from '../index.ts';
import { siteText } from '../../site-text.ts';
import { BestOnDesktop } from './BestOnDesktop.tsx';
import { readAddressLink } from './controller.ts';
import type { WindowId } from '@cv/os-core';
import { drop, of } from './controller.ts';
import { openExamplesPanel } from './ExamplesPanel.tsx';
import { openOptionsPanel } from './OptionsPanel.tsx';
import { FileTitle } from './files.tsx';
import { KEY_COMMANDS } from './keys.ts';
import { Playground } from './Playground.tsx';
import { PlaygroundIcon } from './PlaygroundIcon.tsx';
import { holdsLink } from './share.ts';
import { onMac } from './text.ts';

const words = siteText.playground.menu;

// Whether the window shows the Playground, not its specs (FR-005): what opens
// inside it can't show otherwise.
const showing = (w: WindowId) => document.querySelector(`#os [data-view="${w}"] section.playground`) !== null;
const canOpenPanel = (w: WindowId) => of(w).e() !== null && showing(w);
// A popup can't open over the stuck popup, or it would wait behind it (FR-051).
const canOpenPopup = (w: WindowId) => showing(w) && of(w).s.get().run?.stuck !== 'shown';

// A command's key, as the list of keys gives it for the visitor's system.
const keyOf = (id: string) => () => KEY_COMMANDS.find((command) => command.id === id)!.keys[onMac() ? 'mac' : 'other'][0]!;
const noEngine = (w: WindowId) => of(w).e() === null;

export const playgroundApp: App = {
  id: 'playground',
  name: siteText.os.views.playground,
  shells: ['desktop', 'mobile'],
  needsNetwork: false,
  Icon: PlaygroundIcon,
  documents: true,
  WindowTitle: ({ window }) => <FileTitle s={of(window).s} />,
  Content: (props: AppProps) => (props.os.shell === 'mobile' ? <BestOnDesktop /> : <Playground resume={props.resume} p={of(props.window)} />),
  focusOnOpen: '.playground [data-focus-home]',
  menuItems: [
    { key: 'run', label: words.run, shortcut: keyOf('playground.run'), disabled: noEngine, run: (w) => of(w).r(), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-032' },
    { key: 'stop', label: words.stop, disabled: (w) => !of(w).g(), run: (w) => of(w).t(), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-038' },
    // The open file (010-files-app FR-050 to FR-052, design D17).
    { key: 'open', label: words.open, shortcut: keyOf('playground.open'), separatorBefore: true, disabled: noEngine, run: (w) => of(w).fa('open'), 'data-req': '010-files-app-FR-050 010-files-app-FR-051' },
    { key: 'save', label: words.save, shortcut: keyOf('playground.save'), disabled: noEngine, run: (w) => of(w).fa('save'), 'data-req': '010-files-app-FR-050 010-files-app-FR-052' },
    { key: 'saveAs', label: words.saveAs, shortcut: keyOf('playground.saveAs'), disabled: noEngine, run: (w) => of(w).fa('saveAs'), 'data-req': '010-files-app-FR-050 010-files-app-FR-052' },
    { key: 'examples', label: words.examples, separatorBefore: true, disabled: (w) => !canOpenPanel(w), run: (w) => openExamplesPanel(of(w).s), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-027' },
    { key: 'options', label: words.options, disabled: (w) => !canOpenPanel(w), run: (w) => openOptionsPanel(of(w).s), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-024' },
    { key: 'share', label: words.share, disabled: noEngine, run: (w) => void of(w).sc(), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-052' },
    {
      key: 'palette',
      label: words.palette,
      shortcut: 'F1',
      separatorBefore: true,
      disabled: (w) => !canOpenPanel(w),
      run: (w) => requestAnimationFrame(() => of(w).e()?.runCommand('editor.action.quickCommand')),
      'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-085',
    },
    { key: 'keys', label: words.keys, disabled: (w) => !canOpenPopup(w), run: (w) => of(w).s.update({ popup: 'keys' }), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-085' },
    { key: 'reset', label: words.reset, separatorBefore: true, separatorAfter: true, disabled: (w) => !(canOpenPanel(w) && canOpenPopup(w)), run: (w) => of(w).s.update({ popup: 'reset' }), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-080' },
  ],
  // A file's window with unsaved text asks first (010-files-app FR-055).
  beforeClose: (close, w) => (of(w).pf()?.ask(close, true) ? 'wait' : undefined),
  onClose: (w) => {
    of(w).cl();
    drop(w);
  },
  // A shared link opens the Playground. On the desktop its session holds the
  // link until the editor is ready; a phone shows the link's screen.
  opensFromAddress: holdsLink,
  onOpenFromAddress: (shell) => {
    if (shell === 'desktop') readAddressLink();
  },
};
