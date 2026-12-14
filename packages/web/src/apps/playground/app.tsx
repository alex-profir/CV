// The Playground's declaration (contracts/shell.md App declaration): both
// shells, nothing needed from the network to open (the engine downloads on
// the first desktop open), focus into the editor once it is ready, its own
// menu items, and the window's close ending what it showed (FR-001, FR-003,
// FR-004, FR-046).
import type { App, AppProps } from '../index.ts';
import { siteText } from '../../site-text.ts';
import { BestOnDesktop } from './BestOnDesktop.tsx';
import { plain, readAddressLink } from './controller.ts';
import { openExamplesPanel } from './ExamplesPanel.tsx';
import { openOptionsPanel } from './OptionsPanel.tsx';
import { FileTitle } from './files.tsx';
import { KEY_COMMANDS } from './keys.ts';
import { Playground } from './Playground.tsx';
import { PlaygroundIcon } from './PlaygroundIcon.tsx';
import { holdsLink } from './share.ts';
import { onMac } from './text.ts';

const words = siteText.playground.menu;

// The menu and the title work on the plain Playground until file windows
// have their own (010-files-app T115).
const { s: session, e: currentEngine, fa: fileAction } = plain;

// Whether the window shows the Playground, not its specs (FR-005): what opens
// inside it can't show otherwise.
const showing = () => document.querySelector('#os section.playground') !== null;
const canOpenPanel = () => currentEngine() !== null && showing();
// A popup can't open over the stuck popup, or it would wait behind it (FR-051).
const canOpenPopup = () => showing() && session.get().run?.stuck !== 'shown';

// A command's key, as the list of keys gives it for the visitor's system.
const keyOf = (id: string) => () => KEY_COMMANDS.find((command) => command.id === id)!.keys[onMac() ? 'mac' : 'other'][0]!;
const noEngine = () => currentEngine() === null;

export const playgroundApp: App = {
  id: 'playground',
  name: siteText.os.views.playground,
  shells: ['desktop', 'mobile'],
  needsNetwork: false,
  Icon: PlaygroundIcon,
  WindowTitle: () => <FileTitle s={session} />,
  Content: (props: AppProps) => (props.os.shell === 'mobile' ? <BestOnDesktop /> : <Playground resume={props.resume} p={plain} />),
  focusOnOpen: '.playground [data-focus-home]',
  menuItems: [
    { key: 'run', label: words.run, shortcut: keyOf('playground.run'), disabled: noEngine, run: () => plain.r(), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-032' },
    { key: 'stop', label: words.stop, disabled: () => !plain.g(), run: () => plain.t(), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-038' },
    // The open file (010-files-app FR-050 to FR-052, design D17).
    { key: 'open', label: words.open, shortcut: keyOf('playground.open'), separatorBefore: true, disabled: noEngine, run: () => fileAction('open'), 'data-req': '010-files-app-FR-050 010-files-app-FR-051' },
    { key: 'save', label: words.save, shortcut: keyOf('playground.save'), disabled: noEngine, run: () => fileAction('save'), 'data-req': '010-files-app-FR-050 010-files-app-FR-052' },
    { key: 'saveAs', label: words.saveAs, shortcut: keyOf('playground.saveAs'), disabled: noEngine, run: () => fileAction('saveAs'), 'data-req': '010-files-app-FR-050 010-files-app-FR-052' },
    { key: 'examples', label: words.examples, separatorBefore: true, disabled: () => !canOpenPanel(), run: () => openExamplesPanel(session), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-027' },
    { key: 'options', label: words.options, disabled: () => !canOpenPanel(), run: () => openOptionsPanel(session), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-024' },
    { key: 'share', label: words.share, disabled: noEngine, run: () => void plain.sc(), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-052' },
    {
      key: 'palette',
      label: words.palette,
      shortcut: 'F1',
      separatorBefore: true,
      disabled: () => !canOpenPanel(),
      run: () => requestAnimationFrame(() => currentEngine()?.runCommand('editor.action.quickCommand')),
      'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-085',
    },
    { key: 'keys', label: words.keys, disabled: () => !canOpenPopup(), run: () => session.update({ popup: 'keys' }), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-085' },
    { key: 'reset', label: words.reset, separatorBefore: true, separatorAfter: true, disabled: () => !(canOpenPanel() && canOpenPopup()), run: () => session.update({ popup: 'reset' }), 'data-req': '008-typescript-playground-FR-003 008-typescript-playground-FR-080' },
  ],
  onClose: () => plain.cl(),
  // A shared link opens the Playground. On the desktop its session holds the
  // link until the editor is ready; a phone shows the link's screen.
  opensFromAddress: holdsLink,
  onOpenFromAddress: (shell) => {
    if (shell === 'desktop') readAddressLink();
  },
};
