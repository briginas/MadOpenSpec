---
id: 3
type: story
title: "Install and verify the BMAD 7 package"
parent: epic-bmad-7-only
covers: [R14, R18, R19, R20]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md]
after: [2]
refined: true
hitl: false
risk: medium
---

# Install and verify the BMAD 7 package

## Description

A maintainer can install the tested package without BMAD 6 and repeat the ticket journey from 2.2. The packaged guide preserves the migration route from 2.1.

## Requirements

- R18: WHEN fresh setup runs without selections, the CLI shall choose BMAD 7.2.1 planning with both languages set to English.
- R18: WHEN users select full installation, setup shall install both pinned modules with the requested language settings.
- R18: WHEN previewing setup, the CLI shall report effective settings without network access or writes.
- R18: WHEN setup repeats, the CLI shall preserve compatible files, settings and timestamps.
- R18: Setup and update shall attach one effective planning rule to each BMAD 7 planning agent.
- R14: IF setup receives a BMAD 6 selection, THEN setup shall reject it before installation.
- R19: The installed candidate shall resolve a single BMAD Method version at 7.2.1.
- R19: IF the packaged BMAD 7 workflow fails, THEN the release pipeline shall block publication.
- R20: The packaged guide shall identify 0.5.1 as the CLI for starting a BMAD 6 migration.

## Invariants & Boundaries

C1 — Pinned installer and modules. C2 — Safe installation paths and repeatability. C3 — Verified ticket closure in the installed package. The release rehearsal ends before publication.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R14, R18 | Fresh default, explicit 7.2.1, full profile, independent language overrides and rejected 6.12.4 | Preview matches actual supported selections. Rejection starts no installer | Compare text and JSON reports and installer calls in isolated directories |
| R18 | Existing settings, customizations or conflicting skills | Planning guidance reaches PM and PO once. Repeat setup is inert. Conflicts preserve edits | Compare files, timestamps and effective rules after setup and update |
| R19 | Clean install from the candidate tarball | No BMAD 6 dependencies, BMAD 6 profile assets or legacy installer. A local story reaches verified closure | Inspect the resolved tree and packed files, then run the installed CLI |
| R19 | Failing supported smoke scenario | CI fails before publication. Successful verification keeps the same tarball for publication | Inspect workflow dependencies and simulate failure without publishing |
| R20 | Installed help, workflow skills, README, packaged usage guide and release notes | Supported examples use tickets. The migration section points to the pinned 0.5.1 procedure | Review the packed contents against the upgrade paths |

Verify: Install a clean tarball, inspect its dependency tree, compare setup previews with both profiles and complete a ticket.

## Notes

Medium risk of shipping a dependency or setup regression. Verify the packed files and lockfile on a clean consumer installation.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/epic-bmad-7-only.md
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-10
- verification — _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md, Package and release
