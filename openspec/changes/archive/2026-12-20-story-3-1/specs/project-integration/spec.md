# Spec Delta

## MODIFIED Requirements

### Requirement: Pin and explicitly update the project CLI version

Connections SHALL pin the CLI version. Workflow commands MUST reject missing or mismatched pins with recovery instructions. Update SHALL support native and migrated BMAD 7 projects from 0.5.0, 0.5.1 and 0.6.0 with or without setup receipts.

#### Scenario: Existing connected project
- **WHEN** an eligible project updates
- **THEN** the CLI refreshes managed skills and pins while retaining the initiative, OpenSpec root, settings, ticket tree, registry and active and archived changes

#### Scenario: Different release
- **WHEN** an unsupported pin is present
- **THEN** status, targeted checks and update including preview stop with version recovery instructions

#### Scenario: Repeat or preview an update
- **WHEN** the operator previews or repeats an update
- **THEN** preview lists the actual intended writes and retry lists none after success, with no persistent changes or timestamp updates

#### Scenario: Modified skill
- **WHEN** a managed skill contains local edits
- **THEN** update identifies the conflicting path before replacing any files

#### Scenario: Upgrade the English workflow skills from 0.6.0
- **GIVEN** a supported BMAD 7 project pinned to 0.6.0 with the original MadOpenSpec skills
- **WHEN** the maintainer previews and applies the update
- **THEN** the preview reports the managed replacements without modifying files
- **AND** the update recognizes the unmodified skills, installs the English instructions and retains project language preferences
- **AND** a subsequent preview reports no pending writes
