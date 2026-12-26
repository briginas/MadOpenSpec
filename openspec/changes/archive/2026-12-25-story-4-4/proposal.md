# Distinguish confirmed story closure from pending recovery

## Why

A checked task list can belong to an active change. A plan can already say `done` while the final registry write is pending. A client needs to know when it can rely on a story's completion.

## What Changes

- Report `open`, `closed` or `unknown` for each identifiable story. Preserve independently verified status and progress.
- Check native and migrated archives against their receipts. Require current main spec hashes while completion is pending. Allow later main spec edits after confirmed closure.
- Identify interrupted operations and changed evidence without modifying the project or resuming recovery.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- [workflow-status](specs/workflow-status/spec.md) adds story closure and archive verification rules to the inspection report.

## Impact

The isolated macOS inspection candidate gains confined archive and main spec reads, receipt checks, tests and qualification examples. The version 1 report already includes the necessary fields. Ordinary workflow commands, project records and the normal build remain unchanged. Story 4.5 covers dependency evaluation and the checks required before enablement.

## Sources

- [Story 4.4 and verification cases](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/story-distinguish-confirmed-story-closure-from-pending-recovery.md)
- [Epic ticket index, entry 4](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/tickets.toml)
- [Initiative requirements R34 and R35](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
- [Epic constraints C2 and C3](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md)
- [Solution design, AD-13 and qualification cases](../../../_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md)
- [Receipt and migration rules](../../specs/change-completion/spec.md)
- [Prerequisite completion](../../specs/story-dependencies/spec.md)
