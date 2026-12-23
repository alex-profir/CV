// Four views (the Playground): the CV, the Terminal and the Playground as apps, and
// About this site.
import type { AppDeclaration, ReducerContext } from '../../src/index.ts';
import { METRICS, TEXT, THREE_APPS } from '../helpers.ts';

const Stub = () => null;

export const FOUR_APPS: AppDeclaration[] = [...THREE_APPS, { id: 'playground', name: 'Playground', shells: ['desktop', 'mobile'], needsNetwork: false, Icon: Stub, Content: Stub }];

export const FOUR_CONTEXT: ReducerContext = { apps: FOUR_APPS, metrics: METRICS, text: TEXT };

// Five views (Files): Files joins the apps.
export const FIVE_APPS: AppDeclaration[] = [...FOUR_APPS, { id: 'files', name: 'Files', shells: ['desktop', 'mobile'], needsNetwork: false, Icon: Stub, Content: Stub }];

export const FIVE_CONTEXT: ReducerContext = { apps: FIVE_APPS, metrics: METRICS, text: TEXT };

// Six views (Settings): Settings joins the apps.
export const SIX_APPS: AppDeclaration[] = [...FIVE_APPS, { id: 'settings', name: 'Settings', shells: ['desktop', 'mobile'], needsNetwork: false, Icon: Stub, Content: Stub }];

export const SIX_CONTEXT: ReducerContext = { apps: SIX_APPS, metrics: METRICS, text: TEXT };
