// The requirement data (inspector research R6, inspector data-model.md Requirement data):
// every requirement a view carries, with its spec's title and counts,
// its line and text, and the tests that count for it, all read with traceability's own
// modules, so the view and `npm run traceability` can't disagree.
import fs from 'node:fs';
import path from 'node:path';
import { listFiles } from '../../../../tools/traceability/src/files.ts';
import { compare } from '../../../../tools/traceability/src/report.ts';
import { definitionOf, parseSpec, requirementText, requirementsOf } from '../../../../tools/traceability/src/specs.ts';
import type { Requirement } from '../../../../tools/traceability/src/specs.ts';
import { coveringTests, readTestFile } from '../../../../tools/traceability/src/test-files.ts';
import type { Carried } from './carried.ts';
import { parseInline } from './inline.ts';
import type { Inline } from './inline.ts';
import type { Version } from './version.ts';

export type SpecRecord = {
  area: string;
  title: string;
  file: string;
  // Active requirements in the spec, and those not built yet.
  active: number;
  planned: number;
};

export type TestReference = { name: string; file: string; line: number };

export type RequirementRecord = {
  id: string;
  area: string;
  planned: boolean;
  line: number;
  text: Inline[];
  tests: TestReference[];
};

export type RequirementData = {
  version: Version;
  specs: SpecRecord[];
  requirements: Record<string, RequirementRecord>;
  views: Record<string, string[]>;
};

// A spec with its text and its requirements that aren't removed.
type ReadSpec = { record: SpecRecord; text: string; requirements: Map<string, Requirement> };

function readText(root: string, file: string): string {
  try {
    return fs.readFileSync(path.join(root, file), 'utf8');
  } catch (error) {
    throw new Error(`${file}: can't be read (${(error as NodeJS.ErrnoException).code ?? 'unknown error'})`, { cause: error });
  }
}

// Every spec, by area.
function readSpecs(root: string): ReadSpec[] {
  return listFiles(root).specs.map(({ area, file }) => {
    const text = readText(root, file);
    const spec = parseSpec(area, file, text);
    const requirements = new Map(requirementsOf(spec).filter(({ state }) => state !== 'removed').map((requirement) => [requirement.id, requirement]));
    const planned = [...requirements.values()].filter(({ state }) => state === 'planned').length;
    return { record: { area, title: spec.title ?? area, file, active: requirements.size - planned, planned }, text, requirements };
  });
}

// Each ID's counting tests, over every test file traceability reads, in file
// then line order.
function readTests(root: string, wanted: ReadonlySet<string>): Map<string, TestReference[]> {
  const tests = new Map<string, TestReference[]>();
  for (const file of listFiles(root).testFiles) {
    const { nodes, problem } = readTestFile(file, readText(root, file));
    if (problem !== null) throw new Error(`${file}: ${problem.detail}`);
    for (const { node, tokens } of coveringTests(nodes)) {
      for (const id of new Set(tokens.map((token) => token.text))) {
        if (!wanted.has(id)) continue;
        const list = tests.get(id) ?? [];
        list.push({ name: node.title, file, line: node.location.line });
        tests.set(id, list);
      }
    }
  }
  for (const list of tests.values()) list.sort((a, b) => compare(a.file, b.file) || a.line - b.line);
  return tests;
}

export function readRequirementData(root: string, version: Version, carried: Carried): RequirementData {
  const specs = readSpecs(root);
  // Every requirement with its spec, and where each is defined.
  const known = new Map(specs.flatMap((spec) => [...spec.requirements].map(([id, requirement]) => [id, { spec, requirement }] as const)));
  const places = new Map([...known].map(([id, { spec, requirement }]) => [id, { area: spec.record.area, file: spec.record.file, line: definitionOf(requirement).location.line }]));

  // Each view's IDs, checked against the specs, sorted by spec then ID.
  const byPlace = (a: string, b: string) => compare(places.get(a)!.file, places.get(b)!.file) || compare(a, b);
  const views: Record<string, string[]> = {};
  for (const [view, ids] of carried.views) {
    for (const id of ids) if (!known.has(id)) throw new Error(`the ${view} view lists ${id}, which no spec defines`);
    views[view] = [...ids].sort(byPlace);
  }

  const listed = new Set(Object.values(views).flat());
  const tests = readTests(root, listed);
  const requirements: Record<string, RequirementRecord> = {};
  for (const id of [...listed].sort(byPlace)) {
    const { spec, requirement } = known.get(id)!;
    const { area, line } = places.get(id)!;
    const text = parseInline(requirementText(spec.text, definitionOf(requirement)), { file: spec.record.file, places });
    requirements[id] = { id, area, planned: requirement.state === 'planned', line, text, tests: tests.get(id) ?? [] };
  }

  const areas = new Set(Object.values(requirements).map((record) => record.area));
  return { version, specs: specs.map((spec) => spec.record).filter((record) => areas.has(record.area)), requirements, views };
}
