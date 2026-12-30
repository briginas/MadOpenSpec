---
id: 1
type: story
title: "Confirm workflow actions in ordinary chat"
parent: epic-explicit-chat-decisions
covers: [R5, R6, R7, R23, R38, R39, R40]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, openspec/specs/agent-workflow/spec.md, openspec/specs/project-integration/spec.md]
after: []
refined: true
hitl: false
risk: medium
---

# Confirm workflow actions in ordinary chat

## Description

Developers answer explicit questions in ordinary chat. Codex waits for their next message before acting on a choice.

## Requirements

- R38: In ordinary chat, each skill shall present a plain-text question with explicit alternatives even when asynchronous input is available.
- R38: Guide, prepare, apply and close shall omit asynchronous question calls in ordinary chat.
- R23: Codex shall translate the question and prose choices into the user's language.
- R23: Codex shall preserve exact command syntax with the selected identifiers.
- R39: WHEN a skill asks a question, Codex shall end its turn after the question, choices and any required report output.
- R40: Codex shall wait for an explicit user reply in a subsequent message before invoking the offered action.
- R40: IF the reply is ambiguous, THEN Codex shall ask for clarification before acting.
- R40: WHEN the user selects only a story, guide shall limit its response to a recommendation for that story.
- R5: WHEN the user requests revisions, prepare shall seek fresh approval after refining and validating the same change.
- R6: Before each start or resume, apply shall verify the current plan approval.
- R6: Before each start or resume, apply shall run a fresh targeted dependency check.
- R6: WHEN all tasks and applicable checks pass, apply shall offer closure once.
- R7: WHEN closure succeeds, close shall report the archive and BMAD outcome before offering a next step.
- R7: WHEN closure succeeds, close shall offer guide only if project status confirms unfinished work.

## Invariants & Boundaries

- C1 — Managed updates and version compatibility
- C2 — Explicit consent and protection of local edits
- C3 — Verified closure and diagnostic reporting
- Preserve guide's read-only role, separately requested actions, existing approval rules and other interaction modes.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R38, R39, R40 | Ask each skill for a decision with and without asynchronous input available | A text question and choices end the turn. No asynchronous call or next action occurs. | Conversation review |
| R40, C2 | Silence, elapsed time, suggested or preselected choice, unrelated or ambiguous reply | No action starts. An ambiguous reply prompts clarification. | Negative conversation cases |
| R23, R40 | Multiple eligible stories, then a story ID | Guide lists IDs and titles, then offers the matching command in a localized question. Only a separate action choice invokes it. | Multilingual walkthrough |
| R5, R6 | Validated plan, revisions, then approval | Prepare offers apply or revisions. Revised plans need approval again. A failed check blocks starts and resumes even after a previous ready result. | Conversation and status checks |
| R6, C3 | Incomplete work, failed checks, then successful completion | Only success offers close or leave open. The progress block or diagnostic remains last. | Compare with CLI output |
| R7, C3 | Close with remaining work, no remaining work, unknown status or failure | The archive and BMAD results precede any offer. Only confirmed remaining work after success permits guide or stop. The epic block or diagnostic remains last. | Compare with CLI output |
| C1 | Clean installation, then an incompatible CLI pin | All four skills are installed. A version mismatch still blocks story work. | Isolated package tests |
| C1, C2 | Original 0.7.1 and 0.8.0 skills, local edits | Preview writes nothing. Update refreshes unmodified files once. Local edits stop the update before writes. | Isolated package tests |

Verify: Walk through all four skills in ordinary chat. Check each turn boundary and confirm that only the chosen action runs after a reply.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-explicit-chat-decisions/epic-explicit-chat-decisions.md, Requirements and Done when
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1 and AD-2
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version
