# change-completion Specification

## Purpose

Close an implemented change with a command that updates the main specs and records story completion, including when an interruption requires a retry.

## Requirements

### Requirement: Preconditions for closing a change

Close SHALL verify a single valid story link, an accessible BMAD record, the required artifacts for the supported schema, a nonempty list of fully completed tasks, and a successful `openspec validate --strict`. Failure of any precondition SHALL stop close before archiving.

#### Scenario: Incomplete tasks
- **WHEN** at least one tracked task is unchecked
- **THEN** the CLI lists the blockers without archiving or updating BMAD

#### Scenario: Missing required artifact
- **WHEN** a required artifact is missing or the task file is empty
- **THEN** close reports an error even if the other files exist

#### Scenario: Strict validation fails
- **WHEN** OpenSpec reports an error or warning that fails strict validation
- **THEN** close keeps the change active and reports the OpenSpec diagnostic

### Requirement: Run project checks during implementation

Close MUST NOT run tests, lint, type checking, or builds, require an agent acceptance report, or certify that these checks passed. Its preconditions SHALL cover only artifact readiness and the correctness of the close operation.

#### Scenario: Change meets the close preconditions
- **WHEN** all close preconditions are met
- **THEN** close proceeds to archiving without invoking project test or build commands

### Requirement: Archive before marking a story complete

The CLI SHALL use standard OpenSpec archive and verify synchronization, archive location, marker, files and task counts before persisting a receipt. Only then MAY it set the selected ticket plan to `done`. It MUST preserve all other BMAD content and verify the resulting ticket before recording `closed`.

#### Scenario: Successful close
- **WHEN** OpenSpec confirms archive and synchronization and the CLI verifies the evidence
- **THEN** the CLI records the actual archive path and receipt before completing the linked plan
- **AND** the epic, index, leaf, sibling plans and existing plan body remain unchanged

#### Scenario: Archive error or conflict
- **WHEN** OpenSpec has not confirmed both the spec update and the archive operation
- **THEN** the CLI reports an error without marking the story complete

#### Scenario: Failure after verified archival
- **WHEN** the plan write fails after the receipt is durable
- **THEN** the link stays archived and reports the pending BMAD update
- **AND** retry verifies ownership, receipt and required main specs and only finishes pending writes without a second archive

### Requirement: Resume incomplete close operations

The CLI MUST retain enough information to distinguish the archive step from the BMAD update. After a confirmed archive, retrying close SHALL complete only the remaining writes without reapplying the delta. If archive success cannot be verified after a failure, the CLI SHALL report that recovery is needed without declaring completion.

#### Scenario: Failure after archiving
- **WHEN** the change was successfully archived but the BMAD write did not finish
- **THEN** retrying close verifies the archive and completes the status and registry updates
- **AND** it does not invoke archiving again for that change

#### Scenario: Change already closed
- **WHEN** the user retries close and the archive and `done` status are consistent
- **THEN** the CLI reports the completed operation without modifying files

### Requirement: Complete only the archived BMAD 7 ticket

Close SHALL verify the selected ticket and the standard close preconditions. Only after persisting verified archive and synchronization evidence SHALL it set the selected plan status to `done`, preserving other plan content and all other BMAD records. It MUST confirm the resulting ticket state before recording `closed`.

#### Scenario: Close cannot be confirmed
- **GIVEN** an unfinished ticket with a linked change
- **WHEN** tasks are incomplete, strict validation fails or archive synchronization is unconfirmed
- **THEN** close leaves the ticket tree unchanged
- **AND** failed preconditions prevent archiving and an uncertain archive outcome requires recovery

#### Scenario: Complete an existing plan
- **GIVEN** the selected ticket owns a plan with metadata and review notes
- **WHEN** close confirms the archive and main spec synchronization
- **THEN** only the status of that plan changes to `done`
- **AND** the registry retains the verified archive path, hashes and completed task counts for that link

#### Scenario: Complete a ticket without a plan
- **GIVEN** the selected ticket has no plan and its destination is unoccupied
- **WHEN** close has persisted the verified receipt
- **THEN** the CLI creates one minimal plan for the selected entry and verifies `done`
- **AND** the index, optional story file, epic and other tickets remain unchanged

#### Scenario: Concurrent plan change
- **GIVEN** the plan changes or an unexpected file appears at its destination during close
- **WHEN** the CLI rechecks the target before writing
- **THEN** it reports the conflict and preserves the newer content
- **AND** a confirmed archive remains recorded for retry

### Requirement: Resume BMAD 7 completion from a verified receipt

A retry after a confirmed archive MUST verify the receipt and ticket ownership, finish only pending writes and never archive the change again. Unverifiable evidence MUST prevent completion.

#### Scenario: Interrupted before or after the plan write
- **GIVEN** the registry has an archived receipt and the final registry update did not finish
- **WHEN** the developer retries close with valid evidence
- **THEN** the CLI completes a pending plan update once or preserves an already completed plan without rewriting it
- **AND** it records `closed` without reapplying the delta and subsequent consistent retries write nothing

#### Scenario: Evidence no longer matches
- **GIVEN** an archived change has pending completion
- **WHEN** the archive, required main spec hashes or selected ticket identity cannot be verified
- **THEN** the CLI reports the discrepancy without changing the plan, declaring closure or repeating the archive

### Requirement: Verify migrated links against original change evidence

Upgrades MUST preserve change IDs, input hashes, phases, original source hashes, task progress, archive paths, bytes and receipts. Verify the original marker independently of current ticket ownership, including the scoped key, index, leaf and unique legacy key for migrated links.

#### Scenario: Resume an active change
- **WHEN** the owner resumes an upgraded change after approval and a fresh check
- **THEN** manual edits and task counts survive and close archives once and completes only the selected plan

#### Scenario: Verify a closed change
- **WHEN** later changes update main specs and a dependent is checked or close retried
- **THEN** the original marker, archive, receipt, task counts and current done plan confirm completion without rewriting or archiving again

#### Scenario: Damaged evidence
- **WHEN** an ownership anchor, marker, receipt, archive or ticket identity is missing, duplicated or substituted
- **THEN** the affected link cannot authorize work or close and its evidence stays intact

#### Scenario: New ticket
- **WHEN** a new story in a migrated initiative has no legacy key
- **THEN** it can use the normal ticket workflow
