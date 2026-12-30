---
type: epic
title: Rework after task completion
parent: initiative-madopenspec
covers: [R5, R6, R7, R26, R38, R39, R40, R41, R42, R43, R44, R45, R46, R47]
sources: [_bmad-output/initiative-madopenspec/initiative-madopenspec.md]
companions: [_bmad-output/initiative-madopenspec/brief-rework-after-all-done/brief-rework-after-all-done.md, _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md]
after: []
refined: true
status: done
risk: medium
---

# Rework after task completion

## Description

OpenSpec reports `all_done` even when a completed task fails its acceptance criterion. A developer can describe the defect in a normal apply request.

## Outcome

The developer can verify a repair in the same active change and decide separately whether to close it.

## Requirements

- R5: IF the agreed outcome changes, THEN Codex shall obtain renewed approval through prepare for the same change.
- R6: Before each resume, apply shall verify ownership of the active change.
- R6: Before editing code or checkboxes, apply shall verify approval of the current plan.
- R6: Before editing code or checkboxes, apply shall require a fresh successful readiness check for the selected story.
- R7: Codex shall invoke close only after a separate explicit closure decision.
- R26: The managed update shall preserve local skill edits.
- R38: In ordinary chat, Codex shall present choices in plain text.
- R39: WHEN asking for clarification, Codex shall wait for the next user message before acting.
- R40: IF a check fails without a repair request, THEN apply shall leave completed tasks checked.
- R41: WHEN a requested repair after `all_done` maps to one task under an unchanged criterion, apply shall reopen only that task.
- R42: IF the criterion or task match is unclear, THEN apply shall ask for clarification before editing.
- R43: WHEN OpenSpec confirms the reopened task as the sole pending task, apply shall resume the same linked change through upstream apply.
- R44: WHEN reporting a repair, apply shall include the result of checking the original failure against the approved criterion.
- R45: WHERE independent review applies, apply shall withhold the closure offer until a passing recheck followed by explicit user acceptance.
- R46: WHEN the user returns work for repair, apply shall cancel the previous closure offer.
- R47: WHEN the repair meets all closure offer conditions, apply shall offer closure once for that repair.

## Constraints

- C1 — Preserve tool versions and managed skill updates.
- C2 — Protect unrelated marks, local edits, the selected link and BMAD records.
- C3 — Keep archive verification and recovery with the CLI.

## Story Coverage Matrix

| Story | Journey | Requirements | Constraints |
| --- | --- | --- | --- |
| 7.1 | Repair an approved change in chat or through a client | R5, R6, R7, R26, R38–R47 | C1, C2, C3 |

## Done when

- Reproduce the OpenSpec 2.1.1 transition from all tasks checked to one pending and back in an isolated project.
- Verify that failed prerequisites and ambiguous matches leave the checklist and code unchanged.
- Walk through ordinary chat and independent review. Confirm that a repeated report cannot substitute for a passing check or trigger close.
- Verify consistent shipped and installed guidance, including an update from the original 0.8.1 skill and a local edit conflict.

## Boundaries

Keep task selection in OpenSpec under Codex control. Reuse existing approval, readiness and chat rules. Exclude a separate return permission, feedback tracking, Dashboard integration, new CLI behavior, upstream edits and release work.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements and Boundaries
- brief — _bmad-output/initiative-madopenspec/brief-rework-after-all-done/brief-rework-after-all-done.md, Solution and Success criteria
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1 through AD-4 and AD-9
- specification — openspec/specs/agent-workflow/spec.md, Single implementation workflow and Select the next workflow step in chat

## Notes

- Decision: 2026-12-30 — Keep both review paths in one story because they use the same task and apply workflow. No unfinished story gates this change.
- Risk is medium because a wrong task selection can disturb completed work or prompt premature closure.
