---
id: 1
type: story
title: "Answer workflow questions by number"
parent: epic-numbered-chat-choices
covers: [R23, R38, R39, R40, R76, R77, R78]
invariants: [C1, C2, C3]
context: [openspec/specs/agent-workflow/spec.md, docs/usage.md, _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md]
after: ['6.1', '7.1']
refined: true
hitl: false
risk: medium
---

# Answer workflow questions by number

## Description

Developers can reply to a workflow question or repair clarification with the number beside their choice. Each number applies only to the current question.

## Requirements

- R38: In ordinary chat, guide, prepare, apply and close shall present choices as text even when cards are available.
- R76: WHEN presenting alternatives, Codex shall put each option on a separate line numbered consecutively from 1.
- R23: Codex shall localize the question and prose choices while preserving exact commands and identifiers.
- R39: Codex shall end the turn after the options and any required report output.
- R77: WHEN the user replies with one displayed number, Codex shall treat it as the corresponding explicit choice for that question alone.
- R77: Codex shall continue accepting exact commands and unambiguous text choices.
- R40: WHEN the user selects a story, guide shall limit that selection to the focus of its recommendation.
- R78: IF a reply is ambiguous or out of range, THEN Codex shall request clarification with the numbered choices.
- R40: IF no question is pending, THEN Codex shall ignore bare numbers as authorization.

## Invariants & Boundaries

- C1 — Managed skill compatibility
- C2 — Explicit consent and independent checks
- C3 — Closure evidence and final reports
- Preserve direct requests, other interaction modes and existing eligibility rules for each action.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R23, R38, R39, R76, C1 | Install or update the four skills. Ask in Russian with cards available and unavailable in ordinary chat. | Each list starts at 1 with one option per line. Prose is Russian. Commands and IDs stay exact. No card or next action occurs. | Compare distributed and installed guidance, then review transcripts. |
| R77, R40, C2 | Guide lists stories 3.2 and 5.1. Reply `2`, then choose stop at the next question. | Guide recommends only for 5.1. The next list starts at 1. No command runs. | Repeat with the story ID and a text reply. |
| R77, C2 | Select revisions by number in prepare, then approve the revalidated plan by number. | Only the second choice authorizes apply. A failed readiness check still blocks implementation. | Compare with explicit text replies. |
| R78, R39, R40 | Reply `0`, `3` or `1 or 2` to two options, or ask what option 1 means. | No action runs. Invalid or ambiguous choices prompt a numbered clarification and a wait. A question grants no consent. | Inspect each exchange separately. |
| R76, R77, R40, C2 | Return work for repair, select a matching task by number, then send a bare number with no pending question. | The task choice resolves only the repair clarification. The cancelled closure offer remains invalid. | Check task selection and absence of closure. |
| R77, C2 | Readiness changes while a repair question is pending. Select a task by number. | Apply rechecks the link, approval and readiness. A failed check leaves code and task marks unchanged. | Compare the checklist and working tree before and after the reply. |
| R39, R77, C3 | Select close by number after successful checks. Choose stop after closure with work remaining. | Each offer appears before the final verbatim report or diagnostic. Closure runs once and guide does not start. | Compare reports with CLI output. |

Verify: Follow one ordinary chat from story selection through closure. Compare number and text replies, then try an invalid number and a cancelled offer.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-numbered-chat-choices/epic-numbered-chat-choices.md, Requirements and Done when
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat and Clarify the intended repair
- guide — docs/usage.md, Choosing the next step in chat
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1 and AD-4
