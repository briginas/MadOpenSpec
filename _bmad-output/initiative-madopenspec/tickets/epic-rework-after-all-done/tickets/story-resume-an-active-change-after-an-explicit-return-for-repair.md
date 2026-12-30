---
id: 1
type: story
title: "Resume an active change after an explicit return for repair"
parent: epic-rework-after-all-done
covers: [R5, R6, R7, R26, R38, R39, R40, R41, R42, R43, R44, R45, R46, R47]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/brief-rework-after-all-done/brief-rework-after-all-done.md, _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, openspec/specs/agent-workflow/spec.md, openspec/specs/story-dependencies/spec.md, openspec/specs/change-completion/spec.md, openspec/specs/project-integration/spec.md]
after: []
refined: true
hitl: false
risk: medium
---

# Resume an active change after an explicit return for repair

## Description

A developer can describe a defect after all tasks are checked. Codex reopens the matching task and resumes the same change while keeping closure separate.

## Requirements

- R40: IF a check fails without a request to fix the defect, THEN apply shall preserve all task marks.
- R6: Before each resume, apply shall verify the active link against the saved initiative and selected ticket.
- R6: IF current plan approval is missing or unclear, THEN apply shall pause before edits.
- R6: Before editing code or checkboxes or invoking upstream apply, Codex shall require fresh targeted readiness for the exact story.
- R5: IF the acceptance criterion changes, THEN apply shall pause repairs for BMAD review and renewed approval through prepare.
- R42: IF the defect has no unambiguous match, THEN apply shall ask which criterion or task applies before editing.
- R38: In ordinary chat, Codex shall present clarification choices in plain text.
- R39: WHEN asking for clarification, Codex shall end the turn.
- R41: WHEN an unchanged criterion identifies one completed task after `all_done`, apply shall clear only its checkbox for the requested repair.
- R41: IF the task location, description or mark conflicts with the latest instructions, THEN apply shall stop before writing.
- R43: After reopening, apply shall obtain fresh OpenSpec instructions for the same change.
- R43: IF OpenSpec does not report `ready` with exactly the matched task pending, THEN apply shall stop before upstream implementation.
- R43: WHEN the pending task is confirmed, apply shall invoke upstream apply with the verified change ID.
- R44: Codex shall report the original failure check and applicable project check results.
- R44: Codex shall end each task completion report with fresh story progress or its read diagnostic.
- R45: WHERE independent review applies, Codex shall wait for a passing recheck followed by explicit user acceptance before offering closure.
- R46: WHEN the user requests repair, Codex shall cancel any previous closure offer.
- R47: IF tasks or required checks remain incomplete or failed, THEN Codex shall withhold the closure offer.
- R47: WHEN the repair qualifies for closure, Codex shall offer close or leave open once.
- R7: Codex shall invoke close only on a separate explicit choice for the repaired change.
- R26: The managed update shall protect local skill edits from replacement.

## Invariants & Boundaries

- C1 — Compatible tools and managed updates
- C2 — Scoped ownership and preservation of unrelated edits
- C3 — Verified archive and recovery

Use a normal apply request with a defect description. Keep the existing approval and dependency checks. No extra return permission, feedback tracking, Dashboard dependency or CLI contract changes.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R40–R42, C2 | Fully checked active change, failing example, then a request to fix it without naming a task | Failure alone leaves marks intact. Codex selects the single matching task without a second prompt. | Review both skill copies and a scripted chat. |
| R6, C2 | Wrong owner, inactive link, expired approval, prior ready result followed by a blocked, unknown, invalid, malformed or mismatched response | No code or checkbox edit and no upstream apply. | Compare snapshots and expected command order. |
| R38, R39, R42 | Zero or several plausible tasks, with and without choice cards available | A plain-text question ends the chat turn. No writes occur while waiting. | Review both transcripts. |
| R5, R6 | The user changes the expected outcome | Pause for BMAD owners, prepare the same change, validate strictly, renew approval and recheck readiness. | Review the handoff sequence. |
| R41, R43, C2 | Three completed tasks, defect in the second, unchanged criterion | Native progress goes from 3/3 to 2/3 with only the second pending. The same change resumes and returns to 3/3 after repair. | Use isolated OpenSpec 2.1.1 and compare file snapshots, link and BMAD records. |
| R41, R43 | Conflicting task line before editing or unexpected pending set after reopening | No conflicting write. No upstream implementation on a mismatched result. | Check negative fixtures and the skill instructions. |
| R44, R47 | Ordinary chat with a failing original example, then a passing repair and all checks complete | Report actual results. Only success permits an offer before the final progress block or diagnostic. | Compare scripted reports to fresh CLI output. |
| R45–R47, R7, C3 | Independent review pending, failed, then passed, followed by user acceptance | No earlier offer. Acceptance permits one offer. Repeated reports never renew it. A reply to a cancelled offer cannot close the change. | Walk through a client transcript without Dashboard. Verify a separate close choice is required. |
| R26, C1, C2 | Packaged and project skill copies, unmodified 0.8.1 skill and local edits | Both copies agree. The update recognizes the unmodified skill and stops on local changes. | Compare skill text and isolated update fixtures. |

Verify: In chat and with independent review, follow a repair from all tasks checked through one reopened task to a verified result. Confirm no automatic close.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-rework-after-all-done/epic-rework-after-all-done.md
- brief — _bmad-output/initiative-madopenspec/brief-rework-after-all-done/brief-rework-after-all-done.md, Solution and Success criteria
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1 through AD-4 and AD-9
- specification — openspec/specs/agent-workflow/spec.md, Single implementation workflow and Select the next workflow step in chat
- specification — openspec/specs/story-dependencies/spec.md, Targeted pre-implementation check
- specification — openspec/specs/change-completion/spec.md, Run project checks during implementation
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version
