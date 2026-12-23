// PATH for the parity tests, with Homebrew's bash and GNU tools ahead of
// macOS's own. A login shell puts the system's folders first whatever PATH it
// was started with, so an unattended session would otherwise compare with
// macOS's bash 3.2. They go just before the first system folder: anything put
// ahead of those on purpose, such as a check around `rm`, stays in front.
import fs from 'node:fs';
import path from 'node:path';

const HOMEBREW = '/opt/homebrew';
const SYSTEM = ['/usr/local/bin', '/usr/bin', '/bin'];

export function gnuPath(): string {
  const opt = path.join(HOMEBREW, 'opt');
  const tools = fs.existsSync(opt) ? fs.readdirSync(opt).map((name) => path.join(opt, name, 'libexec/gnubin')) : [];
  const gnu = [...tools, path.join(HOMEBREW, 'bin')].filter((dir) => fs.existsSync(dir));
  const dirs = (process.env.PATH ?? '').split(':');
  const system = dirs.findIndex((dir) => SYSTEM.includes(dir));
  return dirs.toSpliced(system === -1 ? dirs.length : system, 0, ...gnu).join(':');
}
