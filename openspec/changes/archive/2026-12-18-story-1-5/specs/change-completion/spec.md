# Spec Delta

## ADDED Requirements

### Requirement: Verify migrated links against original change evidence

Migration SHALL preserve each change ID, input hash, phase, marker and task progress. It MUST keep archive paths, archived bytes and receipts intact and verify original marker ownership separately from the live BMAD 7 ticket identity.

#### Scenario: Resume an active change
- **GIVEN** an active link has manual edits and partially completed tasks
- **WHEN** the owner migrates and resumes the approved change after a fresh successful check
- **THEN** the same change and task list are available without regeneration
- **AND** normal close verifies the archive and completes only the selected BMAD 7 plan

#### Scenario: Verify a closed change
- **GIVEN** a story was closed before migration and later changes updated its main specs
- **WHEN** the owner migrates, checks a dependent story and retries close
- **THEN** the original archive, marker, receipt, task counts and current done plan confirm completion
- **AND** the retry does not rewrite files or repeat the archive

#### Scenario: Damaged evidence
- **GIVEN** a marker, receipt, archive or ticket identity cannot be verified
- **WHEN** migration checks the project
- **THEN** the CLI reports the discrepancy and preserves all links without accepting the damaged evidence
