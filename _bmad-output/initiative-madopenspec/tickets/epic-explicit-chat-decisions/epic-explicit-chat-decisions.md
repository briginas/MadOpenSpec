---
type: epic
title: Explicit decisions in ordinary chat
parent: initiative-madopenspec
covers: [R5, R6, R7, R23, R38, R39, R40]
sources: [_bmad-output/initiative-madopenspec/initiative-madopenspec.md]
companions: [_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md]
after: []
refined: true
status: done
risk: medium
---

# Explicit decisions in ordinary chat

## Description

The accepted workflow prefers choice cards whenever available. Developers need each decision to remain visible in the ordinary chat transcript until they respond.

## Outcome

Developers select a story, approve a plan, close a change or continue to another story through explicit chat replies.

## Requirements

- R5: WHEN the agreed outcome changes, prepare shall present the revised plan for approval after validation.
- R6: Before implementation starts or resumes, apply shall verify approval and current dependencies.
- R7: WHEN closure succeeds, close shall report the verified archive and BMAD outcome before offering any next step.
- R23: Codex shall localize questions and prose choices while preserving exact commands and identifiers.
- R38: In ordinary chat, guide, prepare, apply and close shall ask plain-text questions with explicit choices without calling `request_user_input_async`, even when available.
- R39: WHEN Codex asks for a decision, Codex shall end its turn to await the next user message.
- R40: IF the user has not explicitly chosen an action, THEN Codex shall keep that action pending.

## Constraints

- C1 — Keep managed skills updatable and preserve version checks.
- C2 — Protect local edits and require explicit choices for pending actions.
- C3 — Preserve closure evidence, recovery instructions and report ordering.

## Story Coverage Matrix

| Story | Journey | Requirements | Constraints |
| --- | --- | --- | --- |
| 6.1 | Confirm workflow actions in ordinary chat | R5, R6, R7, R23, R38, R39, R40 | C1, C2, C3 |

## Done when

- Walk through guide, prepare, apply and close in ordinary chat with asynchronous input available and unavailable. Each question ends the turn.
- Confirm that selecting a story only focuses the recommendation. Silence, suggestions and ambiguous messages never authorize the next action.
- Verify that apply and close retain their final CLI blocks or diagnostics and offer only eligible actions.
- Verify that clean installations and supported updates deliver all four skills while preserving local edits on conflict.

## Boundaries

Keep guide read-only. Preserve explicit requests already made by the user, other interaction modes, CLI syntax, readiness checks and archive rules. Exclude release and version changes.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements R5–R7, R23 and R38–R40
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1 and AD-2
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version

## Notes

- Decision: 2026-12-30 — One story covers the four skills because one conversation verifies the full sequence. No unfinished prerequisite gates this work.
- Risk is medium because a suggestion mistaken for consent could start implementation or archive a change.
