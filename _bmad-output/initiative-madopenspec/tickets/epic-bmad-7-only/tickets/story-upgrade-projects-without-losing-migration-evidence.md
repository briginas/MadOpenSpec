---
id: 1
type: story
title: "Upgrade projects without losing migration evidence"
parent: epic-bmad-7-only
covers: [R14, R15, R16, R20]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md]
after: []
refined: true
hitl: false
risk: high
---

# Upgrade projects without losing migration evidence

## Description

A maintainer can recover or migrate with the appropriate 0.5.x CLI and safely update a BMAD 7 project. The upgraded links remain verifiable throughout the ticket workflow.

## Requirements

- R14: IF local metadata identifies BMAD 6, THEN the CLI shall refuse the operation with 0.5.1 migration guidance.
- R14: IF a user requests migration in 0.6.0, THEN the CLI shall reject the command without starting conversion.
- R15: IF a migration journal exists, THEN the CLI shall direct recovery to the originating version.
- R15: IF the journal appears during inspection, THEN the CLI shall withhold a ready result.
- R15: IF a BMAD 6 profile change remains incomplete, THEN setup shall preserve its backup for recovery with the prior CLI.
- R15: IF conversion is incomplete, THEN the CLI shall preserve every project file.
- R16: IF the project pin has no supported update path, THEN the CLI shall stop with version recovery instructions.
- R16: WHEN previewing an eligible update, MadOpenSpec shall list intended writes without modifying files.
- R16: WHEN updating a supported project, MadOpenSpec shall preserve its initiative, settings and existing change evidence.
- R16: IF a managed skill has local edits, THEN the update shall stop before replacing files.
- R16: IF original ownership cannot be verified, THEN MadOpenSpec shall refuse reuse of the affected link.
- R20: The guide shall describe the 0.5.1 migration sequence through verification before the 0.6.0 update.

## Invariants & Boundaries

C1 — Version compatibility. C2 — Ownership and read-only previews. C3 — Recovery without replay. Retain the completed migration evidence needed by story 2.2.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R14 | BMAD 6 connection, installation alone or setup receipt alone | Legacy diagnostic in supported text and JSON modes, no writes or installer runs | Exercise setup, update, connect, status and story operations against separate snapshots |
| R14, R20 | Help, former migration commands, README and usage | No available migration command in 0.6.0. Tagged instructions cover backup, previews, BMAD conversion, finish, verification and recovery | Compare the guide with the tagged procedure and CLI help |
| R15 | Pending journal before or after a connection switch, damaged journal or concurrent start | No mutation or positive readiness, even with a BMAD 7 config | Compare hashes and simulate the journal appearing between reads |
| R15 | Interrupted BMAD 6 profile change | Setup refuses to proceed and preserves the profile backup | Compare backup files and recovery guidance with the backlog journal case |
| C1, R16 | Unsupported CLI pin on a BMAD 7 connection | Explicit version diagnostic, no update or readiness | Check update preview, status and a targeted check |
| R16 | Native and migrated 0.5.0 and 0.5.1 projects, with and without setup receipts | Preview matches update, repeat update lists no changes, edited skills stop replacement | Compare settings, registry, tasks, blockers, archive hashes and timestamps |
| R16 | Missing ownership anchor, replaced original marker, duplicate legacy key or missing receipt | Affected work cannot start or close | Alter one item per fixture and check the affected link |

Verify: Compare refused and pending projects byte for byte, then verify active and closed links after both supported upgrades.

## Notes

High risk of losing historical evidence. Rehearse on an isolated copy of the migrated repository and compare all six original receipts independently of the synthetic fixtures.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/epic-bmad-7-only.md
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-8
- verification — _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md, Upgrade and recovery
