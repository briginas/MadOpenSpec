# Proposal

## Why

Project owners need to move to BMAD 7 without losing work in progress, breaking archive verification or changing which stories can start. They need a way to inspect the proposed mapping and recover from an interruption.

## What Changes

- Preview the connected backlog and record a verified baseline on request. The owner uses BMAD to convert the documents.
- Preview actual matches in one local BMAD 7 initiative. Require exact sprint keys, matching sources, equivalent statuses and unchanged dependencies.
- Switch the connection and existing links explicitly. Preserve active work and archive evidence. Support recovery on either side of the switch.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `toolchain-setup` keeps migration separate from routine maintenance.
- `project-integration` coordinates previews, mapping, publication and recovery.
- `story-dependencies` checks that the converted graph preserves implementation decisions.
- `change-completion` verifies original markers and receipts alongside the current ticket.

## Impact

Extend the CLI, connection and registry handling, evidence checks, usage guide and isolated tests. Leave document conversion to [BMAD Method 7.2.1](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmod-method/migration-1.toml). Story 1.6 owns the fresh installation default and release checks.

## Sources

- [Story 1.5](../../../_bmad-output/planning-artifacts/epics.md)
- [FR5](../../../_bmad-output/planning-artifacts/epics.md)
- [FR-102](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [FR-104](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [FR-107](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [NFR-2](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [NFR-3](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [AD-2](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-3](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-4](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-5](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-6](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [Stable story IDs and link registry](../../specs/project-integration/spec.md)
- [Verify BMAD 7 completion from current sources](../../specs/story-dependencies/spec.md)
- [Resume BMAD 7 completion from a verified receipt](../../specs/change-completion/spec.md)
