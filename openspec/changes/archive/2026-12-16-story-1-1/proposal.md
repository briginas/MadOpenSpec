# Proposal

## Why

BMAD 6 document rules are spread across dependency checks, status and change management. A shared adapter keeps these rules together so future formats can reuse the same readiness and archive checks.

## What Changes

- Expose story identity, source evidence, dependencies, statuses and completion through one adapter.
- Preserve the BMAD 6.12.4 command and storage contracts across this change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-integration`: Add the compatibility guarantee for existing BMAD 6 projects.

## Impact

Story 1.1 affects connection, status, dependency inspection, preparation and closure inside the CLI. Existing commands, version pins, installation defaults and project files remain compatible. BMAD 7 support and migration are deferred.

## Sources

- [Story 1.1](../../../_bmad-output/planning-artifacts/epics.md)
- [FR1](../../../_bmad-output/planning-artifacts/epics.md)
- [NFR-2](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [AD-6](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [Stable story IDs and link registry](../../specs/project-integration/spec.md)
- [Current story status](../../specs/workflow-status/spec.md)
- [Prerequisite completion](../../specs/story-dependencies/spec.md)
- [Prevent duplicate changes and regeneration](../../specs/story-change-preparation/spec.md)
- [Resume incomplete close operations](../../specs/change-completion/spec.md)
