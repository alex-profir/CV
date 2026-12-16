// Whether an app that has just mounted in `root` may take focus (012-settings
// FR-075, 005 FR-040): only in the focused window (`aria-current="true"`) or
// a phone's full-screen view, and only when focus is nowhere or in its frame
// but not yet in the app. An app that loads after a reload's restore would
// otherwise focus itself in a window behind, which raises that window.
export function mayTakeFocus(root: Element | null): boolean {
  if (root === null) return false;
  const frame = root.closest('.window, .full-screen');
  if (frame?.matches('.window') === true && frame.getAttribute('aria-current') !== 'true') return false;
  const focused = root.ownerDocument.activeElement;
  return focused === null || focused === root.ownerDocument.body || (frame?.contains(focused) === true && !root.contains(focused));
}
