---
id: 2
type: story
title: "Prepare the MadOpenSpec 0.8.1 candidate"
parent: epic-installable-inspection
covers: [R1, R19, R27, R30, R31, R33, R34, R36, R37]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, openspec/specs/cli-distribution/spec.md, openspec/specs/project-integration/spec.md, openspec/specs/agent-workflow/spec.md]
after: [1]
refined: true
hitl: false
risk: high
---

# Prepare the MadOpenSpec 0.8.1 candidate

## Description

Maintainers can verify an installable 0.8.1 candidate with the ordinary chat skill fixes, explicit project updates, and release-specific read-only inspection.

## Requirements

- **R1** — The installed candidate CLI shall report version 0.8.1.
- **R1** — The candidate shall include the four managed skills that request explicit decisions in ordinary chat.
- **R19** — Candidate verification shall use one identified archive on both macOS and Ubuntu.
- **R27** — On the qualified Mac configuration, candidate inspection shall report the saved initiative for a project explicitly pinned to 0.8.1.
- **R30** — Candidate inspection shall leave the selected project unchanged.
- **R31** — IF a Mac project pin is missing or unlisted, THEN candidate inspection shall return `VERSION_MISMATCH` with exit 1 and no rows.
- **R31** — On Ubuntu, candidate inspection shall return `UNSUPPORTED_PLATFORM` before starting a reader.
- **R31** — When candidate inspection refuses a host or project pin, the report shall be `unavailable` with exit 1 and no rows.
- **R33** — Candidate inspection shall report the same verified ticket identities as trusted ordinary status.
- **R34** — Candidate inspection shall match trusted task progress, blocker and closure evidence.
- **R36** — Explicit update shall preserve native and migrated BMAD 7 project history from 0.8.0 and each previously supported source release.
- **R36** — A repeated successful update shall report zero writes.
- **R37** — The packaged English guide shall document the explicit update and inspection requirements for 0.8.1.

## Invariants & Boundaries

- C1 — Keep workflow upgrades separate from the inspection compatibility list.
- C2 — Qualify the exact candidate archive before approval for distribution.
- C3 — Preserve recovery evidence during upgrade and inspection.
- Candidate preparation covers local builds, isolated installations and verification evidence. Publication, tags, pushes and activation of a public installation are outside scope.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R1, R37 | Candidate manifest, lockfile, installed CLI, skills, guide and changelog | Version and pins agree. The candidate includes the four updated skills. Instructions cover explicit update and qualified inspection. | Compare package metadata, packaged files and installed version. |
| R36 | Released native and migrated fixtures, including 0.8.0 | Preview changes nothing. Apply preserves languages, links, history and recovery evidence. Repeat reports zero writes. Local edits still stop update before writes. | Run compatibility tests and compare project manifests. |
| R27, R30, R33, R34 | Installed candidate on the qualification Mac, with explicitly updated native and migrated references | The report matches trusted identities, progress, blockers and closures. Project manifests stay unchanged. | Run installed parity and safety checks. |
| R19, R31 | Same archive on Ubuntu and Mac fixtures with unlisted or missing pins | Ordinary BMAD 7 profiles pass. Ubuntu returns `UNSUPPORTED_PLATFORM`. Unlisted and missing Mac pins return `VERSION_MISMATCH`. | Run installed package checks and record archive and reader identity. |

Verify: Install one candidate on the qualification Mac and Ubuntu. Update isolated native and migrated projects, verify the inspection and refusal results, and record the archive evidence.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/epic-installable-inspection.md, Requirements and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, Rollout and risks
- specification — openspec/specs/cli-distribution/spec.md, Gate inspection enablement on the installed package and Document and verify the external inspection client
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version and Qualify inspection pins independently of workflow versions
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat

## Notes

- Decision: 2026-12-30 — Prepare one 0.8.1 candidate under the existing inspection distribution epic. The published 0.8.0 package supplies the baseline for the installed update parity checks.
- Risk is high because a stale inspection pin can reject every updated project. Check that the release builder refuses a package version without a matching explicit inspection pin.
