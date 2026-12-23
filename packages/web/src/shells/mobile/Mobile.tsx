// The mobile shell (os-shell contracts/shell.md Mobile shell): the home screen,
// and over it the app open full screen, if any. Going home is the Os root's
// (`onHome`), as it uses up the history entry that opening pushed (SHELL-050).
import { useEffect, useRef } from 'react';
import type { ShellProps } from '../../os/shell-props.ts';
import { FullScreenView } from './FullScreenView.tsx';
import { HomeScreen } from './HomeScreen.tsx';

export function Mobile(props: ShellProps & { onHome: () => void }) {
  const open = props.state.mobile.open;
  // An app shown with the shell, at a shell switch or restored by a reload,
  // doesn't animate; one opened later does (os-shell research R13, SETTINGS-076).
  const settled = useRef(false);
  useEffect(() => {
    settled.current = true;
  }, []);
  return (
    // `data-covered` while an app covers the home screen: the moving wallpaper
    // pauses under it (SETTINGS-041).
    <div className="mobile" data-covered={open === null ? undefined : ''} data-req="SHELL-031 SHELL-036 SHELL-037">
      <main className="mobile-main">
        <HomeScreen {...props} />
        {open !== null && <FullScreenView key={open} {...props} view={open} animate={settled.current && !document.documentElement.hasAttribute('data-restoring')} />}
      </main>
    </div>
  );
}
