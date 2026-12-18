# Spec Delta

## ADDED Requirements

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
