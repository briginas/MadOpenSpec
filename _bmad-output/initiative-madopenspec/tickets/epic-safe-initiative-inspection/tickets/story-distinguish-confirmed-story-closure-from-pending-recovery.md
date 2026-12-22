---
id: 4
type: story
title: "Distinguish confirmed story closure from pending recovery"
parent: epic-safe-initiative-inspection
covers: [R34, R35]
invariants: [C2, C3]
context: [_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, openspec/specs/change-completion/spec.md, openspec/specs/story-dependencies/spec.md]
after: [3]
refined: true
hitl: false
risk: high
---

# Distinguish confirmed story closure from pending recovery

## Description

Using verified ownership the client can see which stories are closed, open or uncertain before relying on them as prerequisites.

## Requirements

- **R34** — WHEN an unambiguously unlinked ticket is done, inspect shall report closed story completion with null tasks.
- **R34** — WHEN verified work remains unfinished, inspect shall report open story completion.
- **R34** — WHEN a done plan matches a verified closed change, inspect shall report closed completion with verified counts.
- **R34** — WHEN a verified archive awaits a plan or registry update, inspect shall report open closure with `attention`.
- **R34** — WHEN archiving or recovery remains unresolved, inspect shall report `attention` for the verified phase.
- **R35** — IF archive evidence conflicts with recorded completion, THEN inspect shall report unknown closure.
- **R35** — IF ownership is uncertain or the plan contradicts the change phase, THEN inspect shall report unknown closure.
- **R35** — IF counts cannot be verified, THEN inspect shall return null tasks.
- **R35** — IF archive evidence changes during inspection, THEN inspect shall invalidate affected conclusions with `SOURCE_CHANGED`.
- **R35** — The report shall retain independently verified progress when closure remains uncertain.

## Invariants & Boundaries

C2 — Integrity, C3 — Recovery. Closure describes the story. The report never writes a plan, repairs a receipt or repeats an archive.

## Verification

| Requirement | Input | Expected result | Check |
| --- | --- | --- | --- |
| R34 | Verified unlinked done, built, in-review and active tasks-complete | Only the first is closed. Its task counts are null. | Compare closure independently of lifecycle. |
| R35 | Readable done plan with disputed ownership or an active link | The raw done status survives. Closure is unknown with a diagnostic even if every active task is checked. | Compare ownership, phase and closure separately. |
| R34, R35 | Native and migrated done plans with a closed phase | Closed requires exclusive archive ownership, matching marker, exact hashes, synchronization evidence and matching nonempty completed counts. | Compare with trusted reference closures and original migration anchors. |
| R34, R35 | Later main edits after closure, then a pending archive with changed main hashes | The completed closure survives. The pending case loses verification. Legacy receipt exceptions apply only to eligible closed archives. | Compare closed and pending fixtures. |
| R34 | Verified archive awaiting completion | Open, attention, verified counts and partial with exit 1. Dependents remain blocked in 4.5. | Compare before and after manifests. |
| R35 | Corrupt receipt, substituted archive or uncertain recovery | No positive completion. Preserve verified identity and status. Discard unverified counts. | Change evidence before the final observation and check scoped issues. |

Verify: Compare a verified unlinked completion, native and migrated closures, a pending archive and a changed receipt.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md, Requirements and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, AD-13, Rollout and risks
- specification — openspec/specs/change-completion/spec.md, Resume BMAD 7 completion from a verified receipt
- specification — openspec/specs/story-dependencies/spec.md, Prerequisite completion

## Notes

- Risk is high because false closure can release dependent work. Replay a migrated fixture with a valid current ticket but the original marker from another change.
