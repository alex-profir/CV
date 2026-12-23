// The resize grip on a window's bottom-right corner (design/os-shell/exports/,
// SHELL-061, SHELL-044). Every edge resizes; only this corner shows it.
export function Grip() {
  return (
    <svg className="grip" viewBox="0 0 12 12" aria-hidden="true" focusable="false" data-req="SHELL-044">
      <path d="M11 4l-7 7M11 8l-3 3" />
    </svg>
  );
}
