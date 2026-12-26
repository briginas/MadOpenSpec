---
id: 1
type: story
title: "Install MadOpenSpec 0.8.0 with inspection"
parent: epic-installable-inspection
covers: [R1, R19, R27, R28, R29, R30, R31, R32, R33, R34, R35, R36, R37]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, openspec/specs/cli-distribution/spec.md, openspec/specs/project-integration/spec.md]
after: ['2.3', '3.1', '4.5']
refined: true
hitl: true
risk: high
---

# Install MadOpenSpec 0.8.0 with inspection

## Description

A maintainer approves one verified 0.8.0 package for npm. A developer installs it and inspects a project upgraded from 0.7.1.

## Requirements

- **R1** — The active profile shall resolve the public CLI at version 0.8.0.
- **R19** — The release workflow shall check both BMAD 7 profiles on the exact candidate archive.
- **R19** — IF the tag, archive, installed checks or maintainer approval fails verification, THEN the workflow shall stop before npm publication.
- **R19** — The workflow shall publish only the approved archive without rebuilding it.
- **R19** — IF registry integrity differs from the checked SHA-512 digest, THEN the workflow shall withhold the GitHub release.
- **R27** — On the approved Mac configuration the installed inspector shall report the saved initiative for project version 0.8.0.
- **R28** — The CLI shall launch only the verified packaged reader from a trusted external installation.
- **R29** — The reader shall confine every lookup to the selected root.
- **R30** — Inspection shall preserve the fixture manifest on every outcome.
- **R31** — IF the platform or project version lacks approval, THEN inspection shall return unavailable without fallback.
- **R32** — The installed CLI shall preserve all four availability outcomes with their documented exits.
- **R33** — The report shall retain the verified ticket identities after upgrade.
- **R34** — The report shall match trusted progress, closure and blocker evidence.
- **R35** — IF evidence changes during inspection, THEN the report shall withhold affected readiness conclusions.
- **R36** — Explicit update from 0.7.1 shall preserve native and migrated project history.
- **R36** — Ordinary commands shall retain their version policy on every platform.
- **R37** — The packaged English guide shall describe supported versions, trusted launch, limits, outcomes and recovery.

## Invariants & Boundaries

C1 — Compatibility, C2 — Archive integrity, C3 — Recovery. Keep Dashboard and the private trial untouched.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R1, R19 | Matching tag, approved archive, green CI | npm SHA-512 matches before GitHub release. Active profile reports 0.8.0. | Compare digests and run the installed CLI. |
| R19 | Wrong tag, changed bytes, missing approval, failed checks or registry mismatch | Stop before the affected publication step. | Exercise refusal without publishing test versions. |
| R19, R36 | Planning and full installs, BMAD 6 evidence, pending migration | Both BMAD 7 profiles work. Legacy refusal and recovery remain intact. | Run installed package checks. |
| R27, R33, R34, R36 | Native and migrated 0.7.1 copies | Preview writes nothing. Update retains languages, links, receipts, progress and blockers. Repeat writes nothing. | Compare trusted results with 0.8.0 inspection. |
| R28, R29, R30, R35 | Substitutions, interrupted reads and exhausted budgets | No escape, write, target execution, false readiness or truncated success. | Audit installed processes and manifests. |
| R31, R32, R37 | Same archive on Mac and Ubuntu, missing and unlisted pins | All four documented outcomes. Ubuntu reports UNSUPPORTED_PLATFORM. Unsupported pins report VERSION_MISMATCH. Both refusals exit 1 without rows. | Follow the packaged guide and decode the responses. |

Verify: Compare the approved tarball to npm, install it in the active profile and inspect an upgraded copy on the qualified Mac. Check Ubuntu refusal.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/epic-installable-inspection.md, Requirements and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, Rollout and risks
- specification — openspec/specs/cli-distribution/spec.md, Tagged CLI releases and Gate inspection enablement on the installed package
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version and Qualify inspection pins independently of workflow versions

## Notes

- Risk is high because npm distribution exposes the native reader to every installer. Independently compare the reader digest and mode after global installation.
- Before tagging, the maintainer reviews provenance, supported platforms, resource limits and the 0.8.0 pin with the consumer and approves the exact release archive.
