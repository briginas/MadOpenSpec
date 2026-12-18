# Proposal

## Why

Developers need to see which stories in an existing BMAD 7 initiative can start. Ticket numbers can repeat across initiatives, and BMAD may list work as ready while a prerequisite still awaits closure.

## What Changes

- Connect one existing BMAD 7.2.1 repository initiative. Offer `connect --initiative <path>` when selection is ambiguous.
- Show a ticket's source and current state even when it has no build plan.
- Trace structured prerequisites across epics and verify completion from BMAD and OpenSpec evidence.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-integration`: Validate the local store and scope story identity to the selected initiative.
- `workflow-status`: Report ticket and plan evidence without writing files.
- `story-dependencies`: Resolve ticket and epic prerequisites and explain why a story cannot start.

## Impact

Story 1.2 extends `connect`, `status`, `dependencies extract` and `change check`. Only connection persists configuration. Existing BMAD 6 projects keep their commands, data and installation defaults. Story 1.3 owns BMAD 7 change creation and completion. Installation, migration and release defaults follow in stories 1.4–1.6.

## Sources

- [Story 1.2](../../../_bmad-output/planning-artifacts/epics.md)
- [FR2](../../../_bmad-output/planning-artifacts/epics.md)
- [FR-104](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [NFR-2](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [AD-4](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [BMAD 6 adapter compatibility](../../specs/project-integration/spec.md)
- [Current story status](../../specs/workflow-status/spec.md)
- [Prerequisite completion](../../specs/story-dependencies/spec.md)
