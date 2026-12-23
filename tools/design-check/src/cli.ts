import { checkDesign } from './check.ts';

// Loaded by main.js once the Node version is checked. Exits with 0 when the
// branch passes, 1 with one problem per line, and 2 when it can't tell.
if (process.argv.length > 2) {
  process.stderr.write('usage: npm run design-check (takes no arguments)\n');
  process.exitCode = 2;
} else {
  const result = checkDesign(process.cwd(), process.env);
  if ('error' in result) {
    process.stderr.write(`design check could not run: ${result.error}\n`);
    process.exitCode = 2;
  } else if (result.problems.length > 0) {
    process.stdout.write(`${result.problems.join('\n')}\nThe design gate is in docs/rules.md.\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write('design check: ok\n');
  }
}
