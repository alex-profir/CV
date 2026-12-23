// Every design value the shell's scripts need, read once from the tokens
// (os-shell research R7, os-shell data-model.md Metrics). @cv/os-core reads no token
// itself: it gets these numbers. A token that isn't a plain px length or a
// plain number, or a duration that isn't in ms, throws here, so a bad token
// fails the build rather than a visit.
import { durationMs, tokenValue } from '@cv/tokens';
import type { CssVarTokenName, DurationTokenName } from '@cv/tokens';
import type { Metrics } from '@cv/os-core';
import mono from '../fonts/mono-advance.json' with { type: 'json' };

function px(name: CssVarTokenName): number {
  const value = tokenValue(name);
  const match = /^(-?\d+(?:\.\d+)?)px$/.exec(value ?? '');
  if (match === null) throw new Error(`the token ${name} is ${JSON.stringify(value)}, not a plain px length`);
  return Number(match[1]);
}

function plain(name: CssVarTokenName): number {
  const value = tokenValue(name);
  if (!/^-?\d+(?:\.\d+)?$/.test(value ?? '')) throw new Error(`the token ${name} is ${JSON.stringify(value)}, not a plain number`);
  return Number(value);
}

function ms(name: DurationTokenName): number {
  const value = tokenValue(name);
  if (!/^\d+(?:\.\d+)?ms$/.test(value ?? '')) throw new Error(`the token ${name} is ${JSON.stringify(value)}, not a duration in ms`);
  return durationMs(name);
}

export const METRICS: Metrics = Object.freeze({
  desktopMinWidth: px('breakpoint.desktop-width'),
  desktopMinHeight: px('size.desktop-min-height'),
  menuBar: px('size.menu-bar'),
  dockReserve: px('size.dock-reserve'),
  titleBar: px('size.title-bar'),
  grab: px('size.title-bar-grab'),
  cvWidth: px('size.window-cv-width'),
  aboutWidth: px('size.window-about-width'),
  aboutHeight: px('size.window-about-height'),
  minWidth: px('size.window-min-width'),
  minHeight: px('size.window-min-height'),
  firstTop: px('space.6'),
  sideMargin: px('space.8'),
  bottomMargin: px('space.12'),
  cascade: px('space.12'),
  step: px('space.4'),
  bigStep: px('space.16'),
  motionMs: ms('motion.duration.fast'),
  terminalWidth: px('size.terminal-window-width'),
  terminalHeight: px('size.terminal-window-height'),
  terminalMargin: px('size.terminal-window-margin'),
  terminalOffset: px('size.terminal-window-offset'),
  playgroundWidth: px('size.playground-window-width'),
  playgroundHeight: px('size.playground-window-height'),
  playgroundMargin: px('size.terminal-window-margin'),
  playgroundOffset: px('size.playground-window-offset'),
  filesWidth: px('size.files-window-width'),
  filesHeight: px('size.files-window-height'),
  filesMargin: px('size.terminal-window-margin'),
  filesOffset: px('size.playground-window-offset'),
  settingsWidth: px('size.settings-window-width'),
  settingsHeight: px('size.settings-window-height'),
});

// How far a focus indicator reaches past its element: its width and its
// offset (SHELL-024), so a window brought into view shows it whole (SHELL-067).
export const FOCUS_REACH: number = px('border.thick') + px('space.0_5');

// How far the dock's lens bends what is behind it, at its edges (SHELL-068).
// An SVG filter's attribute can't read a CSS variable, so the dock writes
// it there from here.
export const DOCK_LENS: number = px('size.dock-lens');

// The lens's map at the dock's size: its corners, how deep the bevel along its
// edges is, and how much further red and less far blue are pushed than green,
// the colour fringe (SHELL-068, design/settings/dock-glass/).
export const DOCK_RADIUS: number = px('radius.dock');
export const DOCK_BEVEL: number = px('size.dock-bevel');
export const DOCK_FRINGE: number = plain('scale.dock-fringe');

// The length of the minimize, restore and maximize animations (SHELL-069,
// SHELL-070), outside `Metrics`: os-core never animates.
export const MOTION_BASE_MS: number = ms('motion.duration.base');

// The easing of the open and close animations (os-shell research R13), outside
// `Metrics`: os-core never animates.
export const MOTION_EASING: string = tokenValue('motion.easing.standard');

// The scale a window, full-screen app or menu grows from as it opens, the
// wireframes' 96%: also outside `Metrics`, for the same reason.
export const MOTION_START_SCALE: number = plain('scale.open-start');

// The advance width of the family `font.family.mono` names, in em: a fact of
// the font file, recorded beside it (terminal research R13), in a file of its own so
// the page's script doesn't carry fonts.json for one number (TERM-070).
const windowWidth = px('size.terminal-window-width');
const padding = px('size.terminal-padding');
const fontSize = px('font.size.terminal');
const { advance } = mono;

// The design values the Terminal's scripts need (terminal research R13, R22): the
// command line's limit, and the desktop window's column count, which the
// announcements count rows by on both shells.
export const TERMINAL = Object.freeze({
  maxLength: plain('command-line.max-length'),
  // How long the cursor blinks after focus or a key press (SHELL-032).
  cursorIdle: ms('motion.duration.cursor-idle'),
  windowWidth,
  padding,
  fontSize,
  advance,
  columns: Math.floor((windowWidth - 2 * padding) / (fontSize * advance)),
});
