# Spec Delta

## MODIFIED Requirements

### Requirement: Pin and explicitly update the project CLI version

Connections SHALL pin the CLI version. Workflow commands MUST reject missing or mismatched pins with recovery instructions. Update SHALL support native and migrated BMAD 7 projects from 0.5.0, 0.5.1 and 0.6.0 with or without setup receipts. MadOpenSpec 0.8.0 SHALL also support explicit update of native and migrated 0.7.1 BMAD 7 projects. MadOpenSpec 0.8.1 SHALL support explicit update of native and migrated BMAD 7 projects from 0.5.0, 0.5.1, 0.6.0, 0.7.0, 0.7.1 and 0.8.0.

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

#### Scenario: Upgrade native and migrated projects from 0.7.1
- **GIVEN** native and migrated BMAD 7 projects use CLI pin 0.7.1
- **WHEN** the maintainer previews, applies and repeats the update with the installed 0.8.0 package
- **THEN** preview leaves the project unchanged and the update records the 0.8.0 pin and refreshes the managed skills and setup receipt where applicable
- **AND** the update preserves languages, links, migration anchors, archive receipts, progress and blocker evidence
- **AND** the repeat has no pending writes

#### Scenario: Update a 0.8.0 project to 0.8.1
- **GIVEN** a native or migrated BMAD 7 project is pinned to 0.8.0 and its managed skills have their released contents
- **WHEN** the maintainer previews, applies and repeats the update with the installed 0.8.1 candidate
- **THEN** preview lists intended writes and leaves the project unchanged
- **AND** the update records the 0.8.1 pin and refreshes the managed skills and setup receipt where applicable
- **AND** the update preserves languages, links, migration anchors, archive receipts, progress and blocker evidence
- **AND** the repeat lists no pending writes

### Requirement: Qualify inspection pins independently of workflow versions

Each inspection pin MUST have recorded parity on trusted reference copies and maintainer approval before public admission. Public 0.8.0 SHALL admit only project pin 0.8.0. The 0.8.1 candidate SHALL admit only project pin 0.8.1 during independent qualification. Inspection SHALL preserve ordinary command version checks, machine values, exit codes, project languages and records.

#### Scenario: Candidate pin
- **GIVEN** a connected fixture uses project pin `0.7.1` with the required local toolchain
- **WHEN** the maintainer reviews eligibility for the historical private trial
- **THEN** the evidence compares ticket identity, declarations, readiness, blockers, progress and closure with trusted expectations including migrated links
- **AND** a missing comparison, discrepancy or outstanding approval keeps the combination outside the supported list

#### Scenario: Version refusal
- **GIVEN** the connection has a missing or unlisted pin
- **WHEN** the installed inspector reads it on a qualified host
- **THEN** it returns `unavailable`, `VERSION_MISMATCH`, recovery guidance, exit 1 and no rows without changing the pin

#### Scenario: Ordinary commands
- **GIVEN** the same trusted fixtures run through the baseline and candidate workflow commands
- **WHEN** the maintainer compares results
- **THEN** ordinary status retains discovery and schema 1, targeted checks still exit 1 for blockers and existing version refusals and stored formats remain intact

#### Scenario: Public candidate pin
- **GIVEN** native and migrated reference fixtures have been explicitly updated to 0.8.0 with the required local toolchain
- **WHEN** the maintainer reviews eligibility for the exact public candidate
- **THEN** the evidence compares ticket identity, declarations, readiness, blockers, progress and closure with trusted expectations including migrated links
- **AND** a missing comparison, discrepancy or outstanding approval keeps the combination outside the supported list

#### Scenario: Private trial pin remains separate
- **GIVEN** 0.7.1 passed qualification for a separate historical private installation
- **WHEN** the public 0.8.0 inspector reads a connection still pinned to 0.7.1
- **THEN** it returns unavailable with VERSION_MISMATCH, exit 1 and no rows

#### Scenario: Inspect projects explicitly updated to 0.8.1
- **GIVEN** trusted native and migrated projects have been explicitly updated from 0.8.0 to 0.8.1 with the required local toolchain
- **WHEN** the installed 0.8.1 candidate inspects them on the qualification Mac
- **THEN** the report agrees with trusted ticket identity, progress, blockers and closure evidence
- **AND** read-only inspection leaves project files and metadata unchanged

#### Scenario: Refuse older inspection pins in the 0.8.1 candidate
- **GIVEN** a connected project uses a 0.8.0 or 0.7.1 pin and a matching setup receipt when present
- **WHEN** the installed 0.8.1 candidate inspects it on the qualification Mac before explicit update
- **THEN** the report is unavailable with VERSION_MISMATCH, exit 1 and no rows
