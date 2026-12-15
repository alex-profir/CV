// `npm run test:engines`: the Playground's and the Terminal's programs' tests that
// depend on the browser's engine, its sandbox, memory and keys, run again in Firefox
// and in WebKit (008 research R25). `npm test` and pull requests run them in Chromium; this
// is the local full run's `engines` check. `PLAYGROUND_ENGINE` tells
// `packages/web/test/helpers/playground.ts` which engine to launch.
//
// It also runs the Playground's and the inspector's timing tests, each with
// nothing else at work: within `npm test` other browsers would decide their
// results, so they only log there.
import { spawnSync } from 'node:child_process';

const ENGINES = ['firefox', 'webkit'];

const ENGINE_TESTS = [
  ...['sandbox', 'memory', 'keys', 'network', 'stuck', 'errors', 'logs', 'stop'].map((name) => `packages/web/test/playground/${name}.test.ts`),
  // A program's sandbox, stacks, stops and memory depend on the engine too (009 research R15).
  ...['sandbox', 'stacks', 'stop', 'memory'].map((name) => `packages/web/test/terminal/program/${name}.test.ts`),
];
// The Playground's Open, Save and Save As keys (010-files-app research R13's
// probe): a key a browser keeps from the page fails here.
const KEY_CASES = ['packages/web/test/playground/files.test.ts', '-t', '010-files-app-FR-050'];

let failed = false;
for (const engine of ENGINES) {
  process.stdout.write(`-- ${engine}\n`);
  const result = spawnSync('npx', ['vitest', 'run', '--project', 'slow', ...ENGINE_TESTS], { stdio: 'inherit', env: { ...process.env, PLAYGROUND_ENGINE: engine } });
  if (result.status !== 0) failed = true;
  const keys = spawnSync('npx', ['vitest', 'run', '--project', 'slow', ...KEY_CASES], { stdio: 'inherit', env: { ...process.env, PLAYGROUND_ENGINE: engine } });
  if (keys.status !== 0) failed = true;
  // Each runs by itself: `limits` holds the page to 100 ms (008 SC-005) and `probe` grows memory
  // until a run fails, and what else is at work decides both.
  for (const name of ['limits', 'probe']) {
    const alone = spawnSync('npx', ['vitest', 'run', '--project', 'slow', `packages/web/test/playground/${name}.test.ts`], { stdio: 'inherit', env: { ...process.env, PLAYGROUND_ENGINE: engine } });
    if (alone.status !== 0) failed = true;
  }
}
process.stdout.write('-- timing, alone\n');
const timed = spawnSync('npx', ['vitest', 'run', '--project', 'slow', 'packages/web/test/playground/performance.test.ts'], { stdio: 'inherit', env: { ...process.env, PLAYGROUND_TIMED: 'alone' } });
if (timed.status !== 0) failed = true;
const inspector = spawnSync('npx', ['vitest', 'run', '--project', 'slow', 'packages/web/test/inspector/performance.test.ts'], { stdio: 'inherit', env: { ...process.env, INSPECTOR_TIMED: 'alone' } });
if (inspector.status !== 0) failed = true;
process.exitCode = failed ? 1 : 0;
