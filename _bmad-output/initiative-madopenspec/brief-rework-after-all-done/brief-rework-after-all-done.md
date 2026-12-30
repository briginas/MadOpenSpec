---
title: "Returning an active change for repair after all_done"
template: brief
label: Product Brief
version: 1.4.0
status: final
created: '2026-12-30'
updated: '2026-12-30'
sources:
  - _bmad-output/initiative-madopenspec/initiative-madopenspec.md
  - _bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md
  - _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md
  - _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/tickets/story-complete-stories-through-bmad-7-tickets-only.md
  - _bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/story-explain-active-change-progress-and-ownership.md
  - _bmad-output/initiative-madopenspec/tickets/epic-explicit-chat-decisions/tickets/story-confirm-workflow-actions-in-ordinary-chat.md
  - openspec/specs/agent-workflow/spec.md
  - openspec/specs/story-change-preparation/spec.md
  - openspec/specs/story-dependencies/spec.md
  - openspec/specs/workflow-status/spec.md
  - openspec/specs/change-completion/spec.md
  - openspec/specs/project-integration/spec.md
  - skills/mad-openspec-apply/SKILL.md
  - .agents/skills/openspec-apply-change/SKILL.md
  - openspec/changes/archive/2026-12-30-story-6-1/tasks.md
  - test/bmad7-write.test.ts
  - src/update.ts
---

# Returning an active change for repair after `all_done`

## Executive summary

A developer can ask `mad-openspec-apply` to fix a defect after OpenSpec reports `all_done`. If the approved criterion is unchanged, Codex reopens the one task that covers the defect and resumes the same active change. The developer describes the failure without having to manage task checkboxes.

An ordinary repair uses existing project checks. When independent review applies, Codex waits for that review to pass and for explicit user acceptance before offering closure. Closing always requires a separate decision.

## Problem

The [apply skill](../../../skills/mad-openspec-apply/SKILL.md) allows repairs during implementation. The [accepted workflow](../../../openspec/specs/agent-workflow/spec.md#requirement-handle-changes-to-an-approved-story-during-apply) explicitly covers reopening during replanning when a criterion changes. For an unchanged criterion, [upstream apply](../../../.agents/skills/openspec-apply-change/SKILL.md) reports completion at `all_done` and offers review. No rule explicitly authorizes reversing a mark here.

The user’s summary of AI Agent Dashboard research (E06, story 6.3, OQ-5) prompted an offline check with OpenSpec 2.1.1 and a disposable copy of [story 6.1](../../../openspec/changes/archive/2026-12-30-story-6-1/tasks.md). Adding review prose left `all_done` at 9/9. Unchecking task 1.3 yielded `ready` at 8/9. Restoring the mark without a repair returned `all_done`. Strict validation passed throughout.

## Solution

| Requirement | Expected behavior |
| --- | --- |
| **RW-8 — Task selection** | Start with the ordinary apply request and defect description. A failed check alone leaves the checklist unchanged. If the criterion or task match is unclear, ask before editing. |
| **RW-9 — Safe resume** | Verify the saved connection, ticket ownership, active change and current approval. Before edits or upstream apply, require a fresh [`mad-openspec change check --story N.M --json`](../../../openspec/specs/story-dependencies/spec.md#requirement-targeted-pre-implementation-check) with exit 0 and valid `ready` evidence for that story. |
| **RW-10 — Reopen one task** | Confirm `openspec instructions apply --change <changeId> --json` reports `all_done`. Check the task location, text and mark. Clear only the matching mark. Resume [upstream apply](../../../.agents/skills/openspec-apply-change/SKILL.md) with the same change ID only after fresh instructions show `ready` with that single task pending. Stop on discrepancies. |
| **RW-11 — Verify the repair** | Check the original failure against the approved criterion and run applicable project checks. Report actual results and end the completion message with fresh progress or its diagnostic. |
| **RW-12 — Closure eligibility** | Require all tasks complete and all applicable checks passing. In ordinary chat, include any additional review the user requests. A client using independent review requires a passing recheck of the repair followed by explicit user acceptance. |
| **RW-13 — Separate closure decision** | Returning work cancels the previous offer. Offer closure once after a successful repair meets the applicable conditions. Repeating the completion report cannot renew the offer. Only a separate explicit choice invokes close. |

If the expected outcome changes, pause implementation. Route affected sources to their BMAD owners and refine the same change through prepare. Require strict validation, renewed approval and a fresh readiness check before resuming.

## What makes it different

The [product requirements for review and closure (FR-105–107)](../prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md#take-one-story-through-review-and-closure) and [approval boundary (AD-1)](../architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md) still apply.

| Accepted behavior | Remaining work |
| --- | --- |
| [Story 2.2](../tickets/epic-bmad-7-only/tickets/story-complete-stories-through-bmad-7-tickets-only.md) checks readiness before resuming [one linked change](../../../openspec/specs/story-change-preparation/spec.md#requirement-prevent-duplicate-changes-and-regeneration). | Extend the same checks to the first checkbox edit after `all_done`. |
| [Story 4.3](../tickets/epic-safe-initiative-inspection/tickets/story-explain-active-change-progress-and-ownership.md) distinguishes [progress from closure](../../../openspec/specs/workflow-status/spec.md#requirement-deterministic-story-states). | Verify the reported defect even if every box is checked again. |
| [Story 6.1](../tickets/epic-explicit-chat-decisions/tickets/story-confirm-workflow-actions-in-ordinary-chat.md) defines [explicit chat choices](../../../openspec/specs/agent-workflow/spec.md#requirement-select-the-next-workflow-step-in-chat). | Clarify when a repair permits a new offer and when independent review delays it. |

## Who it serves

Developers can request a repair in ordinary chat or through a client. Codex manages the OpenSpec checklist in both paths. The client can coordinate independent review without choosing or editing tasks.

## Success criteria

| Regression case | Expected evidence |
| --- | --- |
| Ordinary chat | A failed check alone changes nothing. Codex selects the unique task from the defect description without another confirmation. An ambiguous match ends the turn with a text question. |
| Unsafe resume | Wrong owner, inactive change, outdated plan approval, malformed output, mismatched story or any unsuccessful targeted check leaves code and marks untouched. |
| Native transition | In a disposable project, compare snapshots at `all_done` → `ready` → `all_done`. Only the matched checkbox changes at reopening. Keep the link, other marks, local edits and BMAD records intact. |
| Changed criterion or inconsistent checklist | Route a changed criterion through prepare. Stop before writing to a conflicting task location or starting upstream work on unexpected state. |
| Ordinary completion | Recheck the failing example. Withhold the offer on incomplete or failed checks. After success, offer close or leave open before the final progress block. |
| Independent review | A second report, a missing or failed recheck, or a passing recheck without acceptance yields no offer. Acceptance after success permits one offer and leaves the change open. |
| Closure | A reply to a cancelled offer cannot close the repair. Repeating a report produces no new offer. Only an explicit close decision invokes close. |

Extend [skill contract checks](../../../test/bmad7-write.test.ts) for both skill copies. Exercise native transitions in isolation and review scripted conversations separately. Neither check establishes live agent behavior.

## Scope

Update apply guidance and regression coverage. Preserve [initiative constraints](../initiative-madopenspec.md#constraints), [managed updates](../../../openspec/specs/project-integration/spec.md#requirement-pin-and-explicitly-update-the-project-cli-version) and [CLI close preconditions](../../../openspec/specs/change-completion/spec.md#requirement-run-project-checks-during-implementation). Check the [updater](../../../src/update.ts) against the original 0.8.1 skill and local edits.

Exclude separate return authorization, source classification, feedback freshness checks, replay protection, attempt or revision tracking and special context recovery. Repeated feedback can therefore trigger another repair request. No Dashboard dependency, upstream changes, new CLI behavior or release is required.
