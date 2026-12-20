# Proposal

## Why

A switch to BMAD 7 must keep historical changes verifiable and avoid overwriting interrupted conversions. Separate recovery by the original CLI from routine upgrades.

## What Changes

BREAKING CHANGE — Retire migrate and refuse BMAD 6 operations. Preserve unfinished transitions for recovery and upgrade verified BMAD 7 connections from 0.5.0 or 0.5.1.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-integration`: Update existing requirements.
- `story-dependencies`: Update existing requirements.
- `change-completion`: Update existing requirements.
- `toolchain-setup`: Update existing requirements.
- `cli-distribution`: Update existing requirements.

## Impact

Project checks, update, locking, migration evidence, smoke tests and upgrade documentation change together. Existing registry and connection schemas stay intact.

## Sources

- [Story 2.1](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/tickets/tickets.toml)
- [R14](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/epic-bmad-7-only.md)
- [R15](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/epic-bmad-7-only.md)
- [R16](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/epic-bmad-7-only.md)
- [R20](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/epic-bmad-7-only.md)
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md)
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/tickets/story-upgrade-projects-without-losing-migration-evidence.md)
