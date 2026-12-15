// The place (010-files-app design D01, D02, FR-003): where Files is, as the
// Terminal's prompt writes it, with a button for each level, so the visitor
// can go straight to any folder above.
import { HOME } from '../../files/kinds.ts';
import { filesText } from './files-text.ts';

export function Place({ folder, onGo }: { folder: string; onGo: (folder: string) => void }) {
  const parts = folder === HOME ? [] : folder.slice(HOME.length + 1).split('/');
  const levels = [{ label: '~', path: HOME }, ...parts.map((part, index) => ({ label: part, path: `${HOME}/${parts.slice(0, index + 1).join('/')}` }))];
  return (
    <nav className="files-place" aria-label={filesText.place} data-req="010-files-app-FR-003">
      <ol>
        {levels.map((level, index) => {
          const here = index === levels.length - 1;
          return (
            <li key={level.path}>
              <button type="button" className="files-place-level" data-path={level.path} aria-current={here ? 'location' : undefined} onClick={() => onGo(level.path)}>
                {level.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
