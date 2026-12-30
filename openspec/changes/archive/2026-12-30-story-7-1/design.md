# Design

## Context

OpenSpec 2.1.1 reports `all_done` when every task is checked. At that point `openspec-apply-change` suggests review and has no pending work to implement. The current MadOpenSpec apply skill covers repairs during implementation and replanning when a criterion changes. Story 7.1 fills the gap for a defect under an unchanged criterion in an active change.

## Goals / Non-Goals

Keep task selection in the two matching copies of `mad-openspec-apply`. Preserve the existing ticket identity, approval rules, readiness command and OpenSpec checklist. Keep close, archive verification and recovery with the existing skills and CLI.

No extra return permission, feedback source classification, age checks, replay protection, attempt or revision tracking, special context recovery, Dashboard integration, upstream edits, new CLI behavior or release work. A repeated request can lead to another repair.

## Decisions

### 1. Apply the existing checks before the first write (R5–R6, R38–R42)

A normal apply request describing what to fix is sufficient. A failing example alone leaves every mark intact. On a repair request, cancel the previous closure offer for this change immediately, even if clarification is needed.

On each start or resume, resolve the exact story and active link from `mad-openspec status --json`. Match the saved initiative, ticket index, epic slug and entry ID. Stop on ownership or recovery errors. Confirm approval of the current plan. Compare the defect with the approved scenarios and tasks in the linked change.

| Finding | Action before any repair edit |
| --- | --- |
| The expected outcome changed | Pause. State the old and new criteria. Route affected sources to their BMAD owners. Refine the same change through prepare, validate strictly, obtain renewed approval and check readiness again. |
| Unclear criterion, no match or multiple plausible tasks | Ask which criterion or task applies. Offer explicit text choices in ordinary chat and end the turn even when cards exist. Recheck on resume. |
| One task covers the unchanged outcome | Proceed without asking the developer for a task number or another confirmation. |

Before editing a checkbox or code or invoking upstream apply, require a fresh `mad-openspec change check --story N.M --json` for the selected story. Require exit 0, schema 1, the exact story ID, `dependencyState: ready`, valid `dependsOn` and empty `blockedBy` and `issues`. Report failures through the existing diagnostic path. Neither an earlier result nor a completed checklist authorizes a resume.

### 2. Let native instructions identify and confirm the task (R41–R43, C2)

From the saved OpenSpec root, read `openspec instructions apply --change <changeId> --json` for the verified ID. Use this repair path only at `all_done`. Preserve normal handling for pending work and blocked states. Review prose alone leaves native progress unchanged.

1. Compare the selected task's `sourcePath`, `line`, description and checked mark with the current file immediately before writing. Stop on conflict. Clear only the matched check mark, preserving formatting and unrelated edits.
2. Repeat the same instructions command immediately. Require `ready` and exactly that task pending. Match its location and description as well as the count. On mismatch, report what changed, stop and leave the file for inspection. An automatic rollback could overwrite a concurrent edit.
3. Invoke `openspec-apply-change` with that exact change ID. Keep its context reads, implementation, completion mark and progress confirmation. No second checklist, link, BMAD plan edit or parallel BMAD implementation is needed.

### 3. Verify the defect and separate the decisions (R7, R44–R47, C3)

Rerun the failing example against the approved criterion and run applicable project checks. Report actual results, including unavailable checks. A full checklist alone cannot establish success. Require every task complete and every applicable check passing.

- In ordinary chat, include any review requested by the user. Once eligible, offer `$mad-openspec-close <changeId>` or leave open once for this repair.
- Where independent review applies, wait for a passing recheck of the repair and then explicit user acceptance. Only then make the same offer. An earlier acceptance, a repeated report or a reply to the cancelled offer cannot close the change.
- A separate explicit close choice invokes close. Leaving open ends apply. Repeating the completion report never renews the offer.

End each task completion report with fresh, verbatim `mad-openspec change progress --story N.M` output or its read diagnostic. Put any text choices before that final block and end the turn. Preserve separate cards outside ordinary chat where available. Keep these decisions in the conversation. The CLI continues to verify archive preconditions independently of project checks.

### 4. Recognize the original managed skill (R26, C1–C2)

Capture the released apply file from `v0.8.1` as a fixed fixture. Its SHA-256 is `01edc5b4488ca9b5ce1930624e7caa28e35970b661554c2536c6e554e09406cc`. Register this exact digest for apply in `src/update.ts` when replacing the skill. This keeps local edits distinguishable even with the same version pin. Preserve other known digests, pins and conflict behavior.

## Risks / Trade-offs

- A plausible task can still be wrong. Check the criterion and task text together. Ask when evidence does not single out one task.
- Files can change between reads. Test conflicts before the write and a different sole pending task after it. Preserve unrelated edits in both cases.
- Skill text checks establish guidance only. Pair them with native transitions in disposable projects and scripted conversations for both paths. Record the evidence separately without claiming live agent execution.

## Migration Plan

Exercise preview, update and repeat on an isolated project with the original 0.8.1 skill. Verify a locally edited copy stops the update before any write. No data migration is needed. To revert before distribution, restore both skill copies and their associated recognition and test changes together.
