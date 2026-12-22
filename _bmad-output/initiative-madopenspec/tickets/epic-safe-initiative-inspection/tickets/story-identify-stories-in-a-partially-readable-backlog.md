---
id: 2
type: story
title: "Identify stories in a partially readable backlog"
parent: epic-safe-initiative-inspection
covers: [R27, R32, R33, R34, R35]
invariants: [C2]
context: [_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, openspec/specs/workflow-status/spec.md, openspec/specs/story-dependencies/spec.md]
after: [1]
refined: true
hitl: false
risk: high
---

# Identify stories in a partially readable backlog

## Description

From the selected index the client gets ordered, scoped epic and story identities, sources, raw plan states and declared prerequisites for progress and readiness checks. The report retains verified facts when a record is damaged.

## Requirements

- **R27** — The report shall order epics and stories by numeric ID within the saved initiative.
- **R33** — The report shall identify each story by initiative path, epic ID, epic slug, entry ID and story ID.
- **R33** — The report shall retain verified titles, source paths and raw BMAD states.
- **R33** — WHEN only an entry exists, inspect shall report `planned`.
- **R33** — WHEN a matching leaf exists without a plan, inspect shall report `backlog`.
- **R33** — IF a plan is ambiguous or unreadable, THEN inspect shall withhold the unverified status.
- **R34** — The report shall resolve structured prerequisites and inherited epic gates within the selected initiative.
- **R35** — IF prerequisite declarations conflict after resolution, THEN inspect shall return null for the affected list.
- **R35** — IF a ticket source changes during inspection, THEN inspect shall invalidate its conclusions with `SOURCE_CHANGED`.
- **R32** — IF localized damage leaves identifiable stories, THEN inspect shall return `partial` with exit 1.
- **R32** — IF damage leaves no identifiable story, THEN inspect shall return `unavailable` with exit 1.

## Invariants & Boundaries

C2 — Integrity. Resolve declarations here. Story 4.5 evaluates readiness using closure evidence.

## Verification

| Requirement | Input | Expected result | Check |
| --- | --- | --- | --- |
| R27, R33 | Two initiatives reuse 1.1 and 1.2, one epic has no folder | Only saved identities in numeric order. The missing folder cannot prove epic completion. | Compare keys, titles, sources and epic membership. |
| R33, R35 | Bare entry, leaf only, in-review, built, unreadable or duplicate plan | Planned, backlog, both raw statuses and unknown for disputed facts. No plan is created. | Compare trusted Method 7.2.1 copies and hand-checked damaged fixtures. |
| R34, R35 | Sibling IDs, filenames, cross-epic references, inherited gates, equivalent and conflicting declarations | Equivalent targets agree. Verified absence yields []. Uncertain lists yield null. Text and index order add no edges. | Compare resolved lists with pinned Method on trusted copies. |
| R32, R35 | Replace a plan or insert an absent plan before recheck, then corrupt the entire index | Surviving identities yield partial with scoped issues. Loss of all identities yields unavailable. | Compare successive isolated runs and unchanged independent rows. |

Verify: Inspect two initiatives with shared IDs. Damage one selected plan, then the index, and compare the surviving rows and issue codes.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md, Requirements and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, AD-12 and AD-13, Rollout and risks
- specification — openspec/specs/workflow-status/spec.md, Inspect BMAD 7 tickets without writing plans
- specification — openspec/specs/story-dependencies/spec.md, Resolve structured BMAD 7 prerequisites

## Notes

- Risk is high because reused IDs can redirect progress to another initiative. Swap the two initiatives’ titles while retaining their IDs and verify the saved source paths still determine identity.
