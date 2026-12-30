# Tasks

## 1. Resume one completed task

- [x] 1.1 Update `skills/mad-openspec-apply/SKILL.md` and its `.agents/skills` copy. Extend `test/bmad7-write.test.ts` to check byte equality, ordinary repair requests, failure alone, current ownership, approval and fresh targeted readiness before any edit or upstream call.
- [x] 1.2 Cover criterion and task selection in both copies and contract tests. Check a unique match without a second prompt, ambiguity with a turn-ending question, and a changed outcome through BMAD, same-change prepare, strict validation, renewed approval and a fresh readiness check.
- [x] 1.3 Specify and test the order of native instructions, checked-line comparison, single-mark edit, fresh sole-pending confirmation and upstream apply with the verified ID. Cover conflicting path, line, text or mark and wrong state, task or pending count.
- [x] 1.4 Exercise bundled OpenSpec 2.1.1 in a disposable linked project with three tasks. Verify `all_done` 3/3 → `ready` 2/3 with only task two pending → `all_done` 3/3 after a fixture repair. Compare snapshots of the checklist, unrelated edits, marker, registry and BMAD records. Verify negative fixtures stop at the specified boundaries.

## 2. Verify the repair and offer closure

- [x] 2.1 Update both apply copies and skill tests for the original example, project checks, requested review and actual results. Verify incomplete or failed checks withhold closure and each task completion report ends with fresh progress or its read diagnostic.
- [x] 2.2 Cover cancellation, independent recheck, subsequent explicit user acceptance and a separate close decision in both copies and tests. Verify one eligible offer, no repeat on another report and preserved text and card placement.
- [x] 2.3 Walk through scripted ordinary chat with and without cards available. Check failure alone, a unique repair, zero and multiple matches, changed criteria and fresh resume checks. Compare failed and passing reports with CLI output, including a read diagnostic and the leave-open choice.
- [x] 2.4 Walk through a scripted independent review without Dashboard. Verify pending, failed and passed rechecks, premature and subsequent acceptance, a cancelled offer reply and repeated reports. Confirm only a separate explicit choice would invoke close.

## 3. Managed updates

- [x] 3.1 Capture the original `v0.8.1` apply fixture independently of the revised skill. Verify its digest against the release and register it in `src/update.ts`. Check preview, replacement with the packaged copy and a clean repeat in isolated `test/update.test.ts` projects.
- [x] 3.2 Add a locally edited 0.8.1 apply fixture. Verify preview and update report the conflicting path before writes. Compare snapshots and confirm both skill trees still agree.

## 4. Integrated verification

- [x] 4.1 Review command order and snapshots for wrong ownership, inactive links, stale approval and a prior success followed by blocked, unknown, invalid, malformed, mismatched or failed targeted checks. Confirm no code or mark changes and no upstream call.
- [x] 4.2 Run `npm test`, `npm run typecheck`, `npm run build`, `openspec validate story-7-1 --strict` and `git diff --check`. Record results, limitations and separate evidence for native fixtures and scripted conversations.

## Verification record

### Native and managed update fixtures

- In a disposable project linked by the installed CLI, OpenSpec 2.1.1 reported `all_done` 3/3, `ready` 2/3 with only “List pending invitations” pending, then `all_done` 3/3 after fixing the failing example. Snapshots at reopening differed only in task two's mark. The registry, link marker, BMAD records and local note stayed intact.
- Compared path, line, text and mark conflicts before writing. After reopening, inspected native results for zero, wrong and multiple pending tasks. Only the expected sole task qualified for handoff. The regression test exercises native instructions and simulates the edit and repair.
- After an initial successful check, fixture changes produced ownership and incomplete-link diagnostics and blocked, unknown and invalid readiness. Status and check reads preserved each snapshot. Reviewed stale approval, failed commands, missing or malformed output and mismatched story IDs against the skill's stop conditions. Each stops before any edit or upstream call.
- The original apply fixture matches the v0.8.1 tag and installed file byte for byte. Isolated update tests checked preview, replacement, a clean repeat and conflict detection before writes for a locally edited copy.

### Scripted walkthroughs

- In ordinary chat with cards available and unavailable, a failing example alone left the marks intact. “Fix sorting” and “Fix invitations” had zero and multiple matches respectively. Each required a text question ending the turn. “Fix the missing pending invitation” selected task two without another prompt after fresh checks. Changing the outcome to hide pending invitations led back to BMAD and prepare for the same change.
- Compared reports against fresh CLI progress and the read diagnostic for an empty task list. Failed verification withheld the offer. Success allowed one choice before the final block. Leaving open ended apply.
- In the independent review script, the repair request cancelled the old offer. Its reply, pending review, premature acceptance, a failed recheck and a pass alone did not authorize closure. Acceptance after the pass allowed one offer. Another report did not repeat it. Only a separate close choice would invoke close.
- These walkthroughs compare scripted messages with the skill text and CLI evidence. No live agent, Dashboard or real closure was involved.

### Project checks

All 248 tests and 11 smoke tests passed. Type checking, build, strict OpenSpec 2.1.1 validation and `git diff --check` passed. The project defines no lint script. The packaged, project and built apply copies match.
