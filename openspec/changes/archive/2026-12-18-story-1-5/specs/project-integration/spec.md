# Spec Delta

## ADDED Requirements

### Requirement: Preview and coordinate a connected BMAD migration

MadOpenSpec SHALL provide a read-only preview before and after the BMAD 7.2.1 document migration. It SHALL capture the verified BMAD 6 baseline only on explicit request and leave document conversion to BMAD. Only an explicit, verified finalization MAY switch the connection.

#### Scenario: Preview before conversion
- **GIVEN** a connected BMAD 6.12.4 project
- **WHEN** the operator previews migration
- **THEN** the report lists expected story mappings by ID and sprint key, affected paths, pending verification and blockers
- **AND** no file, lock, backup or ticket is created or modified

#### Scenario: Record the baseline
- **GIVEN** the source and links are consistent
- **WHEN** the operator starts migration
- **THEN** MadOpenSpec records the source evidence, statuses, dependency results and link evidence needed for recovery and comparison
- **AND** the original connection remains in place and the operator receives instructions for the BMAD step

#### Scenario: Preview the converted project
- **GIVEN** BMAD has converted the documents and installed its supported local runtime
- **WHEN** the operator previews finalization for one initiative
- **THEN** the report shows the actual mapping, affected files and any discrepancies without writing
- **AND** a successful preview alone leaves the original connection and registry intact

### Requirement: Match migrated stories to their original sources

Migration SHALL require a unique match for every original story using its exact sprint key in `v6_key`, its numeric epic and story IDs, preserved source evidence and the selected local initiative. It MUST verify the mapped status and all links before switching any of them.

#### Scenario: Verified local mapping
- **GIVEN** a matching original backlog, sprint record and converted ticket
- **WHEN** the owner finalizes migration
- **THEN** the saved BMAD 7 connection and live registry paths identify the selected initiative and its ticket sources
- **AND** unlinked stories remain unlinked and title changes alone do not reassign any link

#### Scenario: Ambiguous or conflicting evidence
- **GIVEN** a required key is absent, repeated or assigned to a different ID, a source differs from the baseline or a status does not correspond
- **WHEN** the owner checks or finalizes the mapping
- **THEN** the report identifies the affected records and paths and no link is reassigned

#### Scenario: Unsafe operation
- **GIVEN** a link is mid-creation, pending archive recovery or awaiting a BMAD completion write, or the target is external
- **WHEN** the owner requests migration
- **THEN** the CLI explains which operation to resolve or source to correct before proceeding and preserves existing links

### Requirement: Recover an interrupted connection switch

MadOpenSpec SHALL persist enough evidence to resume a verified migration or restore the original connection with the matching BMAD 6 files. It MUST prevent competing writes and positive readiness decisions during an incomplete transition. Recovery MUST preserve unrelated edits and never repeat a document conversion, change creation or archive.

#### Scenario: Interrupted BMAD conversion
- **GIVEN** a baseline exists and BMAD has moved only some files
- **WHEN** the operator follows the documented recovery procedure
- **THEN** the operator can restore the matching BMAD 6 sources and resume the original workflow after verification
- **AND** an incomplete tree cannot be accepted as a converted project

#### Scenario: Interrupted publication
- **GIVEN** the process stops after writing only part of the verified target state
- **WHEN** the operator retries with the same evidence
- **THEN** the CLI recognizes already published files, finishes pending writes and verifies the complete result
- **AND** another retry preserves files and timestamps

#### Scenario: Conflicting edit
- **GIVEN** a tracked file matches neither the saved original nor the verified target
- **WHEN** the operator attempts recovery
- **THEN** the CLI identifies the conflict and preserves the file and recovery evidence
