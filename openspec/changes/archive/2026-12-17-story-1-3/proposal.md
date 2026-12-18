# Proposal

## Why

Developers can inspect a BMAD 7 ticket today, but cannot link it to a change or record completion through MadOpenSpec. A failed or repeated close must leave the ticket consistent with the accepted specifications.

## What Changes

- Prepare one change from the selected local ticket and preserve refinements across retries.
- Require review, approval and a fresh readiness check before starting or resuming work.
- After OpenSpec confirms synchronization and archiving, update only the selected plan. Create a minimal plan if absent.
- Recover pending writes from the verified receipt without applying the delta twice.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `story-change-preparation`: Link a change to the selected ticket and its requirement sources.
- `agent-workflow`: Use ticket evidence during review and recheck readiness before every implementation attempt.
- `change-completion`: Record completion in the selected plan after verifying the archive and recover interrupted writes.

## Impact

Extend the CLI creation and completion paths, the BMAD adapter, packaged skills and usage guide. Reuse the connected initiative and the existing registry, task tracking and recovery phases. Preserve BMAD 6 behavior. Installation, migration, default selection and external trackers are outside story 1.3.

## Sources

- [Story 1.3](../../../_bmad-output/planning-artifacts/epics.md)
- [FR3](../../../_bmad-output/planning-artifacts/epics.md)
- [FR-105](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [FR-106](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [FR-107](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [NFR-2](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [NFR-3](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [AD-1](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-3](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-5](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-6](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [Stable story IDs and link registry](../../specs/project-integration/spec.md)
- [Verify BMAD 7 completion from current sources](../../specs/story-dependencies/spec.md)
