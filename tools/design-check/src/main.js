// The entry point of `npm run design-check`. It's plain JavaScript, and loads
// the TypeScript only after the Node version is known to be recent enough, so
// an older Node gets a clear message and exit code 2, not a crash that exits
// with 1, the code for problems found. The other tools' message says why they
// block network access, which this one doesn't: it runs git.
import { REQUIRED_NODE_MAJOR } from '../../traceability/src/node-version.js';

if (Number(process.versions.node.split('.')[0]) < REQUIRED_NODE_MAJOR) {
  process.stderr.write(`design check needs Node ${REQUIRED_NODE_MAJOR} or later (see .nvmrc), but this is Node ${process.versions.node}\n`);
  process.exitCode = 2;
} else {
  try {
    await import('./cli.ts');
  } catch (error) {
    process.stderr.write(`design check could not start: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  }
}
