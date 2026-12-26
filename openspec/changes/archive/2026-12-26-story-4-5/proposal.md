# Explain blockers and refresh after evidence changes

## Why

A client can see that 1.1 has one task complete but cannot yet tell whether it blocks 1.2. After a repair, the client needs a fresh result that explains any remaining blockers and marks conclusions it can no longer verify.

## What Changes

- Follow declared prerequisites through completed stories and whole epics. Show one shortest chain to each proven blocker.
- Recompute readiness after checking for changed sources. Keep verified progress visible when a dependency fails.
- Exercise the packaged English guide and the same installation archive on macOS and Ubuntu. Require evidence and maintainer approval before enabling inspection outside qualification.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- [story-dependencies](specs/story-dependencies/spec.md) defines blocker chains and the precedence of readiness outcomes.
- [workflow-status](specs/workflow-status/spec.md) specifies how changes during inspection and subsequent retries affect the report.
- [project-integration](specs/project-integration/spec.md) requires proof for each supported project configuration.
- [cli-distribution](specs/cli-distribution/spec.md) covers installed package checks, approval and client guidance.

## Impact

The inspection code, packaging, fixtures and English guide change. The existing version 1 inspection fields suffice. Ordinary workflow commands and project records retain their contracts. This work excludes Dashboard implementation, publication, project repairs and additional platform readers.

## Sources

- [Story 4.5 and verification cases](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/story-explain-blockers-and-refresh-after-evidence-changes.md) and [ticket index, entry 5](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/tickets.toml)
- [Initiative requirements R27–R32 and R34–R37](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md) and [epic constraints C1–C3](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md)
- [Solution design, AD-11 through AD-14 and rollout checks](../../../_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md)
- Accepted [dependency checks](../../specs/story-dependencies/spec.md), [report and closure rules](../../specs/workflow-status/spec.md), [selection and version policy](../../specs/project-integration/spec.md) and [package constraints](../../specs/cli-distribution/spec.md)
