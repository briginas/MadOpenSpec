---
type: epic
title: Numbered choices in ordinary chat
parent: initiative-madopenspec
covers: [R23, R38, R39, R40, R76, R77, R78]
invariants: [C1, C2, C3]
sources: [_bmad-output/initiative-madopenspec/initiative-madopenspec.md]
companions: [_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md]
after: []
refined: true
status: done
risk: medium
---

# Numbered choices in ordinary chat

## Description

The usage guide already invites numeric replies. Developers need visible option numbers for every ordinary chat decision, including story selection and repair clarification.

## Outcome

A developer can choose an option by its displayed number with the same effect as an explicit text reply.

## Requirements

- R23: MadOpenSpec shall ship English public documentation, examples and workflow instructions while keeping agent prompts responsive to the user's language.
- R38: In ordinary chat, guide, prepare, apply and close shall ask plain-text questions with explicit choices without calling `request_user_input_async`, even when available.
- R39: WHEN Codex asks for a decision, Codex shall end its turn to await the next user message.
- R40: IF the user has not explicitly chosen an action, THEN Codex shall keep that action pending.
- R76: In ordinary chat, guide, prepare, apply and close shall list each choice on its own line with consecutive numbers starting at 1.
- R77: WHEN a developer replies with one listed number, Codex shall select only the corresponding option of the current unanswered question.
- R78: IF a numeric reply does not identify one current option, THEN Codex shall leave all offered actions pending.

## Constraints

- C1 — Preserve managed installation and upgrade checks.
- C2 — Require an explicit selection for the pending question and preserve independent readiness checks.
- C3 — Preserve final CLI output, closure evidence and recovery behavior.

## Story Coverage Matrix

| Story | Outcome | Requirements | Constraints |
| --- | --- | --- | --- |
| 10.1 | Answer a workflow question by number | R23, R38–R40, R76–R78 | C1–C3 |

## Done when

- Walk through guide, prepare, apply and close in ordinary chat. Compare numbered replies with equivalent text choices in each skill.
- Verify that choosing a story only focuses the recommendation. Exercise a repair clarification and a cancelled closure offer.
- Try an invalid and an ambiguous reply. Confirm that clarification includes numbered choices and no action starts.
- Verify that the installed skills match the distributed instructions and that final reports retain their original CLI output.

## Boundaries

Keep existing action eligibility, localization, exact commands and identifiers. Leave other interaction modes, CLI syntax, upstream skills and releases unchanged.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements and Boundaries
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1 and AD-4
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat
- guide — docs/usage.md, Choosing the next step in chat

## Notes

- Decision: 2026-12-31 — Keep the four skills together because a single conversation tests the full sequence. Reuse 6.1 for chat decisions and 7.1 for repair clarification.
- Risk is medium because a misread number could authorize implementation or closure.
- Decision: 2027-01-01 — The maintainer approved closure of epic 10. The [verification record](../../../../openspec/changes/archive/2027-01-01-story-10-1/verification.md) covers all four completion criteria through scripted conversations, an isolated readiness check and installation and update tests.
