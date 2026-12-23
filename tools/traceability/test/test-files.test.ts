import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import config from '../../../vitest.config.ts';
import { runCheck } from '../src/check.ts';
import { coverageOf, coveringTests, readTestFile } from '../src/test-files.ts';
import { makeProject, specText } from './helpers/project.ts';

// The distinct token texts of each coverage bucket, sorted.
function coverage(source: string) {
  const { nodes, problem } = readTestFile('src/a.test.ts', source);
  expect(problem).toBeNull();
  const { counting, skipped, unrecognized } = coverageOf(nodes);
  const texts = (tokens: { text: string }[]) => [...new Set(tokens.map((token) => token.text))].sort();
  return { counting: texts(counting), skipped: texts(skipped), unrecognized: texts(unrecognized) };
}

function counting(source: string): string[] {
  return coverage(source).counting;
}

describe('TRACE-010: IDs are found in the names and tags of tests and groups', () => {
  test('test titles, with several IDs counting toward each', () => {
    expect(counting("test('covers EX-001', () => {});")).toEqual(['EX-001']);
    expect(counting("it('EX-001 and EX-002.', () => {});")).toEqual([
      'EX-001',
      'EX-002',
    ]);
  });

  test('group titles at any depth cover every nested test', () => {
    const source = `
      describe('EX-001', () => {
        suite('EX-002', () => {
          describe('inner', () => {
            test('deep', () => {});
          });
        });
      });
      test.describe('EX-003', () => {
        test.suite('nested', () => {
          it('deep', () => {});
        });
      });
    `;
    expect(counting(source)).toEqual(['EX-001', 'EX-002', 'EX-003']);
  });

  test('the literal parts of template-literal titles, skipping substitutions', () => {
    const source = "test(`a ${x} EX-001 ${'EX-009'} EX-002`, () => {});";
    expect(counting(source)).toEqual(['EX-001', 'EX-002']);
  });

  test('titles of each and for calls', () => {
    const source = `
      test.each([1, 2])('EX-001 %s', (n) => {});
      test.for([[1]])('EX-002 %s', ([n]) => {});
      describe.each([1])('EX-003 %s', () => {
        test('inside', () => {});
      });
      it.only.each([1])('EX-004', () => {});
    `;
    expect(counting(source)).toEqual([
      'EX-001',
      'EX-002',
      'EX-003',
      'EX-004',
    ]);
  });

  test('literal tags options, as a string or an array', () => {
    const source = `
      test('a', { tags: 'EX-001' }, () => {});
      test('b', { tags: ['EX-002', \`EX-003\`] }, () => {});
      describe('c', { tags: ['EX-004'] }, () => {
        test('inside', () => {});
      });
    `;
    expect(counting(source)).toEqual([
      'EX-001',
      'EX-002',
      'EX-003',
      'EX-004',
    ]);
  });

  test('modifiers that do not change coverage', () => {
    const source = `
      test.only('EX-001', () => {});
      test.concurrent('EX-002', async () => {});
      test.fails('EX-003', () => {});
      describe.shuffle('EX-004', () => {
        test('inside', () => {});
      });
      test.runIf(process.env.CI)('EX-005', () => {});
    `;
    expect(counting(source)).toEqual([
      'EX-001',
      'EX-002',
      'EX-003',
      'EX-004',
      'EX-005',
    ]);
  });

  test('a group with no tests covers nothing', () => {
    expect(coverage("describe('EX-001', () => {});")).toEqual({ counting: [], skipped: [], unrecognized: [] });
  });

  test('a non-literal title contributes nothing', () => {
    expect(counting("const title = 'EX-001';\ntest(title, () => {});")).toEqual([]);
  });

  test('tests in blocks, branches, loops, try and switch are read, with the enclosing group', () => {
    const source = `
      for (const n of [1, 2]) {
        test('EX-001', () => {});
      }
      if (process.env.X) {
        test('EX-002', () => {});
      } else {
        await test('EX-003', async () => {});
      }
      describe('EX-004', () => {
        for (let i = 0; i < 2; i++) test('loop', () => {});
        for (const key in {}) { test('in', () => {}); }
        while (false) { test('while', () => {}); }
        do { test('do', () => {}); } while (false);
        try { test('try', () => {}); } catch { test('catch', () => {}); } finally { test('finally', () => {}); }
        switch (process.platform) {
          case 'darwin':
            test('EX-005', () => {});
        }
        {
          describe('EX-006', () => test('arrow body', () => {}));
        }
      });
    `;
    const { nodes } = readTestFile('src/a.test.ts', source);
    const tests = nodes.filter((node) => node.kind === 'test');
    expect(tests).toHaveLength(12);
    expect(tests.slice(3).every((node) => node.parent !== null)).toBe(true);
    expect(counting(source)).toEqual([
      'EX-001',
      'EX-002',
      'EX-003',
      'EX-004',
      'EX-005',
      'EX-006',
    ]);
  });

  test('tests inside functions or test bodies are not read', () => {
    const source = `
      function declareTests() {
        test('EX-001', () => {});
      }
      declareTests();
      const helper = () => {
        test('EX-002', () => {});
      };
      test('outer', () => {
        test('EX-003', () => {});
      });
    `;
    expect(counting(source)).toEqual([]);
  });
});

describe('TRACE-011: IDs outside test and group names and tags do not count', () => {
  test('comments, assertions, helper strings, group statements, hooks and step titles', () => {
    const source = `
      // EX-001 in a comment
      /* EX-002 in a block comment */
      const helper = 'EX-003';
      beforeEach(() => {
        console.log('EX-004');
      });
      describe('plain group', () => {
        const inGroup = 'EX-005';
        afterAll(() => console.log('EX-006'));
        test('plain test', async () => {
          expect('EX-007').toBe(helper);
          await test.step('EX-008', async () => {});
        });
      });
    `;
    expect(coverage(source)).toEqual({ counting: [], skipped: [], unrecognized: [] });
  });
});

describe('TRACE-012: skipped, disabled and placeholder tests do not count', () => {
  test('modifiers, options, placeholders, skipped groups and unconditional context skips', () => {
    const source = `
      test.skip('EX-001', () => {});
      test.todo('EX-002');
      test('EX-003', { skip: true }, () => {});
      test('EX-004', { todo: true }, () => {});
      test('EX-005');
      test('EX-006', 1000);
      describe.skip('EX-007', () => {
        describe('inner', () => {
          test('EX-008', () => {});
        });
      });
      test('EX-009', (ctx) => {
        ctx.skip();
      });
      test('EX-010', ({ skip }) => {
        skip('not ready yet');
      });
      test('EX-011', ({ skip: later }) => {
        later();
      });
    `;
    expect(coverage(source)).toEqual({
      counting: [],
      skipped: [
        'EX-001',
        'EX-002',
        'EX-003',
        'EX-004',
        'EX-005',
        'EX-006',
        'EX-007',
        'EX-008',
        'EX-009',
        'EX-010',
        'EX-011',
      ],
      unrecognized: [],
    });
  });

  test('context skips whose literal argument always skips, and the context of for bodies', () => {
    const source = `
      test('EX-001', (ctx) => {
        ctx.skip(true);
      });
      test('EX-002', ({ skip }) => {
        skip(true, 'not ready yet');
      });
      test('EX-003', (ctx) => {
        ctx.skip(0);
      });
      test('EX-004', (ctx) => {
        ctx.skip(\`note \${reason}\`);
      });
      test.for([1])('EX-005 %s', (n, { skip }) => {
        skip();
      });
      test.for([1])('EX-006 %s', (n, ctx) => {
        ctx.skip('later');
      });
    `;
    expect(coverage(source)).toEqual({
      counting: [],
      skipped: [
        'EX-001',
        'EX-002',
        'EX-003',
        'EX-004',
        'EX-005',
        'EX-006',
      ],
      unrecognized: [],
    });
  });

  test('conditions and tables written as literals, which decide in the code that nothing runs', () => {
    const source = `
      test.skipIf(true)('EX-001', () => {});
      test.runIf(false)('EX-002', () => {});
      test.runIf()('EX-003', () => {});
      describe.skipIf(1)('EX-004', () => {
        test('inside', () => {});
      });
      test.each([])('EX-005 %s', (n) => {});
      test.for([])('EX-006 %s', (n) => {});
      describe.each([])('EX-007 %s', () => {
        test('inside', () => {});
      });
      test('EX-008', { skip: 1 }, () => {});
      test.skipIf('')('EX-009', () => {});
    `;
    expect(coverage(source)).toEqual({
      counting: ['EX-009'],
      skipped: [
        'EX-001',
        'EX-002',
        'EX-003',
        'EX-004',
        'EX-005',
        'EX-006',
        'EX-007',
        'EX-008',
      ],
      unrecognized: [],
    });
  });

  test('a group without a callback is a placeholder', () => {
    const { nodes } = readTestFile('src/a.test.ts', "describe('placeholder');");
    expect(nodes.map((node) => [node.kind, node.markedInactive, node.unrecognized])).toEqual([['group', true, false]]);
  });

  test('runtime conditions still count', () => {
    const source = `
      test.skipIf(process.env.CI)('EX-001', () => {});
      test.runIf(process.env.CI)('EX-002', () => {});
      test('EX-003', { skip: process.env.CI === 'true' }, () => {});
      test('EX-004', (ctx) => {
        ctx.skip(process.env.CI === 'true');
      });
      test('EX-005', (ctx) => {
        if (process.env.CI) ctx.skip();
      });
      test('EX-006', { skip: false }, () => {});
      test('EX-007', (ctx) => {
        other.skip();
      });
      describe.skipIf(process.env.CI)('EX-008', () => {
        test('inside', () => {});
      });
      test('EX-009', (ctx) => {
        ctx.skip(false);
      });
      test.skipIf(false)('EX-010', () => {});
      test.runIf(true)('EX-011', () => {});
      test.each([[1]])('EX-012 %s', (row) => {
        row.skip();
      });
      test.each([{ skip }])('EX-013', ({ skip }) => {
        skip();
      });
      test.for([1])('EX-014 %s', (row) => {
        row.skip();
      });
      test.each(rows)('EX-015 %s', (n) => {});
    `;
    expect(coverage(source)).toEqual({
      counting: [
        'EX-001',
        'EX-002',
        'EX-003',
        'EX-004',
        'EX-005',
        'EX-006',
        'EX-007',
        'EX-008',
        'EX-009',
        'EX-010',
        'EX-011',
        'EX-012',
        'EX-013',
        'EX-014',
        'EX-015',
      ],
      skipped: [],
      unrecognized: [],
    });
  });

  test('unrecognized call shapes make their nested tests non-counting', () => {
    const source = `
      test.describe.fixme('EX-001', () => {
        test('EX-002', () => {});
      });
      test.foo('EX-003', () => {});
      describe.skip('EX-004', () => {
        test.foo('inside', () => {
          test('EX-005', () => {});
        });
      });
      test['skip']('EX-006', () => {});
      test('EX-007')('again', () => {});
      it.each('EX-008', () => {});
    `;
    const { nodes } = readTestFile('src/a.test.ts', source);
    const foo = nodes.find((node) => node.tokens.some((token) => token.text === 'EX-003'));
    expect(foo).toMatchObject({ kind: 'group', unrecognized: true, markedInactive: false });
    expect(coverage(source)).toEqual({
      counting: [],
      skipped: [],
      unrecognized: ['EX-001', 'EX-002', 'EX-004', 'EX-005'],
    });
  });

  test('the report says why a requirement referenced only by such tests is uncovered', () => {
    const root = makeProject({
      'specs/example.md': specText('EX', ['EX-001 One', 'EX-002 Two', 'EX-003 Three', 'EX-004 Four']),
      'src/example.test.ts': [
        "test.skip('EX-001', () => {});",
        "test.describe.fixme('EX-002', () => {",
        "  test('inside', () => {});",
        '});',
        "test.todo('EX-003');",
        "test.describe.fixme('group', () => {",
        "  test('EX-003', () => {});",
        '});',
        "test('EX-004', () => {});",
        '',
      ].join('\n'),
    });
    expect(runCheck(root).problems.map((problem) => [problem.type, problem.subject, problem.detail])).toEqual([
      ['uncovered', 'EX-001', 'only skipped, disabled or placeholder tests reference this requirement'],
      ['uncovered', 'EX-002', "only tests inside calls the check doesn't recognize reference this requirement"],
      [
        'uncovered',
        'EX-003',
        "only skipped, disabled or placeholder tests, or tests inside calls the check doesn't recognize, reference this requirement",
      ],
    ]);
  });

  test('the Vitest config declares no tag that skips tests', () => {
    const tags = config.test?.tags ?? [];
    expect(tags.filter((tag) => tag.skip !== undefined || tag.todo !== undefined)).toEqual([]);
  });
});

describe('TRACE-022: each reference is located at its first character', () => {
  test('after non-ASCII text, across template-literal lines and in tags', () => {
    const lines = [
      '// café ☕ 😀',
      "test('😀 é EX-001', () => {});",
      'describe(`multi',
      'line ${x} é EX-002`, () => {',
      "  test('x', { tags: ['ñ', 'EX-003'] }, () => {});",
      '});',
    ];
    const { nodes } = readTestFile('src/a.test.ts', lines.join('\n'));
    const found = nodes.flatMap((node) => node.tokens);
    const at = (line: number, text: string) => ({ file: 'src/a.test.ts', line, column: lines[line - 1]!.indexOf(text) + 1 });
    expect(found).toEqual([
      { text: 'EX-001', location: at(2, 'EX-001') },
      { text: 'EX-002', location: at(4, 'EX-002') },
      { text: 'EX-003', location: at(5, 'EX-003') },
    ]);
    expect(found[0]!.location.column).toBe(12);
  });
});

describe('TRACE-012 TRACE-016 TRACE-017 TRACE-018: references on tests that do not count are still checked', () => {
  test('in skipped tests, skipped groups, empty groups, unrecognized calls and nested declarations', () => {
    const lines = [
      "test.skip('EX-009', () => {});",
      "test.todo('EX-002');",
      "describe.skip('group', () => { test('MISSING-001', () => {}); });",
      "describe('EX-1', () => {});",
      "test.describe.fixme('EX-01', () => {});",
      "for (const n of [1]) { test('EX-008', () => {}); }",
      "if (process.env.CI) { test('EX-002', () => {}); }",
      "test('EX-001', () => { expect('EX-007').toBe('MISSING-002'); });",
    ];
    const root = makeProject({
      'specs/example.md': specText('EX', ['EX-001 One', 'EX-002 (removed)']),
      'src/a.test.ts': lines.join('\n'),
    });
    const at = (line: number, text: string) => `src/a.test.ts:${line}:${lines[line - 1]!.indexOf(text) + 1}`;
    expect(runCheck(root).problems.map((p) => `${p.location.file}:${p.location.line}:${p.location.column} ${p.type} ${p.subject}`)).toEqual([
      `${at(1, 'EX-')} unknown-reference EX-009`,
      `${at(2, 'EX-')} removed-reference EX-002`,
      `${at(3, 'MISSING')} unknown-reference MISSING-001`,
      `${at(4, 'EX-')} malformed "EX-1"`,
      `${at(5, 'EX-')} malformed "EX-01"`,
      `${at(6, 'EX-')} unknown-reference EX-008`,
      `${at(7, 'EX-')} removed-reference EX-002`,
    ]);
  });
});

describe('INSPECT-008: each test title, place and counting tests', () => {
  const file = 'src/titles.test.ts';
  const source = fs.readFileSync(path.join(import.meta.dirname, '__fixtures__/covering-tests/titles.test.ts'), 'utf8');
  const { nodes, problem } = readTestFile(file, source);

  test('title is the literal title, a template with its substitutions as written, or empty', () => {
    expect(problem).toBeNull();
    expect(nodes.map((node) => node.title)).toEqual([
      'EX-001 group',
      'plain title',
      'for the ${shell} shell',
      '',
      'EX-003 skipped',
      'EX-004 todo',
      'EX-005 skipIf',
      'EX-006 unrecognized',
      'EX-007 skipped group',
      'inside a skipped group EX-008',
      "it's EX-009",
    ]);
  });

  test("location is the call's start", () => {
    expect(nodes.map((node) => `${node.location.line}:${node.location.column}`)).toEqual([
      '1:1', '2:3', '3:3', '4:3', '5:3', '6:3', '7:3', '8:3', '10:1', '11:3', '13:1',
    ]);
    expect(nodes.every((node) => node.location.file === file)).toBe(true);
  });

  test('coveringTests gives each counting test with its own and its ancestors tokens', () => {
    const covering = coveringTests(nodes).map(({ node, tokens }) => [node.title, tokens.map((token) => token.text).sort()]);
    expect(covering).toEqual([
      ['plain title', ['EX-001']],
      ['for the ${shell} shell', ['EX-001']],
      ['', ['EX-001', 'EX-002']],
      ["it's EX-009", ['EX-009']],
    ]);
  });

  test('coveringTests counts exactly what coverageOf counts', () => {
    const fromCovering = coveringTests(nodes).flatMap(({ tokens }) => tokens.map((token) => token.text)).sort();
    expect(fromCovering).toEqual(coverageOf(nodes).counting.map((token) => token.text).sort());
  });
});
