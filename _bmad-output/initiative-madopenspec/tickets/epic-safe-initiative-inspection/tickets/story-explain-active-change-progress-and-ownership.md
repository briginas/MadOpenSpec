---
id: 3
type: story
title: "Explain active change progress and ownership"
parent: epic-safe-initiative-inspection
covers: [R34, R35]
invariants: [C2, C3]
context: [_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, openspec/specs/project-integration/spec.md, openspec/specs/workflow-status/spec.md, openspec/specs/change-completion/spec.md]
after: [2]
refined: true
hitl: false
risk: high
---

# Explain active change progress and ownership

## Description

For each scoped ticket the client can distinguish verified links, absent links and unknown ownership, and see trusted progress independently of readiness. Verified ownership is the basis for checking archives.

## Requirements

- **R34** — WHEN ownership is verified, inspect shall report the matching change ID, phase and applicable archive path.
- **R34** — WHEN absence of a link is verified, inspect shall derive workflow state from the raw ticket status.
- **R34** — IF no link, orphan or migration claim exists, THEN inspect shall report `unlinked`.
- **R35** — IF the registry is corrupt, THEN inspect shall report unknown ownership for every story.
- **R35** — IF a link conflicts with its ticket or marker, THEN inspect shall withhold the disputed change fields.
- **R35** — IF only the registry names a story, THEN inspect shall report the discrepancy without inventing a ticket.
- **R34** — WHEN an active checklist is verified, inspect shall report total, completed and remaining task counts.
- **R34** — WHEN a consistent open story has all active tasks checked, inspect shall report `tasks-complete` with open closure.
- **R34** — WHEN creation is pending, inspect shall report `attention` for the verified change.
- **R35** — IF the checklist is missing or unsafe, THEN inspect shall return null task counts.
- **R35** — IF the parsed checklist is empty, THEN inspect shall report zero counts with `EMPTY_TASKS`.
- **R35** — IF evidence changes during inspection, THEN inspect shall invalidate affected fields with `SOURCE_CHANGED`.

## Invariants & Boundaries

C2 — Integrity, C3 — Recovery. Read active progress without invoking OpenSpec in the project or resuming creation.

## Verification

| Requirement | Input | Expected result | Check |
| --- | --- | --- | --- |
| R34 | Selected 1.1 owns story-1-1 with one of three tasks complete | Linked, active, in-progress, open. Counts are 3 total, 1 completed and 2 remaining. | Compare JSON with the verified checklist. |
| R34 | Verified unlinked tickets in planned, backlog, built, in-review and done states | The first two report not-started, the next two in-progress and the last done. Raw statuses survive. | Compare workflowState with status on trusted copies. |
| R34, R35 | No registry with and without orphaned changes, duplicate ownership, broken registry | Only proven absence yields unlinked. Unknown ownership preserves independent ticket facts. | Compare active and archive listings, migration claims and issues. |
| R34, R35 | Native or migrated marker, conflicting input hash, mismatched source or legacy key | Only verified matches expose change fields. An unrelated registry ID adds no row. | Check scoped identity and original migration evidence separately. |
| R34, R35 | Zero checked, all checked, empty, missing and replaced checklists | Prepared for an unstarted story, tasks-complete, zero with issue, null and SOURCE_CHANGED respectively. No active list proves closure. | Compare lifecycle and counts across runs. |

Verify: Compare a verified active link with missing tasks, an empty checklist and a corrupt registry. Check progress independently of readiness.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md, Requirements and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, AD-13, Rollout and risks
- specification — openspec/specs/project-integration/spec.md, Stable story IDs and link registry
- specification — openspec/specs/workflow-status/spec.md, Deterministic story states
- specification — openspec/specs/change-completion/spec.md, Verify migrated links against original change evidence

## Notes

- Risk is high because a wrong link attributes progress to another story. Rename a linked story without changing its identity and verify that ownership remains stable.
