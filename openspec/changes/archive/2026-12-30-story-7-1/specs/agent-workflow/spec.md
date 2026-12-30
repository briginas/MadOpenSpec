# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Select the next workflow step in chat

In ordinary chat, guide, prepare, apply and close SHALL ask plain-text questions with explicit choices, never call `request_user_input_async`, end the turn and wait for the next user message. Only an explicit choice in a reply SHALL authorize the offered action. Silence and suggested options MUST NOT count as consent. All four skills SHALL localize questions and prose choices, preserve exact commands and identifiers, and retain existing input behavior outside ordinary chat.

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
