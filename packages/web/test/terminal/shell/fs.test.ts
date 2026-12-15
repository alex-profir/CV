// TerminalFs (006 research R28, data-model.md Terminal file system): the CV's
// tree as protected files in the home folder, the layout the shell needs,
// and room for the visitor's own files.
import { describe, expect, test } from 'vitest';
import { Bash } from 'just-bash/browser';
import { TerminalFs } from '../../../src/apps/terminal/shell/fs.ts';
import { QUOTA } from '../../../src/apps/terminal/shell/protocol.ts';
import type { VisitorFiles } from '../../../src/apps/terminal/shell/protocol.ts';
import { contextFor } from '../engine/context.ts';
import { runLine, runLines, shellFor } from './context.ts';

const fresh = () => new TerminalFs(contextFor('every-field').fs);

// A TerminalFs inside a shell, as just-bash lays it out.
function withShell() {
  const fs = fresh();
  new Bash({ fs, cwd: '/home/guest', commands: ['ls', 'cat'] });
  return fs;
}

const rejects = async (action: Promise<unknown>, message: string) => {
  await expect(action).rejects.toThrow(message);
};

const BUILT = ['cv.json', 'about', 'contact', 'work', 'projects', 'skills', 'education', 'languages', 'interests', 'readme', 'specs'];

describe('006-terminal-FR-045: the file system’s layout and paths', () => {
  test('home is /home/guest; / holds bin dev home tmp usr, and no /proc', async () => {
    const fs = withShell();
    expect((await fs.readdir('/')).sort()).toEqual(['bin', 'dev', 'home', 'tmp', 'usr']);
    expect(await fs.exists('/proc')).toBe(false);
    expect(await fs.readdir('/home')).toEqual(['guest']);
    expect(await fs.exists('/dev/null')).toBe(true);
  });

  test('relative paths, ., .., ~/, /, globs and capitals resolve from every folder', async () => {
    const shell = shellFor('every-field');
    const results = await runLines(shell, ['cd work', 'ls ../about', 'ls ./', 'cd ~/projects', 'pwd', 'cd /', 'ls', 'cd', 'pwd', 'ls ~/WORK', 'cat ABOUT | head -1', 'echo ~/work/*', 'echo ~/ab?ut', 'echo ~/[a-c]*', 'cd ..', 'pwd', 'cd', 'pwd']);
    const out = results.map((result) => result.stdout.trim());
    expect(out[1]).toBe('../about');
    expect(out[4]).toBe('/home/guest/projects');
    expect(out[6]!.split('\n')).toEqual(['bin', 'dev', 'home', 'tmp', 'usr']);
    expect(out[8]).toBe('/home/guest');
    expect(out[9]!.length).toBeGreaterThan(0);
    expect(results[10]!.status).toBe(0);
    expect(out[10]).toBe('Field Fixture Person');
    expect(out[11]!.split(' ').every((path) => path.startsWith('/home/guest/work/'))).toBe(true);
    expect(out[12]).toBe('/home/guest/about');
    expect(out[13]!.split(' ')).toEqual(['/home/guest/about', '/home/guest/contact', '/home/guest/cv.json']);
    expect(out[15]).toBe('/home');
    expect(out[17]).toBe('/home/guest');
  });
});

describe('006-terminal-FR-043: the home folder lists the built entries in the design’s order, then the visitor’s', () => {
  test('readdir of /home/guest', async () => {
    const fs = withShell();
    expect(await fs.readdir('/home/guest')).toEqual(BUILT);
    await fs.writeFile('/home/guest/zeta', 'z');
    await fs.writeFile('/home/guest/alpha', 'a');
    expect(await fs.readdir('/home/guest')).toEqual([...BUILT, 'alpha', 'zeta']);
    expect((await fs.readdirWithFileTypes('/home/guest')).map((entry) => entry.name)).toEqual([...BUILT, 'alpha', 'zeta']);
  });

  test('empty sections are left out', async () => {
    const fs = new TerminalFs(contextFor('empty-sections').fs);
    const names = await fs.readdir('/home/guest');
    expect(names).not.toContain('interests');
    expect(names[0]).toBe('cv.json');
  });
});

describe('006-terminal-FR-049: protected paths refuse every write and change nothing', () => {
  const PROTECTED = ['/home/guest/about', '/home/guest/work', '/home/guest/work/x', '/', '/home', '/home/x', '/bin', '/bin/x', '/usr', '/usr/bin/x', '/dev', '/dev/zero'];

  test('writeFile, appendFile, mkdir, rm, cp and mv onto, out of or into a protected path', async () => {
    const fs = withShell();
    const before = await fs.readFile('/home/guest/about');
    await fs.writeFile('/home/guest/mine', 'mine');
    for (const path of PROTECTED) {
      if (path !== '/' && path !== '/home' && path !== '/bin' && path !== '/usr' && path !== '/dev' && path !== '/home/guest/work') {
        await rejects(fs.writeFile(path, 'x'), 'Permission denied');
        await rejects(fs.appendFile(path, 'x'), 'Permission denied');
      }
      await rejects(fs.mkdir(path), 'Permission denied');
      await rejects(fs.cp('/home/guest/mine', path), 'Permission denied');
      await rejects(fs.mv('/home/guest/mine', path), 'Permission denied');
    }
    for (const path of ['/home/guest/about', '/home/guest/work', '/home/guest/work/' + (await fs.readdir('/home/guest/work'))[0], '/bin', '/home']) {
      await rejects(fs.rm(path, { recursive: true, force: true }), 'Permission denied');
      await rejects(fs.mv(path, '/home/guest/moved'), 'Permission denied');
    }
    await rejects(fs.rm('/home/guest', { recursive: true }), 'Permission denied');
    await rejects(fs.chmod('/home/guest/about', 0o777), 'Permission denied');
    await rejects(fs.utimes('/home/guest/about', new Date(), new Date()), 'Permission denied');
    await rejects(fs.symlink('/home/guest/mine', '/home/guest/work/link'), 'Permission denied');
    expect(await fs.readFile('/home/guest/about')).toBe(before);
    expect(await fs.readdir('/home/guest')).toEqual([...BUILT, 'mine']);
    // Writing to the output by name keeps nothing in the tree: the command's
    // own output gets it (T332).
    await fs.writeFile('/dev/stdout', 'out');
    await fs.appendFile('/dev/fd/2', 'err');
    expect(fs.takeStreamed()).toEqual({ stdout: 'out', stderr: 'err' });
    expect(fs.takeStreamed()).toEqual({ stdout: '', stderr: '' });
    // Writing to /dev/null is allowed, and keeps nothing; removing it,
    // moving onto it or making a folder in it isn't.
    await fs.writeFile('/dev/null', 'gone');
    await fs.cp('/home/guest/mine', '/dev/null');
    expect(await fs.readFile('/dev/null')).toBe('');
    await rejects(fs.rm('/dev/null'), 'Permission denied');
    await rejects(fs.mv('/home/guest/mine', '/dev/null'), 'Permission denied');
    await rejects(fs.mkdir('/dev/null/x'), 'Permission denied');
    expect(await fs.exists('/home/guest/mine')).toBe(true);
  });

  test('modes: protected files 0444 and folders 0555, the visitor’s 0644 and 0755; home takes writes', async () => {
    const fs = withShell();
    expect((await fs.stat('/home/guest/about')).mode & 0o777).toBe(0o444);
    expect((await fs.stat('/home/guest/work')).mode & 0o777).toBe(0o555);
    await fs.writeFile('/home/guest/notes', 'n');
    await fs.mkdir('/home/guest/mine');
    expect((await fs.stat('/home/guest/notes')).mode & 0o777).toBe(0o644);
    expect((await fs.stat('/home/guest/mine')).mode & 0o777).toBe(0o755);
    expect((await fs.stat('/home/guest')).mode & 0o777).toBe(0o755);
  });

  test('capitals: a part that doesn’t exist as typed matches a protected name; the visitor’s names are case-sensitive', async () => {
    const fs = withShell();
    expect(await fs.readFile('/home/guest/ABOUT')).toBe(await fs.readFile('/home/guest/about'));
    await rejects(fs.writeFile('/home/guest/About', 'x'), 'Permission denied');
    await fs.writeFile('/home/guest/Notes', 'upper');
    await fs.writeFile('/home/guest/notes', 'lower');
    expect(await fs.readFile('/home/guest/Notes')).toBe('upper');
    expect(await fs.readFile('/home/guest/notes')).toBe('lower');
  });
});

describe('006-terminal-FR-073: the visitor’s files, within 1 MB', () => {
  test('writes work in home, in a visitor’s folder and in /tmp', async () => {
    const fs = withShell();
    await fs.writeFile('/home/guest/a', 'a');
    await fs.mkdir('/home/guest/notes');
    await fs.writeFile('/home/guest/notes/b', 'b');
    await fs.writeFile('/tmp/c', 'c');
    expect(await fs.readFile('/home/guest/notes/b')).toBe('b');
    expect(await fs.readFile('/tmp/c')).toBe('c');
  });

  test('a write past 1,048,576 bytes is refused with No space left on device, and the earlier files stay', async () => {
    const fs = withShell();
    await fs.writeFile('/home/guest/half', 'x'.repeat(QUOTA / 2));
    await fs.writeFile('/tmp/quarter', 'x'.repeat(QUOTA / 4));
    await rejects(fs.writeFile('/home/guest/big', 'x'.repeat(QUOTA / 2)), 'No space left on device');
    await rejects(fs.appendFile('/tmp/quarter', 'x'.repeat(QUOTA / 2)), 'No space left on device');
    expect(await fs.exists('/home/guest/big')).toBe(false);
    expect((await fs.readFile('/home/guest/half')).length).toBe(QUOTA / 2);
    expect((await fs.readFile('/tmp/quarter')).length).toBe(QUOTA / 4);
    // Up to the limit exactly is allowed.
    await fs.writeFile('/home/guest/rest', 'x'.repeat(QUOTA / 4));
    expect(await fs.visitorBytes()).toBe(QUOTA);
  });

  test('a write into a missing folder is refused with No such file or directory (research G6)', async () => {
    const fs = withShell();
    await rejects(fs.writeFile('/home/guest/nope/x', 'x'), 'No such file or directory');
    await rejects(fs.writeFile('/nope/x', 'x'), 'No such file or directory');
    expect(await fs.exists('/home/guest/nope')).toBe(false);
  });

  test('snapshot gives the visitor’s files, parents first; restore rebuilds them; reset leaves none', async () => {
    const fs = withShell();
    const pristine = await Promise.all(BUILT.map((name) => fs.readFile(`/home/guest/${name}`).catch(() => 'folder')));
    await fs.mkdir('/home/guest/notes');
    await fs.mkdir('/home/guest/notes/deep');
    await fs.writeFile('/home/guest/notes/deep/a', 'aa');
    await fs.writeFile('/tmp/b', 'b');
    const snapshot = await fs.snapshot();
    const { times, ...rest } = snapshot;
    expect(rest).toEqual({ folders: ['/home/guest/notes', '/home/guest/notes/deep'], files: { '/home/guest/notes/deep/a': 'aa', '/tmp/b': 'b' }, bytes: 3 });
    expect(Object.keys(times!).sort()).toEqual(['/home/guest/notes', '/home/guest/notes/deep', '/home/guest/notes/deep/a', '/tmp/b']);
    await fs.reset();
    expect(await fs.readdir('/home/guest')).toEqual(BUILT);
    expect(await fs.readdir('/tmp')).toEqual([]);
    expect(await Promise.all(BUILT.map((name) => fs.readFile(`/home/guest/${name}`).catch(() => 'folder')))).toEqual(pristine);
    await fs.restore(snapshot);
    expect(await fs.snapshot()).toEqual(snapshot);
  });

  test('through the shell: files carry from line to line, and a protected write says why', async () => {
    const shell = shellFor('every-field');
    const results = await runLines(shell, ['echo hello > notes', 'cat notes', 'touch about', 'mkdir work/x', 'echo hi > /tmp/t; cat /tmp/t']);
    expect(results[1]!.stdout).toBe('hello\n');
    expect(results[2]!.stderr).toBe("touch: cannot touch 'about': Permission denied\n");
    expect(results[3]!.stderr).toBe("mkdir: cannot create directory ‘work/x’: Permission denied\n");
    expect(results[4]!.stdout).toBe('hi\n');
    expect((await runLine(shell, 'ls')).stdout.split('\n')).toContain('notes');
  });
});

describe('006-terminal-FR-049: whole command lines on protected paths', () => {
  // Every kind of protected path: a built file, a built folder, a file in a
  // built folder (there and new), a system path, the root's folders, and a
  // built name typed in other capitals.
  const WORK_FILE = 'work/fixture-work-company';
  const REFUSED: readonly (readonly [string, string])[] = [
    ['rm about', "rm: cannot remove 'about': Permission denied"],
    ['rm ABOUT', "rm: cannot remove 'ABOUT': Permission denied"],
    [`rm ${WORK_FILE}`, `rm: cannot remove '${WORK_FILE}': Permission denied`],
    ['rm /bin/ls', "rm: cannot remove '/bin/ls': Permission denied"],
    ['rm -r work', `rm: cannot remove '${WORK_FILE}': Permission denied`],
    ['mv work jobs', "mv: cannot move 'work' to 'jobs': Permission denied"],
    ['mv ABOUT x', "mv: cannot move 'ABOUT' to 'x': Permission denied"],
    ['mv /usr/bin x', "mv: cannot move '/usr/bin' to 'x': Permission denied"],
    ['touch mine; mv mine work', "mv: cannot move 'mine' to 'work/mine': Permission denied"],
    ['cp skills about', "cp: cannot create regular file 'about': Permission denied"],
    ['cp skills work/x', "cp: cannot create regular file 'work/x': Permission denied"],
    ['cp skills /bin/ls', "cp: cannot create regular file '/bin/ls': Permission denied"],
    ['cp -r work specs', "cp: cannot create directory 'specs/work': Permission denied"],
    ['touch about', "touch: cannot touch 'about': Permission denied"],
    ['touch work/new', "touch: cannot touch 'work/new': Permission denied"],
    ['touch WORK/new', "touch: cannot touch 'WORK/new': Permission denied"],
    ['touch /home/x', "touch: cannot touch '/home/x': Permission denied"],
    ['mkdir specs/x', "mkdir: cannot create directory ‘specs/x’: Permission denied"],
    ['mkdir /x', "mkdir: cannot create directory ‘/x’: Permission denied"],
    ['echo hi > about', 'bash: about: Permission denied'],
    ['echo hi > About', 'bash: About: Permission denied'],
    ['echo hi > work/new', 'bash: work/new: Permission denied'],
    ['echo hi > /usr/bin/x', 'bash: /usr/bin/x: Permission denied'],
    ['echo hi >> about', 'bash: about: Permission denied'],
    [`echo hi >> ${WORK_FILE}`, `bash: ${WORK_FILE}: Permission denied`],
    // just-bash's own `tee` says "No such file or directory" (research G5);
    // the wrapper gives bash's reason.
    ['echo hi | tee about', 'tee: about: Permission denied'],
    ['echo hi | tee work/x', 'tee: work/x: Permission denied'],
    ['echo hi | tee -a /bin/x', 'tee: /bin/x: Permission denied'],
    ['sed -i s/a/b/ about', 'sed: about: Permission denied'],
    [`sed -i s/a/b/ ${WORK_FILE}`, `sed: ${WORK_FILE}: Permission denied`],
    ['sed -i s/a/b/ /bin/ls', 'sed: /bin/ls: Permission denied'],
  ];

  test.each(REFUSED)('%s', async (line, message) => {
    const shell = shellFor('every-field');
    const before = (await runLine(shell, 'cat about')).stdout;
    const result = await runLine(shell, line);
    expect(result.stderr).toBe(`${message}\n`);
    expect(result.status).not.toBe(0);
    expect((await runLine(shell, 'cat about')).stdout).toBe(before);
    expect((await runLine(shell, 'ls work')).stdout).toBe('fixture-work-company\n');
  });

  test('a refused write keeps what the line printed before and after it (research G1)', async () => {
    const result = await runLine(shellFor('every-field'), 'echo a; echo hi > about; echo b');
    expect(result.stdout).toBe('a\nb\n');
    expect(result.stderr).toBe('bash: about: Permission denied\n');
    expect(result.status).toBe(0);
  });

  // Each fails only its command, with status 1, and the line goes on (research G1).
  test.each([
    ['a target from an expansion', 'echo before; f=about; echo x > $f; echo $?; echo after', 'before\n1\nafter\n', 'bash: about: Permission denied\n'],
    ['a target after a cd', 'cd work; echo before; echo x > y; echo $?; echo after', 'before\n1\nafter\n', 'bash: y: Permission denied\n'],
    ['a target in a loop', 'for f in about skills; do echo x > "$f"; echo next; done; echo after', 'next\nnext\nafter\n', 'bash: about: Permission denied\nbash: skills: Permission denied\n'],
    ['a target in a function', 'f() { echo x > "$1"; echo $?; }; f about; echo after', '1\nafter\n', 'bash: about: Permission denied\n'],
    ['a target from a command', 'echo before; echo x > $(echo about); echo $?; echo after', 'before\n1\nafter\n', 'bash: about: Permission denied\n'],
    ['a compound command', 'for i in 1; do echo x; done > about; echo $?; { echo y; } >> about; echo $?', '1\n1\n', 'bash: about: Permission denied\nbash: about: Permission denied\n'],
    ['the error stream', 'echo x 2> about; echo $?', '1\n', 'bash: about: Permission denied\n'],
    ['both streams', 'echo x &> about; echo $?', '1\n', 'bash: about: Permission denied\n'],
    ['a missing folder', 'echo x > nope/y; echo $?', '1\n', 'bash: nope/y: No such file or directory\n'],
    ['a file as a folder', 'echo x > about/y; echo $?', '1\n', 'bash: about/y: Not a directory\n'],
    ['a folder', 'echo x > work; echo $?', '1\n', 'bash: work: Is a directory\n'],
    ['past the 1 MB limit', 'echo before; seq 300000 > big; echo $?; echo after', 'before\n1\nafter\n', 'bash: big: No space left on device\n'],
    ['past the limit, in a loop', 'for i in 1 2; do seq 300000 >> big; echo $?; done', '1\n1\n', 'bash: big: No space left on device\nbash: big: No space left on device\n'],
  ])('a refused redirect: %s', async (_, line, stdout, stderr) => {
    const shell = shellFor('every-field');
    const result = await runLine(shell, line);
    expect(result).toMatchObject({ stdout, stderr, end: 'done' });
  });

  test('what a redirect’s check leaves unchanged', async () => {
    const shell = shellFor('every-field');
    const cases: readonly (readonly [string, string, string])[] = [
      ['false; echo $? > s; cat s', '1\n', ''],
      ['set -o noclobber; echo a > new; cat new; echo b > new; set +o noclobber', 'a\n', 'bash: new: cannot overwrite existing file\n'],
      ['echo a > /dev/null; echo b > /dev/stdout; f=/dev/stderr; echo c > $f', 'b\n', 'c\n'],
      ['x=1 > v; echo $x; ls v', '1\nv\n', ''],
      ['seq 3 | wc -l > c; echo ${PIPESTATUS[1]}; cat c', '0\n3\n', ''],
      ['{ echo x > about; } 2> e; cat e', 'bash: about: Permission denied\n', ''],
      ['g() { echo y > z; }; type g', 'g is a function\ng () \n{ \n    echo y\n}\n', ''],
    ];
    for (const [line, stdout, stderr] of cases) expect(await runLine(shell, line), line).toMatchObject({ stdout, stderr });
    // A command's own write past the limit isn't a redirect's.
    expect((await runLine(shell, 'seq 300000 | tee big2 > /dev/null; echo $?')).stderr).toMatch(/^tee: /);
  });

  test('a missing file or folder keeps its own reason', async () => {
    const shell = shellFor('every-field');
    expect((await runLine(shell, 'echo hi | tee nope/x')).stderr).toBe('tee: nope/x: No such file or directory\n');
    expect((await runLine(shell, 'sed -i s/a/b/ work/nope')).stderr).toBe("sed: can't read work/nope: No such file or directory\n");
  });

  test('rm -rf ~ removes the visitor’s files and names each protected file once', async () => {
    const shell = shellFor('every-field');
    await runLines(shell, ['mkdir -p notes/deep', 'echo a > notes/deep/a', 'echo b > mine']);
    const files = (await runLine(shell, 'find ~ -type f')).stdout.split('\n').filter((path) => path !== '' && !path.includes('notes') && !path.endsWith('/mine'));
    const result = await runLine(shell, 'rm -rf ~');
    const lines = result.stderr.split('\n').filter((entry) => entry !== '');
    expect(lines).toEqual(files.map((path) => `rm: cannot remove '${path}': Permission denied`));
    expect(new Set(lines).size).toBe(lines.length);
    expect(result.status).toBe(1);
    expect((await runLine(shell, 'ls')).stdout.split('\n').filter((name) => name !== '')).toEqual([...BUILT].sort());
    expect((await runLine(shell, 'find ~ -type f')).stdout.split('\n').filter((path) => path !== '')).toEqual(files);
  });

  test('rm -r / is refused as GNU’s rm refuses it; rm -rf /tmp empties it', async () => {
    const shell = shellFor('every-field');
    const root = await runLine(shell, 'rm -rf /');
    expect(root.stderr).toBe("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n");
    expect(root.status).toBe(1);
    const tmp = await runLine(shell, 'touch /tmp/a; rm -rf /tmp');
    expect(tmp.stderr).toBe("rm: cannot remove '/tmp': Permission denied\n");
    expect((await runLine(shell, 'ls /tmp')).stdout).toBe('');
  });

  test('the adapter’s own commands aren’t in /bin or /usr/bin', async () => {
    const shell = shellFor('every-field');
    for (const folder of ['/bin', '/usr/bin']) expect((await runLine(shell, `ls ${folder}`)).stdout).not.toContain('__cv_');
  });

  test('the protected tree is equal before and after every standard command run on it', async () => {
    const shell = shellFor('every-field');
    const DUMP = 'for f in $(find / -path /tmp -prune -o -print); do echo "$f"; [ -f "$f" ] && cat "$f"; done';
    const before = (await runLine(shell, DUMP)).stdout;
    // One line per command of FR-068, on protected paths, writing where it can.
    const lines = [
      `awk '{print > "about"}' skills`, 'basename about > about', 'cp skills about', 'cut -c1 about > about', 'date > about', 'diff about contact > contact', 'dirname work > work/x', 'echo hi > about', 'env >> about',
      'false > about', 'find ~ -name about -delete', 'find ~/work -type f -delete', 'grep -r a ~ > about', 'head about > skills', 'mkdir work/x', 'mv work jobs', 'printf x > about', 'rm -rf ~',
      'sed -i s/a/b/ about', 'seq 3 > about', 'sort -o about skills', 'tail about >> about', 'echo hi | tee about', 'touch about', 'tr a-z A-Z < about > about', 'tree > about', 'true > about',
      'uniq skills about', 'wc about > about', 'which ls > /bin/ls', 'ls ~ | xargs rm -rf', 'yes | head -1 > about', 'cat skills > about', 'jq . cv.json > cv.json', 'ls > work/list', 'pwd > about',
    ];
    for (const line of lines) await runLine(shell, line);
    expect((await runLine(shell, DUMP)).stdout).toBe(before);
  });
});

describe('006-terminal-FR-049: ls -l shows who owns what', () => {
  // Mode, links, owner, group, size, date, name.
  const fields = (line: string) => /^(\S{10}) +\d+ (\S+) +(\S+) +\d+ .+ (\S+)$/.exec(line)?.slice(1);

  test('protected entries read only and root’s; the visitor’s guest’s', async () => {
    const shell = shellFor('every-field');
    const lines = (await runLine(shell, 'touch mine; mkdir dir; ls -l | cat')).stdout.split('\n').filter((line) => line !== '' && !line.startsWith('total'));
    const rows = new Map(lines.map((line) => [fields(line)![3]!, fields(line)!.slice(0, 3)]));
    expect(rows.get('about')).toEqual(['-r--r--r--', 'root', 'root']);
    expect(rows.get('work')).toEqual(['dr-xr-xr-x', 'root', 'root']);
    expect(rows.get('mine')).toEqual(['-rw-r--r--', 'guest', 'guest']);
    expect(rows.get('dir')).toEqual(['drwxr-xr-x', 'guest', 'guest']);
    expect(lines.every((line) => !/\buser\b/.test(line))).toBe(true);
    const work = (await runLine(shell, 'ls -l work')).stdout.split('\n')[1]!;
    expect(fields(work)!.slice(0, 3)).toEqual(['-r--r--r--', 'root', 'root']);
    const root = (await runLine(shell, 'ls -ld /')).stdout;
    expect(fields(root.trim())!.slice(0, 3)).toEqual(['dr-xr-xr-x', 'root', 'root']);
  });

  test('unpiped, the listing is recorded with its names as controls; piped, it is text', async () => {
    const shell = shellFor('every-field');
    const shown = await runLine(shell, 'mkdir dir; ls -l');
    expect(shown.recorded.length).toBe(1);
    expect(shown.recorded[0]!.text).toBe(shown.stdout);
    const block = JSON.stringify(shown.recorded[0]!.block);
    expect(block).toContain('"ls ~/dir"');
    expect(block).toContain('"dir/"');
    expect(block).toContain('"cat ~/about"');
    const piped = await runLine(shell, 'ls -l | cat');
    expect(piped.recorded).toEqual([]);
  });
});

describe('006-terminal-FR-073 and 006-terminal-FR-068: a file’s bytes as written', () => {
  test('printf and echo -e write a byte that isn’t UTF-8 as one byte, to a file and through a pipe', async () => {
    const shell = shellFor('every-field');
    expect((await runLine(shell, 'printf "\\xff\\xfe" > bin; wc -c bin')).stdout).toBe('2 bin\n');
    expect((await runLine(shell, 'printf "\\xff\\xfe" | wc -c; cat bin | wc -c; printf "\\377" | wc -c; echo -ne "\\xff" | wc -c')).stdout).toBe('2\n2\n1\n1\n');
    expect((await runLine(shell, 'printf "\\xff" | cat > b2; wc -c b2')).stdout).toBe('1 b2\n');
  });

  test('valid UTF-8 prints as the character it is, however it was written', async () => {
    const shell = shellFor('every-field');
    expect((await runLine(shell, 'printf "\\xc3\\xa9"; echo; printf "é" | wc -c; printf "\\xc3\\xa9" > u; wc -c u; cat u')).stdout).toBe('é\n2\n2 u\né');
  });

  test('a restarted worker gets the same bytes back', async () => {
    const shell = shellFor('every-field');
    const { files } = await runLine(shell, 'printf "\\xff\\xfe" > bin');
    expect(files?.binary).toEqual(['/home/guest/bin']);
    const next = shellFor('every-field');
    await next.warm();
    await next.restore(shell.state, files!);
    expect((await runLine(next, 'wc -c bin')).stdout).toBe('2 bin\n');
  });
});

describe('010-files-app-FR-040: the page’s files reach the worker, with their times', () => {
  // 2026-01-02 and 2025-03-04, noon UTC: far from any test's clock.
  const JAN = Date.UTC(2026, 0, 2, 12);
  const MAR = Date.UTC(2025, 2, 4, 12);
  const page: VisitorFiles = {
    folders: ['/home/guest/notes'],
    files: { '/home/guest/notes/todo.txt': 'milk\n', '/home/guest/hello.txt': 'hi\n' },
    bytes: 8,
    times: { '/home/guest/notes': MAR, '/home/guest/notes/todo.txt': JAN, '/home/guest/hello.txt': JAN },
  };

  test('`files` replaces the visitor’s entries under home and keeps /tmp; with emptyTmp, /tmp goes too', async () => {
    const shell = shellFor('every-field');
    await runLine(shell, 'mkdir old; echo gone > old/x; echo kept > /tmp/t');
    expect((await runLine(shell, 'ls')).stdout).toContain('old');
    await shell.sync(page, false);
    expect((await runLine(shell, 'ls')).stdout.split('\n')).toEqual([...[...BUILT, 'hello.txt', 'notes'].sort(), '']);
    expect((await runLine(shell, 'cat notes/todo.txt /tmp/t')).stdout).toBe('milk\nkept\n');
    await shell.sync(page, true);
    expect((await runLine(shell, 'ls /tmp')).stdout).toBe('');
    expect((await runLine(shell, 'cat hello.txt')).stdout).toBe('hi\n');
  });

  test('each entry’s time comes from `times`, and `ls -l` shows it', async () => {
    const shell = shellFor('every-field');
    await shell.sync(page, false);
    const listed = (await runLine(shell, 'ls -l | cat; ls -l notes | cat')).stdout;
    expect(listed).toMatch(/ Mar {1,2}4 {1,2}2025 notes\n/);
    expect(listed).toMatch(/ Jan {1,2}2 {1,2}2026 hello\.txt\n/);
    expect(listed).toMatch(/ Jan {1,2}2 {1,2}2026 todo\.txt\n/);
  });

  test('`result`, `wrote` and `applied` carry each entry’s time', async () => {
    const shell = shellFor('every-field');
    await shell.sync(page, false);
    const before = Date.now();
    const { files } = await runLine(shell, 'echo new > made.txt');
    expect(files!.times!['/home/guest/notes/todo.txt']).toBe(JAN);
    expect(files!.times!['/home/guest/made.txt']).toBeGreaterThanOrEqual(before);
    const wrote = await shell.write({ id: 1, path: 'notes/todo.txt', text: 'eggs\n', force: true, cwd: '/home/guest' });
    expect(wrote.ok && wrote.files.times!['/home/guest/notes/todo.txt']).toBeGreaterThanOrEqual(before);
    const applied = await shell.apply([{ path: '/home/guest/p.txt', text: 'p' }]);
    expect(applied.times!['/home/guest/hello.txt']).toBe(JAN);
    expect(applied.times!['/home/guest/p.txt']).toBeGreaterThanOrEqual(before);
  });
});
