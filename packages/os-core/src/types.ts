// The shell's types (os-shell data-model.md, os-shell contracts/os-core.md). Copied from
// the data model; React's component type is left generic, so this package
// imports nothing from React.

export type ShellName = 'desktop' | 'mobile';

// An app id, or 'about' for About this site, which is a view and not an app.
export type ViewId = 'cv' | 'terminal' | 'playground' | 'files' | 'settings' | 'about';

// A window's id: its view's id for an app's own window, or the view and a
// document, `playground:<place>` with the place URI-encoded, for a
// document's window (FILES-050, SHELL-012).
export type WindowId = ViewId | `${ViewId}:${string}`;

// CSS pixels, relative to the desktop area.
export type Geometry = { x: number; y: number; width: number; height: number };

export type Area = { width: number; height: number };

export type WindowState = {
  // Absent for an app's own window, whose id is its view's.
  id?: WindowId;
  // The window's first id, kept when `rekey` changes `id`, so a shell keeps
  // drawing the same window (FILES-052, FILES-054).
  key?: WindowId;
  view: ViewId;
  // Where it is now, or was when minimized.
  geometry: Geometry;
  minimized: boolean;
  maximized: { restore: Geometry } | null;
  // 'initial' only for the pre-rendered CV window, until measured (R3).
  placement: 'initial' | 'set';
};

// A keyboard move or resize in progress. `start`: the box when the session
// began, which a cancel goes back to; `from`: the box when its kind last
// changed, where a resize's edges already past the screen stop.
export type Session = { kind: 'move' | 'resize'; view: WindowId; start: Geometry; from: Geometry } | null;

export type OsState = {
  // 'both' only before hydration finishes (R2).
  shell: ShellName | 'both';
  // The desktop area, once measured.
  area: Area | null;
  // Front first: DOM and Tab order (R9).
  windows: WindowState[];
  // The focused window, always windows[0] when set.
  focused: WindowId | null;
  session: Session;
  mobile: {
    // The full-screen view, if any.
    open: ViewId | null;
    // scrollTop by view, for this visit (SHELL-034).
    scroll: Partial<Record<ViewId, number>>;
    // A same-URL history entry is pushed (SHELL-050).
    historyEntry: boolean;
  };
  // The views showing their specs, with the app's scroll position to restore
  // (inspector research R2). Kept through minimize, mobile Home and shell changes;
  // removed on close.
  specs: Partial<Record<WindowId, { appScroll: number }>>;
  // Focus moves and announcements for the Os root to run.
  effects: Effect[];
};

// A layout kept between visits (SETTINGS-075, settings contracts/keeping.md
// The session): the windows front first, the focused one, and a phone's
// open app, in the shell it was kept in.
export type KeptWindow = { id: WindowId; geometry: Geometry; minimized: boolean; maximized: Geometry | null; specs: boolean };
export type KeptLayout = { shell: ShellName; windows: KeptWindow[]; focused: WindowId | null; open: ViewId | null };

export type Effect = { kind: 'focus'; target: FocusTarget } | { kind: 'announce'; message: string };

export type FocusTarget =
  | { kind: 'window-title'; view: WindowId }
  | { kind: 'dock-item'; app: string }
  | { kind: 'site-menu' }
  | { kind: 'menu-title'; menu: string }
  | { kind: 'pad'; view: WindowId }
  | { kind: 'mobile-title'; view: ViewId }
  | { kind: 'home-icon'; view: ViewId }
  // the inspector: the spec view's heading, and the view's "Show specs".
  | { kind: 'spec-heading'; view: WindowId }
  | { kind: 'show-specs'; view: WindowId };

// A component, without naming React: the site passes React components.
export type ComponentType<P = Record<string, never>> = (props: P) => unknown;

export type AppDeclaration<Props = any> = {
  // 'cv'; stable, used in state and data attributes.
  id: string;
  // Site text: 'CV'.
  name: string;
  shells: readonly ShellName[];
  // false for the CV app.
  needsNetwork: boolean;
  // Opens documents in windows of their own beside its own (
  // FILES-050): only the Playground.
  documents?: boolean;
  // Inline SVG, original (SHELL-044).
  Icon: ComponentType<any>;
  Content: ComponentType<Props>;
};

export type Shortcut = { id: string; letter: string; needs: 'none' | 'window' | 'restored-window' };

// Every design value the scripts need, in CSS pixels, or milliseconds for
// `motionMs` (os-shell data-model.md Metrics). The site builds it from tokens.
export type Metrics = {
  desktopMinWidth: number;
  desktopMinHeight: number;
  menuBar: number;
  dockReserve: number;
  titleBar: number;
  // How much of the title bar stays on screen sideways (SHELL-021).
  grab: number;
  cvWidth: number;
  aboutWidth: number;
  aboutHeight: number;
  minWidth: number;
  minHeight: number;
  firstTop: number;
  sideMargin: number;
  bottomMargin: number;
  cascade: number;
  step: number;
  bigStep: number;
  motionMs: number;
  // The Terminal's window (terminal contracts/shell.md).
  terminalWidth: number;
  terminalHeight: number;
  terminalMargin: number;
  terminalOffset: number;
  // The Playground's window (playground contracts/shell.md).
  playgroundWidth: number;
  playgroundHeight: number;
  playgroundMargin: number;
  playgroundOffset: number;
  // Files' window (files contracts/files-app.md).
  filesWidth: number;
  filesHeight: number;
  filesMargin: number;
  filesOffset: number;
  // Settings' window (settings contracts/settings-app.md): placed as Files' is,
  // with Files' margin and offset.
  settingsWidth: number;
  settingsHeight: number;
};

// The edge or corner a resize drags.
export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

// The site text the reducer needs: window names come from the apps, About's
// name and the announcement patterns from here (os-shell contracts/os-core.md).
export type OsText = {
  aboutName: string;
  moved: string;
  moveCancelled: string;
  resized: string;
  resizeCancelled: string;
  maximized: string;
  restored: string;
};

export type ReducerContext = { apps: readonly AppDeclaration[]; metrics: Metrics; text: OsText };

export type OsAction =
  | { type: 'hydrated'; shell: ShellName; area: Area | null }
  | { type: 'shellChanged'; shell: ShellName; area?: Area | null }
  // Settings: the layout kept from the last visit, applied after
  // `hydrated` with no effects (SETTINGS-075, SETTINGS-076).
  | { type: 'restore'; layout: KeptLayout }
  | { type: 'areaResized'; area: Area }
  | { type: 'open'; view: WindowId }
  | { type: 'focus'; view: WindowId }
  | { type: 'next' }
  | { type: 'close'; view: WindowId }
  // Files: the window's document moved, or became another (Save As): the window
  // takes `to` as its id, and a window already holding `to` goes.
  | { type: 'rekey'; view: WindowId; to: WindowId }
  | { type: 'minimize'; view: WindowId }
  | { type: 'toggleMaximize'; view: WindowId }
  | { type: 'dragMove'; view: WindowId; x: number; y: number }
  // `box`: the focused element with its outline, relative to the area (SHELL-067).
  | { type: 'reveal'; view: WindowId; box: Geometry }
  // `from`: the box when the drag began.
  | { type: 'dragResize'; view: WindowId; edge: Edge; geometry: Geometry; from: Geometry }
  | { type: 'sessionStart'; kind: 'move' | 'resize' }
  | { type: 'sessionStep'; dx: number; dy: number }
  | { type: 'sessionEnd'; confirm: boolean }
  | { type: 'mobileOpen'; view: ViewId }
  | { type: 'mobileHome'; scrollTop: number }
  // the inspector: show a view's specs, keeping the app's scroll position, or its app.
  | { type: 'showSpecs'; view: WindowId; appScroll: number }
  | { type: 'showApp'; view: WindowId }
  // `count`: how many effects from the front were run; all when absent.
  | { type: 'effectsDone'; count?: number };
