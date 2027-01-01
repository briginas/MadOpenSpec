---
name: mad-openspec-apply
description: Use when a user requests implementation of an agreed OpenSpec change linked to a BMAD story in a MadOpenSpec project.
---

# Implement an approved change

## Ask for a decision

Use the user's language for questions and prose choices. Keep commands and identifiers exact.

- **Ordinary chat:** Ask a plain-text question with explicit choices. Put one choice per line, numbered consecutively from 1 for each question. Keep the numbers separate from commands, identifiers and CLI output. Never call `request_user_input_async`, even when available. End the turn after the choices and any required report output. Wait for the next user message without polling, setting a timeout or starting the offered action.
- **Other modes:** Use `request_user_input_async` when available and wait for a submitted choice. Otherwise show the same choices in text and wait for a reply. If the reply is ambiguous, ask for clarification with explicit choices and end the turn again.

Only an explicit reply selecting an option or clearly stating the same choice authorizes the offered action. Silence, elapsed time, suggested or preselected options, questions and unrelated replies leave it pending. A separate direct request retains its scope and prerequisites.

In ordinary chat, a reply consisting of one listed number selects that option once for the current pending question. Accept exact commands and unambiguous text replies too. Never infer a selection from a number in a question or reuse an answered or cancelled offer. With no pending question, a bare number authorizes nothing. If a selection is ambiguous or out of range, take no action, ask for clarification with the numbered choices and end the turn again.

## Run the skill

Invoke this skill in Codex chat with the same story ID used for preparation.

```text
$mad-openspec-apply story 1.2
```

For native `openspec` commands, use the OpenSpec 2.1.1 dependency bundled with MadOpenSpec. From the project root, set the path for the current shell and check the version. For a global npm installation, run

```sh
export PATH="$(npm root -g)/mad-openspec/node_modules/.bin:$PATH"
openspec --version
```

For a local installation, use `export PATH="$PWD/node_modules/.bin:$PATH"` and verify the same version. Repeat in each new shell as needed. Once connected, run native OpenSpec steps from the saved `openspec.root` in `.mad-openspec/config.json`. Run MadOpenSpec commands from the project root.

## Select the linked change

Run `mad-openspec status --json` with the installed CLI. For a local npm installation, use `npx --no-install mad-openspec`.

1. For `story N.M`, find the exact `storyId` in the report and read its `changeId`. For a change ID, as in `$mad-openspec-apply story-1-2`, match `changeId` directly. Always confirm the link in the report.
2. With no argument, use the story or change clearly selected in the conversation. Otherwise, use the sole linked change with `phase: active`. If several qualify, list their story IDs, titles and change IDs and ask the user to choose. If none qualify, suggest preparing the intended story.
3. If the specified story is missing or has no change, explain and suggest `$mad-openspec-prepare story N.M`. If the specified change has no BMAD story link, report that and stop. Keep the user's selection throughout apply.
4. Require `phase: active`. For a closed or archived change, report its state. For incomplete creation or recovery, show the status diagnostic. Stop if status fails to produce valid JSON, the link cannot be confirmed, or the selected change has an ownership or recovery error. A status exit code of 1 caused solely by unknown or invalid dependencies in another branch still allows a targeted check of this story.

Tell the user the story ID and change ID. A submitted apply choice for this plan from prepare counts as approval. If approval is missing, outdated or unclear, ask the user to approve the change before implementation.

Confirm that the selected row's `ticket.initiative`, `ticket.index`, `ticket.epicSlug` and `ticket.entryId` belong to the saved connection and approved change. Stop on missing evidence, a conflicting link or a changed outcome. Confirm approval on every start or resume and obtain renewed approval after revising the same change. The BMAD ready list cannot replace the targeted check. Keep implementation tasks in OpenSpec and leave ticket files and plans untouched.

## Check readiness immediately before implementation

After confirming the link, phase and approval, run the following command before calling the OpenSpec skill, editing code or updating task checkboxes. Substitute the exact `storyId` from the selected status record, including when selection began with a change ID.

```sh
mad-openspec change check --story N.M --json
```

Proceed only on exit code 0 with valid JSON containing all of the following:

- `schemaVersion: 1` and the selected `storyId`.
- `dependencyState: ready` and a `dependsOn` array of valid story IDs.
- Empty `blockedBy` and `issues` arrays.

Stop on any other result, including missing output, command failure, invalid JSON or a mismatched ID. For `blocked`, report the prerequisite IDs, titles, statuses and dependency chains, and explain which stories must finish first. For `unknown` or `invalid`, identify the ticket, source and diagnostic and request the specific correction through `$bmad-agent-po`. A chat answer, a manually supplied graph or an LLM interpretation cannot override the source field. Leave BMAD edits and any move to a prerequisite story to the user's explicit choice.

Repeat the link and phase checks and run a fresh targeted check whenever implementation resumes or the selected story changes. Earlier checks, project-wide reports and completed tasks cannot authorize a later run. This check covers invocations through this skill. Calling upstream OpenSpec directly bypasses it.

## When the user changes direction during apply

Compare the request with the approved requirements and acceptance scenarios before the next code or checkbox edit. If only the implementation method changes, continue the current OpenSpec apply and verify the agreed outcome. For example, fixing a parser so it can confirm the cadastral number of a house found in NSPD still meets the original criterion.

If the expected outcome changes, pause upstream apply immediately, including code edits and completion marks. Accepting a Yandex or OSM outline at lookup and moving house confirmation to scene creation changes what passes at each stage. Use the following handoff:

1. Briefly record in chat the old criterion, its replacement, and the affected BMAD and OpenSpec documents. Carry the user's explicit decision into planning. Ask only about unresolved behavior.
2. Identify the affected initiative, epic, ticket, requirements and architecture decisions. Check the installed BMAD 7 owners and their supported update procedures. Route product requirements and PRD revisions through `$bmad-agent-pm`, ticket scope, dependencies and epic revisions through `$bmad-agent-po`, and architecture decisions through `$bmad-agent-architect`. Refresh the comparison with accepted specs when scope or sources change.
3. Read back the revised sections and ticket acceptance criteria. Leave all planning files to their owners. If an owner is unavailable or its prerequisites prevent the update, report the specific workflow, artifact and blocker. Keep implementation paused.
4. Once the BMAD sources reflect the decision, invoke `$mad-openspec-prepare story N.M` with the same story ID, existing change ID and updated sources. Refine that linked change in place. Align its requirements, acceptance scenarios, design, tasks and planned checks. Compare completed work with the revised criteria, retain work and checkmarks that still satisfy them, and reopen tasks needing changes.
5. Run `openspec validate <changeId> --strict` and present the revised plan through prepare's approval step only after validation passes. Wait for approval of this plan. Then invoke `$mad-openspec-apply story N.M` for the same ID and run a fresh `mad-openspec change check --story N.M --json` under the readiness rules above before resuming OpenSpec implementation.

## Repair after `all_done`

A failed check alone leaves every task mark intact. A normal apply request describing what to fix is sufficient. Cancel any previous closure offer for this change as soon as repair is requested, even if you need clarification. A reply to a cancelled offer cannot close the change.

On every repair resume, repeat the active link, ticket ownership, current plan approval and fresh targeted readiness checks above before editing code or checkboxes or invoking upstream apply. Stop on any failed prerequisite. Use the same verified change ID throughout.

1. Run `openspec instructions apply --change <changeId> --json` and confirm the change ID. Stop on missing or invalid evidence. For `blocked`, report the blocker and pause. For `ready`, follow normal apply for pending work. Only reopen a task at `all_done`.
2. Compare the defect with the approved acceptance scenarios and completed tasks. If the criterion changes, pause and follow the BMAD and prepare handoff above. If the criterion is unclear or zero or several tasks match, ask which criterion or task applies before editing. In ordinary chat, give numbered text choices and end the turn even when cards are available. A number selects only the listed criterion or task. It cannot confirm closure. Repeat the checks on resume.
3. For one clear match under an unchanged criterion, identify the task and explain why it covers the defect. Proceed without asking for a task number or extra permission. Immediately before writing, verify the task's `sourcePath`, `line`, description and checked mark against the latest instructions and current file. Stop before writing on any conflict. Clear only that checkbox, preserving formatting, other marks and unrelated edits.
4. Immediately rerun `openspec instructions apply --change <changeId> --json`. Require the same change, `ready` and exactly one pending task matching the original path, line and description. On any discrepancy or read failure, report it and stop without further edits or upstream implementation. Only then invoke `openspec-apply-change` with the verified change ID as described below.

## Implement and report

Apply the following reporting rule throughout the upstream workflow, including its final report. After recording one or more completed tasks in OpenSpec, run `mad-openspec change progress --story N.M` with the selected story ID before sending the completion message. Put the step result and any checks first. End the message with the command's exact stdout in a plain text code block. Run it again for each completion message so the arrow reflects the latest checkboxes. If the command fails, report its diagnostic in place of the checklist.

**Required sub-skill:** Invoke `openspec-apply-change` with the exact change ID, for example `story-1-2`. It reads native OpenSpec status, apply instructions and every returned context file, implements the tasks and tracks them in OpenSpec. If the skill is missing, report that and suggest the standard OpenSpec setup. MadOpenSpec has no separate CLI apply command.

Run the target project's applicable tests, lint, type checks and build. Check off completed tasks and confirm progress in OpenSpec. Report the change ID, progress, actual check results and any missing context. Keep implementation and task tracking in OpenSpec. Skip the parallel BMAD build/dev workflow for this story. Use `$mad-openspec-close` for formal closure, when the CLI archives the change and updates BMAD status.

For a repair, rerun the original failing example against the approved criterion. Report its actual result alongside the project checks and any review the user requested. Withhold the closure offer if any task or required check is incomplete, unavailable or failed, even at `all_done`.

## Offer closure

Where independent review applies, wait for a passing independent recheck of the repair and then explicit user acceptance before offering closure. Earlier acceptance does not count. Acceptance leaves the change open. Only a separate explicit decision to close the repaired change invokes close.

Offer closure once, only when all tasks are complete and all applicable checks have passed. A successful repair permits one new offer once the conditions above hold. Repeating a completion report never renews an offer. Localize the question “Close change `<changeId>`?” and the prose choice “Leave the change open” to the user's language. Offer `$mad-openspec-close <changeId>` as the exact closure action. Use the actual linked `changeId` in both places. In ordinary chat, list close first and leave open second.

In ordinary chat or any text-only client, report the implementation and checks first, then put the question and choices before the final verbatim progress block or its read diagnostic. End the turn there. Outside ordinary chat with cards available, send the report ending with that block or diagnostic as an intermediate message, then immediately offer the choices in a separate card in the same turn and wait for a submitted choice.

Only an explicit close choice invokes close. Leaving the change open ends apply. Skip the offer for partial progress or failed checks. Never repeat an unanswered offer.
