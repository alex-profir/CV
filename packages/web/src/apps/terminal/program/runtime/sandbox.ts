// What a program must not reach (terminal-node research R2). `connect-src 'none'` is what
// enforces NODE-023; removing the names gives the program a readable error, and
// takes threads away from it (NODE-025). Each goes from the worker's global and
// from every prototype above it, so no saved reference finds it.
const REMOVED = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'Worker', 'SharedWorker', 'BroadcastChannel', 'indexedDB', 'caches', 'importScripts'];

export function removeReaches(scope: object): void {
  for (const name of REMOVED) {
    for (let holder: object | null = scope; holder !== null; holder = Object.getPrototypeOf(holder)) {
      try {
        delete (holder as Record<string, unknown>)[name];
      } catch {
        // Not configurable: shadowed below.
      }
    }
    if ((scope as Record<string, unknown>)[name] !== undefined) Object.defineProperty(scope, name, { value: undefined, writable: false, configurable: false, enumerable: false });
  }
  // `fetch` exists in Node, so a program's `.catch` has to get the failure: without
  // this, the call itself would throw before the program's handler (NODE-023).
  const refuse = (): Promise<never> => Promise.reject(new TypeError('fetch failed: a program has no network in this Terminal'));
  Object.defineProperty(scope, 'fetch', { value: refuse, writable: true, configurable: true, enumerable: true });
}
