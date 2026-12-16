// The apps, in dock and home screen order (005 FR-003, data-model.md App
// declaration). Each declares its shells beside its code (Constitution V);
// both shells read this one list through `appsFor`.
import type { ReactNode } from 'react';
import type { AppDeclaration, ShellName, WindowId } from '@cv/os-core';
import type { Resume, SiteData } from '@cv/content';
import type { OpenTarget } from '../files/kinds.ts';
import { cvApp } from './cv/app.tsx';
import { filesApp } from './files/app.tsx';
import { playgroundApp } from './playground/app.tsx';
import { settingsApp } from './settings/app.tsx';
import { terminalApp } from './terminal/app.tsx';

// What an app's content may ask of the shell (006 contracts/shell.md): the
// shell it is rendered in, to open the CV, the Playground, Files or About this
// site as the dock or home screen does, with a target where it opens
// (010-files-app research R11), and to leave as its window's close control or
// Home does.
export type OpenView = 'cv' | 'playground' | 'about' | 'files' | 'settings';
export type AppOs = { shell: ShellName; open: (view: OpenView, target?: OpenTarget) => void; exit: () => void };

// What every app's content is given.
export type AppProps = { resume: Resume; siteData: SiteData; os: AppOs; window: WindowId };

// An item an app adds to its window's own menu, before the window commands.
// `data-req` is written literally where the item is declared. `shortcut` is
// the key shown beside it, as `aria-keyshortcuts` writes it (such as `F1`);
// `disabled`, and `shortcut` when a function, are asked each time the menu
// shows; `separatorBefore` and
// `separatorAfter` draw a separator above or below it (008 contracts/shell.md).
export type AppMenuItem = {
  key: string;
  label: string;
  run: (window: WindowId) => void;
  'data-req'?: string;
  shortcut?: string | (() => string);
  disabled?: (window: WindowId) => boolean;
  separatorBefore?: boolean;
  separatorAfter?: boolean;
};

// os-core's declaration, with React components for the icon and content,
// and the optional fields any app may give (006 contracts/shell.md):
// `focusOnOpen`, a selector inside its content that takes focus in place of
// its title; `WindowTitle`, its title bar's text in place of its name;
// `menuItems`; `beforeClose`, asked before its window closes, which may hold
// the close by answering 'wait' and calling `close` once the visitor has
// answered (010-files-app contracts/files-app.md); `onClose`, called once its
// window has closed; and, for an app
// an address can open, `opensFromAddress`, which says whether this address is
// one of its own, and `onOpenFromAddress`, called just before it opens so
// (008 contracts/shell.md Opening from a link).
export type App = Omit<AppDeclaration<AppProps>, 'Icon' | 'Content'> & {
  Icon: () => ReactNode;
  Content: (props: AppProps) => ReactNode;
  focusOnOpen?: string;
  WindowTitle?: (props: { window: WindowId }) => ReactNode;
  menuItems?: readonly AppMenuItem[];
  onClose?: (window: WindowId) => void;
  beforeClose?: (close: () => void, window: WindowId) => 'wait' | undefined;
  opensFromAddress?: (href: string) => boolean;
  onOpenFromAddress?: (shell: 'desktop' | 'mobile') => void;
};

export const APPS: readonly App[] = Object.freeze([cvApp, terminalApp, playgroundApp, filesApp, settingsApp]);
