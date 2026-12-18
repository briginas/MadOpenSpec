# Proposal

## Why

New users should be able to plan a local BMAD 7 story with ordinary setup. Existing teams need to retain their selected version until they choose to migrate.

## What Changes

- **BREAKING** Fresh installations default to BMAD 7.2.1 planning. Scripts that expect a new BMAD 6 installation must pass `--bmad-version 6.12.4`.
- Keep compatible project selections and refuse conflicting requests before writes.
- Exercise the candidate npm archive with both versions before publication.
- Update the first story walkthrough and explain how to verify the selection and recover an interrupted migration.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `toolchain-setup` defines the new default and preserves explicit version and profile choices.
- `cli-distribution` requires both workflows to pass against the package users receive.

## Impact

The change affects setup, CLI help, tests, release checks, README and the packaged usage guide. A fresh default install now needs the BMAD 7 prerequisites and network access to the pinned modules. Connection, migration, approval and publication procedures stay unchanged.

## Sources

- [Story 1.6](../../../_bmad-output/planning-artifacts/epics.md)
- [FR6](../../../_bmad-output/planning-artifacts/epics.md)
- [FR-101](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [FR-106](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [NFR-3](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [AD-1](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-2](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-7](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [Keep connected BMAD 6 projects on their selected version](../../specs/toolchain-setup/spec.md)
- [Tagged CLI releases](../../specs/cli-distribution/spec.md)
