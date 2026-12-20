---
type: epic
title: BMAD 7 only
parent: initiative-madopenspec
covers: ["R14", "R15", "R16", "R17", "R18", "R19", "R20"]
sources: ["_bmad-output/initiative-madopenspec/initiative-madopenspec.md"]
companions: ["_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md", "_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md"]
after: []
refined: true
status: done
risk: high
---

# BMAD 7 only

## Description

MadOpenSpec 0.6.0 retires the second toolchain. A maintainer can tell whether a project can upgrade immediately or needs the [0.5.1 migration procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project).

## Outcome

Teams can take a BMAD 7 ticket through verified closure after a fresh install or an upgrade without losing the audit trail of earlier work.

## Requirements

- R14: IF a project uses BMAD 6, THEN MadOpenSpec shall refuse project operations with migration guidance for MadOpenSpec 0.5.1.
- R15: IF a BMAD migration remains pending, THEN MadOpenSpec shall block writes and positive readiness decisions until recovery with the originating CLI.
- R16: WHEN upgrading a BMAD 7 project from 0.5.0 or 0.5.1, MadOpenSpec shall preserve verifiable ownership of active and closed changes.
- R17: MadOpenSpec shall use local BMAD 7.2.1 tickets exclusively for connection, inspection, readiness, change creation and completion.
- R18: MadOpenSpec shall install only BMAD 7.2.1 with the selected Codex profile and language settings.
- R19: The release pipeline shall verify the packaged BMAD 7 workflow without installing or exercising BMAD 6.
- R20: The usage guide shall direct BMAD 6 maintainers through MadOpenSpec 0.5.1 before upgrading to 0.6.0.

## Constraints

- C1 — Explicit version checks and recovery instructions.
- C2 — Verified ownership, local paths and read-only inspection.
- C3 — Archive once and resume only from verified evidence.

## Story Coverage Matrix

| Story | User outcome | Requirements | Constraints |
| --- | --- | --- | --- |
| [2.1](tickets/story-upgrade-projects-without-losing-migration-evidence.md) | Choose the correct upgrade path and keep existing links | R14, R15, R16, R20 | C1, C2, C3 |
| [2.2](tickets/story-complete-stories-through-bmad-7-tickets-only.md) | Connect and close a local ticket without a document adapter | R16, R17 | C1, C2, C3 |
| [2.3](tickets/story-install-and-verify-the-bmad-7-package.md) | Install the tested BMAD 7 package | R14, R18, R19, R20 | C1, C2, C3 |

## Done when

- A maintainer following the packaged guide can distinguish a new migration, an interrupted one and a completed one. Legacy fixtures have identical file snapshots after refusal.
- A copy of the migrated repository retains the six original archive receipts after update. A separate active fixture closes once and keeps its edits.
- The installed tarball completes a local ticket through OpenSpec. Its resolved dependencies contain no BMAD 6 installation.
- Current skills, help, guide, tests and accepted specifications agree on supported operations. Historical archives remain intact.

## Boundaries

Keep the 7.2.1 repository store and OpenSpec 2.1.1. Exclude external trackers, automatic conversion, new registry formats, changes to 0.5.1 and publication of a release.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements R14–R20 and Constraints
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-8 through AD-10
- verification — _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md, OpenSpec coverage and checks

## Notes

- Decision: 2026-12-19 — The maintainer chose 0.5.1 for new migrations. Recovery of an existing journal stays with its originating CLI.
- Decision: 2026-12-19 — Implement 2.1 before 2.2 because removal of the adapter depends on retiring its migration consumer and preserving evidence tests.
- Decision: 2026-12-19 — Implement 2.3 after 2.2 because the installed package must exercise the final ticket workflow and its replacement fixtures.
