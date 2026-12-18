# Spec Delta

## ADDED Requirements

### Requirement: BMAD 6 adapter compatibility

MadOpenSpec SHALL use a shared adapter for BMAD 6.12.4 story identity, source evidence, declared dependencies, current statuses and completion writes. MadOpenSpec SHALL retain approval, readiness decisions and archive verification.

#### Scenario: Inspect and prepare an existing project
- **GIVEN** a BMAD 6.12.4 project with existing story links
- **WHEN** a developer inspects status, extracts dependencies, checks a story or prepares a change
- **THEN** the CLI preserves text, JSON, exit codes, source paths and hashes, exact status keys and registry schema 1
- **AND** the project requires no migration or installer change

#### Scenario: Reject unreliable source evidence
- **WHEN** BMAD records are malformed, ambiguous or change during a check or guarded write
- **THEN** the CLI preserves the existing diagnostics and conflict checks
- **AND** read-only commands leave project files unchanged and conflicting writes do not overwrite concurrent edits

#### Scenario: Resume completion after an interruption
- **GIVEN** a verified archive with pending BMAD writes
- **WHEN** the developer retries close
- **THEN** MadOpenSpec verifies the receipt and uses the adapter to finish only pending updates to the selected sprint entry and registered story file
- **AND** the CLI preserves unrelated records and records closure without a second archive
