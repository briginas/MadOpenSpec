# Story 10.1 verification

## Conversation review

The walkthrough used scripted Russian questions and alternative replies. It covered ordinary chat with card support available and unavailable. The same text rules apply in both settings. The review compared the scripts with the four skill files. It did not drive a live chat client or execute the actions in the example conversation.

| Case | Input | Result of applying the instructions |
| --- | --- | --- |
| Localized choices | Ask for a decision in each of the four skills. | Each list starts at 1, with one option per line. Russian prose surrounds unchanged commands and identifiers. The turn ends without a card or automatic selection. |
| Story and command | List 3.2 and 5.1. Reply `2` or `5.1`, then `2` at the preparation offer. | The first reply focuses 5.1. The second stops. Selecting `1` at the second question instead corresponds to `$mad-openspec-prepare story 5.1`. |
| Revised plan | Choose `2` for revisions, then `1` on the revalidated plan. | Only the latter choice approves the revised plan. It has the same effect as `$mad-openspec-apply story 5.1` and still requires a fresh check. |
| Invalid input | Try `0`, `3` and a reply naming both options against a two-item offer. Ask what option 1 means. | Invalid or ambiguous selections require numbered clarification. The question about option 1 grants no consent. |
| Cancelled offer | Request a repair instead of closing. Pick option `2` for task 1.2. Send another bare number when no question is pending. | The selection identifies task 1.2 only. Neither reply can close the change. |
| Changed readiness | Change prerequisite evidence between a repair question and the answer. | The repair path rechecks ownership, approval and readiness. The failed check below prevents edits. |
| Reports and continuation | Choose `1` to close after checks pass. With work remaining, choose `2` to stop. | Only the first answer selects closure. The second prevents a handoff to guide. Both questions precede their final CLI block or diagnostic. |

## Readiness rehearsal

In a disposable project copy, OpenSpec reported `all_done` with six checked tasks. The installed CLI initially returned `ready` for story 10.1. Changing the copied plan for closed prerequisite 7.1 to `in-progress` left the link active but made completion inconsistent. A fresh targeted check exited with code 1 and reported `unknown` with `INCONSISTENT_COMPLETION`. Snapshots of the active change, registry and skill files were identical before and after the checks.

## Project checks

- The focused setup and update run passed 77 tests. The four original skills matched both tags `v0.9.0` and `v1.0.0` byte for byte. The existing updater recognized them. Preview preserved the files, update replaced the unmodified skills, a repeat wrote nothing and a local edit blocked writes.
- `npm test` passed 263 tests. `npm run test:smoke` passed 11 tests, including the packaged installation check for all four skills.
- `npm run typecheck`, `npm run build`, `openspec validate story-10-1 --strict`, `openspec validate --all --strict` and `git diff --check` passed. The project has no separate lint script.
- All four files in `skills/` matched their project and build copies.
