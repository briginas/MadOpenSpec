---
name: mad-openspec-close
description: Use when implementation of a linked MadOpenSpec change is finished or its archive succeeded but BMAD completion needs retrying.
---

# Close an implemented change

## Ask for a decision

Use the user's language for questions and prose choices. Keep commands and identifiers exact.

- **Ordinary chat:** Ask a plain-text question with explicit choices. Put one choice per line, numbered consecutively from 1 for each question. Keep the numbers separate from commands, identifiers and CLI output. Never call `request_user_input_async`, even when available. End the turn after the choices and any required report output. Wait for the next user message without polling, setting a timeout or starting the offered action.
- **Other modes:** Use `request_user_input_async` when available and wait for a submitted choice. Otherwise show the same choices in text and wait for a reply. If the reply is ambiguous, ask for clarification with explicit choices and end the turn again.

Only an explicit reply selecting an option or clearly stating the same choice authorizes the offered action. Silence, elapsed time, suggested or preselected options, questions and unrelated replies leave it pending. A separate direct request retains its scope and prerequisites.

In ordinary chat, a reply consisting of one listed number selects that option once for the current pending question. Accept exact commands and unambiguous text replies too. Never infer a selection from a number in a question or reuse an answered or cancelled offer. With no pending question, a bare number authorizes nothing. If a selection is ambiguous or out of range, take no action, ask for clarification with the numbered choices and end the turn again.

## Verify and close the change

Confirm the exact change ID from the user's request and `mad-openspec status --json`. Keep the matching row's `storyId`, `epicId` and pre-close `phase`. Use the installed CLI, or `npx --no-install mad-openspec` for a local npm installation. Once implementation and its applicable checks are complete, close the change. For example:

```sh
mad-openspec change close story-1-2
```

Confirm the local `ticket.initiative`, owning `ticket.index`, epic and entry against the saved connection and link. Stop on conflicts. Let the CLI update only the selected plan after verifying the archive. For a pending update, resolve the reported problem and retry the same close command. Never run a separate ticket status write or repeat an uncertain archive.

Close verifies the story link, required artifacts, a nonempty checklist with every task complete, and strict OpenSpec validation. It then archives the change and updates BMAD. Report tests, lint, type checks and build results only if they ran during implementation. Close neither runs those checks nor requires an agent report.

| Outcome | What to report or do |
| --- | --- |
| Incomplete tasks or invalid change | Report the error code and cause. Resolve the issue in OpenSpec. |
| Confirmed archive with a pending BMAD update (`archived` / `BMAD_UPDATE_PENDING`) | Correct the BMAD issue identified by the diagnostic and retry close with the same change ID. The CLI rechecks ownership, the receipt, archive and required main specs before finishing only outstanding writes. Preserve the archive and ticket tree. |
| `RECOVERY_REQUIRED` | Stop automatic retries. The archive outcome is uncertain. Show the state and available evidence and refer to the recovery procedure in the installed package's `docs/usage.md`. Avoid manual status or registry edits, a second merge, or moving archives. |
| Already closed | Let the CLI verify the original receipt, archive and done plan. Later main spec edits alone do not require a new archive. |
| Success | Report the change ID, `closed` phase, archive path, BMAD `done` status and any remaining issues. |

After success, run `mad-openspec status --epic N --just-closed N.M` with the saved IDs. If the pre-close phase was already `closed`, run `mad-openspec status --epic N` instead. End the message with the command's fresh stdout verbatim in a plain text code block, after the outcome and any checks. A successful retry from `archived` qualifies for the annotation.

After successful closure, run a fresh project-wide `mad-openspec status --json` across all epics. Offer guide only if this confirms an unfinished story. If all stories are done or none can be confirmed unfinished, end with the report. Include any project status diagnostic before the epic block.

When work remains, ask “Choose the next story?” Offer `$mad-openspec-guide` or “Stop here”. Only an explicit guide choice starts a fresh project-wide story selection. Stopping ends the workflow. In ordinary chat, list guide first and stop second.

In ordinary chat or any text-only client, report the archive and BMAD outcome first, then put any eligible question and choices before the final verbatim epic block or its read diagnostic. End the turn there. Outside ordinary chat with cards available, send the report ending with that block or diagnostic as an intermediate message, then immediately offer any eligible choices in a separate card in the same turn and wait for a submitted choice.

If close fails, inspect `mad-openspec status --json` for recovery details and end with the closure diagnostic without offering guide. If only the epic read fails, report the successful close and end with the read diagnostic.
