# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
