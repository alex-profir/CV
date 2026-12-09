// What Files' and the picker's bundles import as `react` and
// `react/jsx-runtime` (012-files-app research R1, contracts/files-app.md The
// bundle): live bindings, filled by `mount` from the `os` script's own React
// before the bundle renders anything, so the page has one React, one root and
// one set of hooks. The bundles' build resolves both names here; nothing else
// imports this file. A bundle must call none of these while its modules load.
import type * as React from 'react';
import type * as JsxRuntime from 'react/jsx-runtime';

export let Children: typeof React.Children;
export let Fragment: typeof React.Fragment;
export let createContext: typeof React.createContext;
export let createElement: typeof React.createElement;
export let forwardRef: typeof React.forwardRef;
export let memo: typeof React.memo;
export let startTransition: typeof React.startTransition;
export let useCallback: typeof React.useCallback;
export let useContext: typeof React.useContext;
export let useEffect: typeof React.useEffect;
export let useId: typeof React.useId;
export let useImperativeHandle: typeof React.useImperativeHandle;
export let useLayoutEffect: typeof React.useLayoutEffect;
export let useMemo: typeof React.useMemo;
export let useReducer: typeof React.useReducer;
export let useRef: typeof React.useRef;
export let useState: typeof React.useState;
export let useSyncExternalStore: typeof React.useSyncExternalStore;
export let jsx: typeof JsxRuntime.jsx;
export let jsxs: typeof JsxRuntime.jsxs;

let filled = false;

// Fills every binding from the page's React and JSX runtime, once.
export function fillReact(react: typeof React, runtime: typeof JsxRuntime): void {
  if (filled) return;
  filled = true;
  ({ Children, Fragment, createContext, createElement, forwardRef, memo, startTransition, useCallback, useContext, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } = react);
  ({ jsx, jsxs } = runtime);
}
