---
name: mad-openspec-guide
description: Explain the current MadOpenSpec workflow stage and recommend the next step from project status. Use when the user asks where they are in the workflow, what remains, or what to do next, optionally for a specific BMAD story or linked change.
---

# Guide the user through MadOpenSpec

Explain where the project or selected story stands and recommend one next step. Guide is read-only. If the user has separately requested an action, continue with the applicable workflow after the explanation.

## Ask for a decision

Use the user's language for questions and prose choices. Keep commands and identifiers exact.

- **Ordinary chat:** Ask a plain-text question with explicit choices. Put one choice per line, numbered consecutively from 1 for each question. Keep the numbers separate from commands, identifiers and CLI output. Never call `request_user_input_async`, even when available. End the turn after the choices and any required report output. Wait for the next user message without polling, setting a timeout or starting the offered action.
- **Other modes:** Use `request_user_input_async` when available and wait for a submitted choice. Otherwise show the same choices in text and wait for a reply. If the reply is ambiguous, ask for clarification with explicit choices and end the turn again.

Only an explicit reply selecting an option or clearly stating the same choice authorizes the offered action. Silence, elapsed time, suggested or preselected options, questions and unrelated replies leave it pending. A separate direct request retains its scope and prerequisites.

In ordinary chat, a reply consisting of one listed number selects that option once for the current pending question. Accept exact commands and unambiguous text replies too. Never infer a selection from a number in a question or reuse an answered or cancelled offer. With no pending question, a bare number authorizes nothing. If a selection is ambiguous or out of range, take no action, ask for clarification with the numbered choices and end the turn again.

## Read status and select a focus

From the target project root, run `mad-openspec status --json`. For a local npm installation, use `npx --no-install mad-openspec`. Distinguish terminal commands from chat invocations such as `$mad-openspec-prepare story 1.2`.

Use `inputs`, `summary`, `epics`, `stories` and `issues` from the same report. Read `summary.stage` for the project, `workflowState` for a story's lifecycle and `dependencyState` for its prerequisites. Adapt the general `nextSteps` to the selected story and its diagnostics. Use the reported dependencies. Story numbers and narrative mentions do not establish edges.

Exit code 1 can accompany a usable JSON report. Explain the available facts and the specific diagnostic. If the command fails, the JSON is invalid or required fields are missing, identify what remains unknown. An incomplete report cannot establish that the project has no work. Leave installation repairs to an explicit request.

If status reports `VERSION_MISMATCH`, report the project and CLI versions and the recovery instruction before selecting a story. For a native or migrated BMAD 7 project on 0.5.0, 0.5.1, 0.6.0 or 0.7.0, preview the upgrade with `mad-openspec update --dry-run`.

For `BMAD6_UNSUPPORTED`, point to the [0.5.1 migration procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project) before upgrading. For `MIGRATION_PENDING`, preserve the journal and backups and recover with the CLI that started the migration. Stop before choosing a ticket in either case.

Choose the focus in this order:

1. A story ID (`story N.M`) or linked change ID (such as `story-1-2`) supplied by the user. Confirm the match in `stories`. If it is missing, report that and keep the user's selection.
2. A single story or change already selected in the conversation. When the user asks to select the next story, including from the close skill, start a fresh project overview at step 4.
3. The sole story in `summary.activeStoryIds`.
4. A project overview. If several stories are open, list their IDs, titles and states and ask the user to choose. If none are open, show unfinished candidates, taking known dependencies into account. If several qualify, ask the user to choose before recommending a command. Recommend a sole suitable candidate with the reason. Story order alone cannot determine the choice.

## Recommend the next step

Read `inputs.initiative` and the selected ticket's `initiative`, `index`, `epicSlug` and `entryId`. Verify the saved connection and link before recommending implementation. An absent plan is normal. Use the linked OpenSpec tasks for progress. Report unrelated branch errors separately. Use the exact story and change IDs.

| Reported state | Recommended action |
| --- | --- |
| Missing initiative or tickets | Check the local Method installation and output folder. Route product requirements to `$bmad-agent-pm` and ticket planning to `$bmad-agent-po`. |
| Disconnected | Offer `mad-openspec connect` for one initiative. For multiple candidates, list the reported paths and offer `mad-openspec connect --initiative <path>` for explicit selection. |
| Damaged source or conflict | Identify the file and diagnostic. Preserve the existing connection, links and tickets until the cause is resolved. |
| Unfinished story without a linked change | Suggest `$mad-openspec-prepare story N.M`. BMAD `in-progress` or `review` alone does not establish a link. |
| Active change, story `prepared` | No task progress is recorded. If approval is unknown or outdated, recommend reviewing and approving the change. After approval, suggest `$mad-openspec-apply story N.M`. A task list alone cannot confirm planning or approval. |
| Active change, story `in-progress` | Suggest resuming with `$mad-openspec-apply story N.M`, taking dependencies and approval into account. |
| All tasks complete, change open | If implementation checks are unknown or failed, recommend completing the applicable tests, lint, type checks and build. Once passing checks are confirmed, suggest `$mad-openspec-close <change-id>` with the ID from status. |
| Story closed | Report completion and offer a choice of unfinished stories. For `summary.stage: complete`, report that all stories are closed according to the available data. Release and epic closure require separate evidence. |

When implementation is the next step, use the selected story's dependency state:

- **`blocked`** — List unfinished prerequisites from `blockedBy`, with titles and dependency chains. Recommend completing them first and keep the selected story in focus. Its change can still be prepared.
- **`unknown` or `invalid`** — Show the specific diagnostic and identify what source data needs clarification or correction. An empty `blockedBy` alone cannot establish readiness. Dependencies are unconfirmed before connect.
- **`ready`** — Recommend apply for an approved change. Apply must run a fresh `mad-openspec change check --story N.M --json` immediately before every start or resume.

Dependency state does not prevent prepare or close. For `attention` or `unknown`, base guidance on `issues` and `phase`. For `BMAD_UPDATE_PENDING` or `archived`, recommend fixing the reported BMAD issue and retrying close for the exact change ID. For `RECOVERY_REQUIRED`, recommend reviewing the evidence and following the recovery procedure in the installed package's `docs/usage.md`. A second archive or merge risks repeating the operation. For other errors, use the actual diagnostic. Keep implementation in the MadOpenSpec apply workflow. Avoid direct upstream OpenSpec apply or parallel BMAD development for the same story.

## Summarize project status

State what is ready, what remains and why the recommended action follows. Identify any unknown checks, approvals or early BMAD stages.

If several stories qualify, ask “Which story should we focus on?” Offer each story by its actual `storyId` and title. Selecting a story alone only focuses the recommendation. It never authorizes a command.

When the recommendation has a command, offer that exact command as a ready reply using the selected `storyId` or linked `changeId`. In ordinary chat, include “Stop here”. Wait for a separate action choice before handing off to the requested workflow.

For example, in ordinary chat, first ask:

> Which story should we focus on?
>
> 1. Story 1.2 — List teams
> 2. Story 1.4 — Invite a team member

A reply of `2` selects story 1.4. If it has no linked change, ask a new question:

> Story 1.4 has no OpenSpec change. Prepare it now?
>
> 1. `$mad-openspec-prepare story 1.4`
> 2. Stop here
