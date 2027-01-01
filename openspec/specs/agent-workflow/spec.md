# agent-workflow Specification

## Purpose

Guide Codex through work on BMAD stories and OpenSpec changes. The agent and user make requirements and design decisions. The CLI performs the corresponding file and state operations.

## Requirements

### Requirement: Analysis before change creation

The preparation skill SHALL resolve the selected initiative, index entry, epic, optional leaf and existing plan. It MUST compare the ticket with related requirements, accepted specs and active changes, resolve material ambiguity with the user and obtain dependencies from `dependencies extract --json` without inferring edges.

#### Scenario: Prepare an existing story
- **WHEN** the user selects a story for implementation
- **THEN** the agent reads the context, prepares structured input, and calls the creation command for that story alone
- **AND** the agent extracts dependencies from the current backlog through the CLI and uses its diagnostics

#### Scenario: Use dependencies extracted by the CLI
- **WHEN** the CLI reports structured references and inherited epic gates
- **THEN** the agent uses those IDs, gates and known empty lists without registering its own graph
- **AND** other tickets and BMAD content remain untouched

#### Scenario: Unknown dependency field
- **WHEN** the CLI cannot establish a structured prerequisite or inherited gate
- **THEN** the agent identifies the affected ticket, source and diagnostic and asks for clarification through the ticket owner
- **AND** the agent retains uncertainty without inferring edges from order or prose

#### Scenario: Clarification in chat
- **WHEN** the user explains a dependency while structured references remain inconsistent
- **THEN** the agent keeps implementation on hold
- **AND** a fresh targeted check must confirm the corrected source

#### Scenario: Prepare a blocked story
- **WHEN** a prerequisite is unfinished or its evidence is uncertain
- **THEN** the agent can prepare or refine the linked change
- **AND** the agent explains the blocking chain or diagnostic before implementation

### Requirement: Change refinement and approval

After generation, the skill SHALL direct the agent to refine the specs, design, and tasks and present the change to the user before implementation. OpenSpec refinements MUST stay in the change. Changes to BMAD source requirements MUST go through their owning BMAD workflows before the linked change is refined against them.

#### Scenario: Refine a scenario in a change
- **WHEN** the agent refines a generated change
- **THEN** the agent records the refinements in OpenSpec and presents them for approval
- **AND** the agent leaves BMAD planning content unchanged

### Requirement: Single implementation workflow

The implementation skill SHALL hand the approved change to the existing OpenSpec apply workflow with an explicit change ID only after `change check --story <N.M> --json` succeeds. On any other result, the agent MUST stop before implementation. The agent MUST NOT run the BMAD build/dev workflow for the same story. The agent SHALL run application checks during implementation and record task completion in OpenSpec.

#### Scenario: Implement an approved change
- **WHEN** the user asks to implement a prepared change
- **THEN** the agent checks dependencies through the CLI and, on success, runs OpenSpec apply, verifies the result, and marks completed tasks
- **AND** the agent keeps a single implementation backlog in OpenSpec

#### Scenario: Incomplete prerequisite
- **WHEN** the CLI reports incomplete direct or transitive prerequisites
- **THEN** the agent stops before calling OpenSpec apply or editing code or the checklist
- **AND** the agent reports the prerequisite IDs, titles, states, and the order imposed by their dependencies
- **AND** the agent leaves selection of another story to the user

#### Scenario: Select a change by ID or context
- **WHEN** the user selects a change by ID, through conversation context, or as the only active linked change
- **THEN** the agent uses status to identify the exact story ID and runs the same dependency check
- **AND** the check can block implementation regardless of how the change was selected

#### Scenario: Resume implementation
- **WHEN** the developer asks to resume a partially implemented change
- **THEN** the agent repeats extraction and the check against the current backlog and prerequisite statuses
- **AND** a previous successful check does not authorize resumption

#### Scenario: Unknown or invalid dependencies
- **WHEN** the check fails, reports an unknown state, or returns an invalid response
- **THEN** the agent stops and reports the diagnostic and the action needed to resolve it
- **AND** prior approval, the `active` phase, and completed tasks cannot override the check

#### Scenario: Error confined to an unrelated branch
- **WHEN** extraction or status reports a problem with another story, but the selected story's link is confirmed and its targeted check returns `ready`
- **THEN** the agent can pass the approved change to OpenSpec apply
- **AND** the exit code from full-backlog extraction cannot substitute for the targeted check

### Requirement: Close and inspect state through the CLI

Skills SHALL use the CLI to close changes and inspect state. The agent MUST leave registry edits, BMAD status updates, and archive moves to the CLI. The CLI MUST NOT call an LLM or require a separate agent report at close.

#### Scenario: Close after implementation
- **WHEN** implementation and its checks are complete
- **THEN** the agent calls the CLI close command with the change ID and reports its actual result
- **AND** if close fails, the agent does not manually mark the story `done`

### Requirement: Story progress checklist

The CLI SHALL provide a read-only `change progress --story N.M` command for active linked stories. Each apply message reporting completion of one or more tasks MUST end with the command's fresh output in a plain text block after the task checkboxes have been updated.

#### Scenario: Render a partially implemented story
- **WHEN** the selected story has checked and unchecked OpenSpec tasks
- **THEN** the command prints `Story N.M progress · C of T complete`, one blank line and the task descriptions in source order
- **AND** every checked task has a ✓, the first unchecked task has a →, and each subsequent unchecked task has a ○, followed by a space and the original description

#### Scenario: Report completion of the last task
- **WHEN** all tasks have been checked
- **THEN** every row has a ✓ and the completed count equals the total

#### Scenario: Progress unavailable
- **WHEN** the active link cannot be confirmed, or the task list is unavailable or empty
- **THEN** the command exits unsuccessfully and provides an English diagnostic without printing a checklist
- **AND** the agent reports the diagnostic in place of the checklist

### Requirement: Close messages end with current epic progress
After a successful close, the agent SHALL report the outcome and end its message with fresh CLI output for the linked story's epic in a plain text block. It SHALL request the just-closed annotation when this operation completed closure, including a successful retry of a pending BMAD update.

#### Scenario: Successful story closure
- **WHEN** close succeeds for a previously open story
- **THEN** the final block includes the annotated story and every sibling from its epic

#### Scenario: Already closed
- **WHEN** close confirms an already closed story
- **THEN** the agent shows current epic progress without the just-closed annotation

#### Scenario: Pending closure or unavailable progress
- **WHEN** closure fails, including after archiving, or the follow-up epic view cannot be read
- **THEN** the agent ends with the diagnostic in place of the checklist and reports the actual close outcome

### Requirement: Select the next workflow step in chat

In ordinary chat, guide, prepare, apply and close SHALL ask plain-text questions with explicit numbered choices, never call `request_user_input_async`, end the turn and wait for the next user message. Only an explicit choice in a reply SHALL authorize the offered action. Silence and suggested options MUST NOT count as consent. All four skills SHALL localize questions and prose choices, preserve exact commands and identifiers, and retain existing input behavior outside ordinary chat.

#### Scenario: Choose a story or recommended action
- **WHEN** guide recommends an actionable command
- **THEN** it offers the exact command as a ready reply, with the option to stop in ordinary chat
- **AND** when several stories qualify, it first lists their IDs and titles and asks which story to focus on
- **AND** selecting only a story focuses the recommendation without authorizing the recommended command

#### Scenario: Approve or revise a validated plan
- **WHEN** prepare presents the validated plan for story N.M
- **THEN** it asks whether to approve that plan and start implementation, offering `$mad-openspec-apply story N.M` with the actual story ID or a request for revisions
- **AND** choosing apply approves that plan and starts apply with a fresh targeted dependency check
- **AND** requesting revisions returns to refinement and validation of the same change before another approval question

#### Scenario: Offer closure once after successful implementation
- **WHEN** apply has completed every task, all applicable checks have passed and the user has given any required acceptance
- **THEN** it asks once whether to run `$mad-openspec-close <changeId>` with the actual change ID or leave the change open
- **AND** in ordinary chat the question appears in the final report
- **AND** only an explicit close choice invokes close and leaving the change open ends apply
- **AND** partial progress, failed checks and unanswered offers do not trigger closure or repeated prompts

#### Scenario: Continue after closing a story
- **WHEN** close succeeds and project-wide status confirms unfinished stories
- **THEN** close reports the archive and BMAD outcome, then offers `$mad-openspec-guide` to choose another story or the option to stop
- **AND** only a guide choice starts project-wide story selection and stopping ends the workflow

#### Scenario: Finish the project
- **WHEN** close succeeds and all stories are complete
- **THEN** the workflow ends with the close report

#### Scenario: Preserve progress in a text-only client
- **WHEN** apply or close offers a next step in ordinary chat or another text-only client
- **THEN** the question and choices precede the final verbatim CLI output block or its read diagnostic
- **AND** the report ends the turn without any trailing prompt

#### Scenario: End the question turn even when a tool is available
- **WHEN** any of the four skills asks for a decision in ordinary chat with asynchronous input available
- **THEN** Codex presents the question and explicit alternatives as text without calling the tool
- **AND** Codex ends its turn and waits for the next user message without polling or taking the proposed action

#### Scenario: Leave an unanswered action pending
- **WHEN** an ordinary chat question goes unanswered even after a suggested or preselected answer is visible
- **THEN** Codex leaves the action pending regardless of elapsed time

#### Scenario: Clarify an ambiguous reply
- **WHEN** the next ordinary chat message does not clearly select an offered action
- **THEN** Codex does not invoke that action
- **AND** if the choice remains ambiguous, Codex asks for clarification and ends the turn again

#### Scenario: Preserve a failed or inconclusive close report
- **WHEN** closure fails or project status cannot confirm any unfinished story
- **THEN** close reports the outcome and any diagnostic without offering guide

#### Scenario: Ask without an asynchronous tool
- **WHEN** a skill needs a decision and asynchronous input is unavailable
- **THEN** it displays the same choices as text and waits for an explicit reply
- **AND** in ordinary chat the question ends the turn

#### Scenario: Preserve card selection outside ordinary chat
- **WHEN** any of the four skills asks a question outside ordinary chat with asynchronous input available
- **THEN** it uses `request_user_input_async` and waits for a submitted choice

#### Scenario: Preserve separate cards outside ordinary chat
- **WHEN** apply or close offers a next step outside ordinary chat with choice cards available
- **THEN** it keeps the report and its final CLI block or diagnostic intact and offers the choices in a separate card
- **AND** the selected action waits for a submitted reply

### Requirement: Handle changes to an approved story during apply

The apply skill SHALL distinguish implementation adjustments from changes to an agreed requirement or acceptance criterion. On a changed outcome it MUST pause implementation and task completion, state the old and new criterion and affected documents, and carry forward any explicit user decision.

#### Scenario: Repair the parser to meet the approved criterion
- **WHEN** the parser needs a fix to find a house in NSPD and confirm its cadastral number as agreed
- **THEN** the agent continues the current OpenSpec apply and verifies the existing criterion

#### Scenario: Accept a map outline and defer confirmation to scene creation
- **WHEN** the user decides that displaying a Yandex or OSM building outline suffices at lookup and that house confirmation is required separately at scene creation
- **THEN** the agent pauses code edits and task completion and records the changed criterion and affected BMAD and OpenSpec documents
- **AND** it uses the decision without asking the user to choose the behavior again

#### Scenario: Update affected BMAD sources
- **WHEN** a changed outcome affects the ticket, epic, PRD or architecture
- **THEN** the agent routes revisions through the installed BMAD 7 owners and pauses implementation and task completion
- **AND** apply leaves planning files untouched and identifies any blocked handoff

#### Scenario: Reconcile completed work and resume the same story
- **WHEN** the affected BMAD documents reflect the decision
- **THEN** the agent invokes prepare for the same story ID and refines requirements, design, tasks and verification in the existing linked change
- **AND** it retains work and completion marks supported by the revised criteria and reopens tasks needing changes
- **AND** after strict validation succeeds it presents the revised plan for approval
- **AND** only after approval does it invoke MadOpenSpec apply for the same story and require a fresh successful `mad-openspec change check --story N.M --json` before resuming OpenSpec implementation

### Requirement: Review and apply a BMAD 7 ticket

The agent SHALL resolve the selected ticket from the connected initiative, compare its requirements with accepted specs and present the linked change for review. It MUST obtain approval and a fresh successful targeted check before starting or resuming implementation. OpenSpec SHALL own implementation tasks throughout. These checks MUST precede the first checkbox edit for a repair after `all_done`. Upstream implementation of that repair SHALL wait for OpenSpec to confirm the reopened task.

#### Scenario: Insufficient ticket detail
- **GIVEN** an entry lacks enough evidence to establish its acceptance criteria
- **WHEN** the agent prepares the ticket
- **THEN** the agent asks for the missing criteria before generation and does not infer them from epic coverage

#### Scenario: Approval and readiness are independent
- **GIVEN** the selected ticket has a prepared change
- **WHEN** approval is absent or the current targeted check does not confirm `ready` for the selected story
- **THEN** the agent leaves implementation and task completion on hold even if BMAD lists the ticket as ready

#### Scenario: Start or resume an approved ticket
- **GIVEN** the current change is approved and its scoped link is verified
- **WHEN** a fresh `mad-openspec change check --story N.M --json` succeeds with `ready` for that ticket
- **THEN** the agent invokes OpenSpec apply for the verified change ID and tracks tasks there, confirming the sole pending task first when reopening a completed checklist for repair
- **AND** it leaves the BMAD plan untouched and runs the applicable project checks

#### Scenario: Guide a disconnected project
- **WHEN** guide finds multiple local initiatives and no selected connection
- **THEN** it lists the reported paths for explicit selection and offers the corresponding connect command without sprint discovery

#### Scenario: Approval no longer applies
- **WHEN** the agreed outcome changed after an earlier approval
- **THEN** apply waits for approval of the revised linked change and a new successful check for the same ticket before resuming

#### Scenario: Close an interrupted ticket
- **WHEN** the CLI reports a pending plan update after verified archive
- **THEN** close directs retry for the same change through MadOpenSpec and leaves the ticket tree and archive to the CLI

#### Scenario: Unverified repair request
- **GIVEN** a developer asks to repair a completed task
- **WHEN** the saved initiative, epic, ticket or active change link cannot be confirmed, or approval of the current plan is missing, outdated or unclear
- **THEN** apply pauses before editing code or checkboxes or calling upstream apply
- **AND** it reports the link problem or requests approval as appropriate

#### Scenario: Readiness changes before repair
- **GIVEN** a previous check succeeded for this story
- **WHEN** the fresh targeted check fails, reports blocked, unknown or invalid dependencies, returns malformed evidence or names another story
- **THEN** apply reports the problem and leaves code and marks untouched without invoking upstream apply

### Requirement: Reconcile BMAD 7 requirements and tickets with accepted behavior

The BMAD 7 product manager and product owner SHALL compare the request and current PRD or ticket with relevant main OpenSpec requirements and scenarios before creating or revising requirements, decomposing tickets or replanning. They MUST identify accepted behavior, remaining work and constraints, refresh stale comparisons and pause for a user decision on material ambiguity. Validation alone MUST leave source documents unchanged.

#### Scenario: Create or revise a PRD
- **WHEN** the PM receives a request that overlaps an accepted OpenSpec change
- **THEN** the PM cites the relevant requirements and carries only the outstanding delta and retained constraints into the proposed revision
- **AND** the same comparison informs any handoff to document facilitation

#### Scenario: Split or refine a ticket directly
- **WHEN** the PO receives an older ticket or PRD that omits an already accepted feature
- **THEN** the PO reconciles stale input through its owner before drafting or revising affected stories
- **AND** the resulting work excludes reimplementation and preserves applicable constraints in acceptance criteria

#### Scenario: Review or replan
- **WHEN** either agent finds conflicting product intent during validation or replanning
- **THEN** validation reports the discrepancy without edits and replanning pauses for clarification when the conflict changes the proposed work

#### Scenario: Plan before connection
- **WHEN** the team starts planning without a connected backlog
- **THEN** the agents use the setup OpenSpec root and continue ordinary planning when there are no relevant main specifications

### Requirement: Repair one completed task in the active change

After OpenSpec reports `all_done`, apply SHALL use an ordinary request to fix a described defect under an unchanged approved criterion to reopen exactly one matching task. It MUST verify the current task line before editing and confirm the resulting pending work before resuming the same change.

#### Scenario: Failure without a request
- **WHEN** a check fails without a request to fix the defect
- **THEN** apply preserves every task mark and withholds closure

#### Scenario: Unique match from a defect description
- **GIVEN** the active link and current plan approval are confirmed, the targeted check just returned valid `ready` evidence for that story with exit code 0, and native apply instructions show three completed tasks and `all_done`
- **WHEN** the user asks to fix a defect covered only by the second task under the approved criterion
- **THEN** apply selects that task without requiring its number or further permission to return the work
- **AND** it compares the current path, line, description and checked mark with the latest native instructions and clears only that mark
- **AND** unrelated edits, other marks, the link and BMAD records remain intact

#### Scenario: Clarify the intended repair
- **WHEN** the criterion is unclear or the defect matches zero or several tasks
- **THEN** apply asks which criterion or task applies before making any change
- **AND** in ordinary chat it gives explicit text choices and ends the turn even when cards are available
- **AND** resuming after clarification requires fresh link, approval and readiness checks

#### Scenario: The requested outcome changes
- **WHEN** the requested fix changes what passes the acceptance criterion
- **THEN** apply pauses code and checklist edits and routes affected sources to their BMAD owners
- **AND** prepare refines the existing change and obtains renewed approval after strict validation
- **AND** apply requires a fresh targeted check before resuming

#### Scenario: Conflicting task evidence
- **WHEN** the reported source location, description or checked mark disagrees with the current task file
- **THEN** apply stops before writing and reports the discrepancy

#### Scenario: Refresh native instructions
- **WHEN** apply clears the matched checkbox
- **THEN** it immediately requests fresh native apply instructions for the same change before handing work to upstream apply

#### Scenario: Confirm the reopened task
- **GIVEN** clearing the second mark changed progress from three of three to two of three
- **WHEN** fresh `openspec instructions apply --change <changeId> --json` for the same change reports `ready` with only the second task pending
- **THEN** apply invokes `openspec-apply-change` with the verified change ID
- **AND** after the repair the completed task returns native progress to three of three

#### Scenario: Unexpected work after reopening
- **WHEN** fresh instructions are unavailable, name another change, lack `ready` or show a different pending set
- **THEN** apply reports the discrepancy and stops before upstream implementation without editing further marks

### Requirement: Verify a repair before offering closure

A repair request SHALL cancel the previous closure offer. Apply MUST verify the original failure and all applicable checks. Where independent review applies, it MUST wait for a passing recheck followed by explicit user acceptance. Apply SHALL offer closure once when the repair qualifies and invoke close only on a separate explicit choice for that change.

#### Scenario: Check the reported failure
- **WHEN** apply verifies a repair
- **THEN** it reruns the original failing example against the approved criterion and runs applicable project checks and any requested review
- **AND** it reports actual results including failures and unavailable checks
- **AND** each task completion message ends with fresh verbatim `mad-openspec change progress --story N.M` output for the selected story or its read diagnostic

#### Scenario: Cancel an earlier offer
- **GIVEN** apply offered to close the active change
- **WHEN** the user requests repair instead of closing
- **THEN** apply cancels the offer and a reply to that cancelled offer cannot close the repaired change

#### Scenario: Incomplete repair verification
- **WHEN** tasks remain open or the original example, any required project check or a requested review is pending, unavailable or failing
- **THEN** apply reports the outcome without offering closure even if OpenSpec reports `all_done`

#### Scenario: Ordinary repair succeeds
- **GIVEN** an ordinary chat repair needs no independent review
- **WHEN** all tasks are complete and the original example, applicable checks and any requested review pass
- **THEN** apply offers close or leave open once before the final progress block or diagnostic and ends the turn
- **AND** a repeated completion report does not renew the offer

#### Scenario: Wait for review of the repair
- **GIVEN** the client requires independent review and all local work and checks have succeeded
- **WHEN** the independent recheck is pending or fails, or it passes without subsequent explicit user acceptance
- **THEN** apply withholds the closure offer even on repeated success reports

#### Scenario: Accept the repair before deciding whether to close
- **GIVEN** all tasks and required checks are complete and the repair passed independent recheck
- **WHEN** the user explicitly accepts the repair after that recheck
- **THEN** apply offers close or leave open once and keeps the change active until a separate explicit close choice
- **AND** neither acceptance nor another completion report invokes close or repeats the offer

### Requirement: Answer ordinary chat questions by number

In ordinary chat, each question with choices MUST list one option per line, numbered consecutively from 1. A reply consisting of one listed number SHALL select only the corresponding option of the current pending question. Exact commands and unambiguous text choices SHALL remain valid. Invalid or ambiguous selections MUST prompt numbered clarification without starting an action. A bare number without a pending question MUST NOT authorize any action.

#### Scenario: Number every ordinary chat choice
- **WHEN** guide, prepare, apply or close presents alternatives in ordinary chat, including a clarification
- **THEN** each choice appears on its own line with a consecutive number starting at 1 for that question
- **AND** the numbers are separate from exact commands, story IDs, task IDs and any required CLI output
- **AND** the same format applies whether or not the client supports cards

#### Scenario: Select the displayed position independently of the story ID
- **GIVEN** guide lists story 3.2 first and story 5.1 second with their titles
- **WHEN** the user replies with `2`
- **THEN** guide focuses its recommendation on story 5.1 as if the user had supplied that ID
- **AND** the command and stop choices start at 1 again and require a separate reply

#### Scenario: Use the same action and checks for a number or text
- **GIVEN** the current question offers a command as option 1 and a text alternative as option 2
- **WHEN** the user replies with `1` or `2`
- **THEN** the effect is identical to selecting that option by exact command or unambiguous wording
- **AND** the selection applies once and leaves all existing approval and readiness checks in force

#### Scenario: Clarify a number outside the list or multiple selections
- **GIVEN** a pending question has two choices
- **WHEN** the user replies with `0`, `3` or `1 or 2`
- **THEN** the agent takes no offered action and asks again with the numbered choices
- **AND** the turn ends and the agent waits for an explicit choice
- **AND** a question about option 1 does not select it

#### Scenario: Keep repair selection separate from a cancelled closure offer
- **GIVEN** the user returned work for repair and apply asks which task matches the defect
- **WHEN** the user selects a task by its displayed option number
- **THEN** the reply resolves only the task selection and cannot authorize closure
- **AND** apply checks the active link, current approval and fresh readiness again before resuming
- **AND** a failed check leaves code and task marks untouched

#### Scenario: Ignore a bare number after an answer or cancellation
- **GIVEN** the last question was answered or cancelled and no other question is pending
- **WHEN** the user sends a number from that list
- **THEN** the agent neither invokes nor repeats an action on the strength of that number
