# Contract: Pull-Request Check for Content

**Spec**: [specs/content.md](../../../../specs/content.md) | **Research**: [research.md](../research.md) (R13)

This feature extends the traceability check's [ci.md](../../traceability/contracts/ci.md). Everything
there still holds. This contract lists only what changes. Points marked **[tested]** are
asserted against the committed files by the CONTENT-033 test. Points marked **[verified live]** are
checked on the repository itself.

## Workflow: `.github/workflows/ci.yml`

A third job. The trigger, permissions, Node version and pinned actions are the traceability check's.

### Job `content`

| Property | Value |
|----------|-------|
| Job id and `name` | `content`. This is the required status check's name **[tested]** |
| Steps | checkout → setup-node → `npm ci` → `npm run content-check` **[tested]** |
| Forbidden | `if:`, `strategy`/`matrix`, `continue-on-error` **[tested]** |
| Passes when | `npm run content-check` exits 0 ([cli.md](cli.md#exit-codes)) |
| Output | The report, exactly as a local run prints it (CONTENT-034) |

The `test` job is unchanged. Its `npm run typecheck` step now also covers `packages/`, which is
where CONTENT-027 is enforced, and its `npm test` step runs the shape staleness test (CONTENT-026).

**Amended 2026-11-02, noting the traceability check's amendments**: the `test` job now runs `npm run test:fast`, and
no pull request runs the full set (TRACE-030, TRACE-031). The ruleset's status checks are no longer strict
(TRACE-035).

## Ruleset: `.github/rulesets/main.json`

`required_status_checks` gains one entry, so it reads **[tested]**:

```json
"required_status_checks": [
  { "context": "traceability", "integration_id": 15368 },
  { "context": "test", "integration_id": 15368 },
  { "context": "content", "integration_id": 15368 }
]
```

Every other field is unchanged: no bypass actors, squash merges only, strict status checks.
The traceability check's consistency rule still holds, so every `context` names a job in `ci.yml` **[tested]**.

The traceability check's exact-match assertion on the ruleset's rules is updated in the same change to include
`content`.

## Live guarantees [verified live]

1. After the updated ruleset is applied with `gh api`, reading it back gives the committed file,
   apart from server-added fields.
2. A pull request whose `content` check fails shows merging as blocked, with no bypass option
   (CONTENT-033).
