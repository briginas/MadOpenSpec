# Spec Delta

## MODIFIED Requirements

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
- **WHEN** apply has completed every task and all applicable checks have passed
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
