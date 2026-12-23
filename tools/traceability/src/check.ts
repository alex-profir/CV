import fs from 'node:fs';
import path from 'node:path';
import { listFiles } from './files.ts';
import { referenceProblem } from './ids.ts';
import type { SpecTargets, Token } from './ids.ts';
import { donePlans } from './plans.ts';
import { buildReport } from './report.ts';
import type { Problem, Report } from './report.ts';
import { definitionOf, parseSpec, requirementsOf, specProblems } from './specs.ts';
import type { Requirement } from './specs.ts';
import { coverageOf, readTestFile } from './test-files.ts';
import { readUiFile } from './ui-files.ts';

// A file or directory that can't be read. It's reported by its error code
// only, because error messages contain absolute paths.
function unreadableFile(file: string, code: string): Problem {
  return { type: 'unreadable-file', subject: `"${file}"`, location: { file, line: 1, column: 1 }, detail: `cannot be read: ${code}` };
}

// Reads a file as UTF-8.
function readText(root: string, file: string, problems: Problem[]): string | null {
  try {
    return fs.readFileSync(path.join(root, file), 'utf8');
  } catch (error) {
    problems.push(unreadableFile(file, (error as NodeJS.ErrnoException).code ?? 'unknown error'));
    return null;
  }
}

function uncoveredDetail(skipped: boolean, unrecognized: boolean): string {
  if (skipped && unrecognized) {
    return "only skipped, disabled or placeholder tests, or tests inside calls the check doesn't recognize, reference this requirement";
  }
  if (skipped) return 'only skipped, disabled or placeholder tests reference this requirement';
  if (unrecognized) return "only tests inside calls the check doesn't recognize reference this requirement";
  return 'no test references this requirement';
}

// One run of the check over the files under `root`.
export function runCheck(root: string): Report {
  const files = listFiles(root);
  const problems: Problem[] = files.unreadableDirs.map(({ dir, code }) => unreadableFile(dir, code));

  let specs = 0;
  let planned = 0;
  const active = new Map<string, Requirement>();
  const inSpecs = files.unreadableDirs.some(({ dir }) => dir === 'specs');
  const targets: SpecTargets = { ids: new Map(), prefixes: new Set(), complete: !inSpecs };
  const owners = new Map<string, string>();
  const done = donePlans(root);
  problems.push(...done.unreadable.map(({ file, code }) => unreadableFile(file, code)));
  for (const file of files.misnamedSpecs) problems.push({ type: 'malformed', subject: `"${file}"`, location: { file, line: 1, column: 1 }, detail: "a spec's file name is lower-case letters, digits and hyphens" });
  for (const { area, file } of files.specs) {
    const text = readText(root, file, problems);
    const spec = text === null ? null : parseSpec(area, file, text);
    if (spec === null || spec.prefix === null) targets.complete = false;
    if (spec === null) continue;
    const requirements = requirementsOf(spec);
    problems.push(...specProblems(spec, requirements));
    if (spec.prefix === null) continue;
    specs += 1;
    const owner = owners.get(spec.prefix);
    if (owner !== undefined) problems.push({ type: 'bad-prefix', subject: `"${spec.prefix}"`, location: spec.prefixLocation, detail: `${owner} has this prefix too` });
    else owners.set(spec.prefix, file);
    targets.prefixes.add(spec.prefix);
    for (const requirement of requirements) {
      targets.ids.set(requirement.id, requirement.state);
      if (requirement.state === 'active') active.set(requirement.id, requirement);
      if (requirement.state !== 'planned') continue;
      planned += 1;
      const entry = definitionOf(requirement);
      const plan = done.plans.find((candidate) => candidate.key === entry.key);
      if (plan !== undefined) problems.push({ type: 'stale-plan', subject: requirement.id, location: entry.location, detail: `still marked planned, but ${plan.file} is done` });
    }
  }

  const checkReferences = (tokens: Token[]) => {
    for (const token of tokens) {
      const problem = referenceProblem(token.text, token.location, targets);
      if (problem !== null) problems.push(problem);
    }
  };

  const covered = new Set<string>();
  const skipped = new Set<string>();
  const unrecognized = new Set<string>();
  const note = (tokens: Token[], into: Set<string>) => {
    for (const token of tokens) {
      if (active.has(token.text)) into.add(token.text);
    }
  };
  for (const file of files.testFiles) {
    const text = readText(root, file, problems);
    if (text === null) continue;
    const { nodes, problem } = readTestFile(file, text, targets.prefixes);
    if (problem !== null) problems.push(problem);
    // Every node's own references are checked once, whether or not it counts.
    for (const node of nodes) checkReferences(node.tokens);
    const coverage = coverageOf(nodes);
    note(coverage.counting, covered);
    note(coverage.skipped, skipped);
    note(coverage.unrecognized, unrecognized);
  }

  for (const file of files.uiFiles) {
    const text = readText(root, file, problems);
    if (text === null) continue;
    const { references, problem } = readUiFile(file, text);
    if (problem !== null) problems.push(problem);
    checkReferences(references);
  }

  for (const [id, requirement] of active) {
    if (covered.has(id)) continue;
    problems.push({
      type: 'uncovered',
      subject: id,
      location: definitionOf(requirement).location,
      detail: uncoveredDetail(skipped.has(id), unrecognized.has(id)),
    });
  }

  return buildReport({ problems, specs, activeRequirements: active.size, plannedRequirements: planned, coveredRequirements: covered.size });
}
