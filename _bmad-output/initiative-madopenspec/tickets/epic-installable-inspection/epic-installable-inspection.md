---
type: epic
title: Installable initiative inspection
parent: initiative-madopenspec
covers: [R1, R19, R27, R28, R29, R30, R31, R32, R33, R34, R35, R36, R37]
sources: [_bmad-output/initiative-madopenspec/initiative-madopenspec.md]
companions: [_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md]
after: []
refined: true
status: done
risk: high
---

# Installable initiative inspection

## Description

The private trial requires a separate installation. The public CLI must let a maintainer upgrade a connected repository and inspect it with the same version.

## Outcome

A maintainer installs MadOpenSpec 0.8.0 from npm and obtains a verified report for an updated 0.8.0 project on the qualified Mac configuration.

## Requirements

- R1: A maintainer shall be able to install the published CLI with compatible local settings.
- R19: The release pipeline shall verify the packaged BMAD 7 workflow without installing or exercising BMAD 6.
- R27: WHEN an external client requests inspection, MadOpenSpec shall return versioned JSON for the saved local initiative only.
- R28: MadOpenSpec shall use only code and dependencies from trusted installations outside the inspected project.
- R29: MadOpenSpec shall confine project reads to the supplied root even when path components are replaced with links.
- R30: MadOpenSpec shall leave the inspected project unchanged on every inspection outcome.
- R31: IF inspection fails, THEN MadOpenSpec shall report diagnostics without falling back to ordinary status or discovery.
- R32: MadOpenSpec shall distinguish complete, disconnected, partial and unavailable inspection results.
- R33: MadOpenSpec shall retain each identifiable story’s initiative, epic, entry and story identifiers, title, source and BMAD status.
- R34: MadOpenSpec shall report change ownership, task counts, dependency readiness, blockers, workflow state, closure and diagnostics for each story.
- R35: IF evidence is incomplete or conflicting, THEN MadOpenSpec shall preserve verified fields and mark affected conclusions unknown or invalid.
- R36: MadOpenSpec shall preserve existing command behavior, output formats, exit codes and project records.
- R37: The packaged guide shall document the trusted invocation, supported environments, result contract and error handling for external clients.

## Constraints

- C1 — Keep workflow upgrades separate from the inspection compatibility list.
- C2 — Publish only the approved bytes from the matching tag after all checks pass.
- C3 — Preserve recovery evidence during upgrade and inspection.

## Story Coverage Matrix

| Story | Journey | Requirements | Constraints |
| --- | --- | --- | --- |
| 5.1 | Install, upgrade and inspect with one release | R1, R19, R27–R37 | C1–C3 |

## Done when

- Verify an installed 0.8.0 archive on the qualified Mac and Ubuntu. Reject unapproved combinations without fallback.
- Verify upgrades from 0.7.1 on native and migrated copies, including repeated updates and unchanged history.
- Match the approved archive to npm integrity before the GitHub release. Install from npm in the active profile and inspect a disposable updated copy.

## Boundaries

- Epic 2 supplies package checks, epic 3 the English interface and epic 4 the inspection contract. Public distribution belongs here.
- Exclude Dashboard work, other native readers, automatic project updates and changes to report schema 1.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, Rollout and risks
- specification — openspec/specs/cli-distribution/spec.md, Tagged CLI releases and Gate inspection enablement on the installed package
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version

## Notes

- Decision: 2026-12-26 — The maintainer requested one 0.8.0 story after the package, English interface and local trial. Dashboard will upgrade separately.
