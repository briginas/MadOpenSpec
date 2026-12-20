# Spec Delta

## ADDED Requirements

### Requirement: Refuse legacy projects before workflow operations

The CLI MUST reject BMAD 6 projects before installation, connection, workflow work or update. Legacy evidence takes precedence over ordinary pin advice. Help and version remain available.

#### Scenario: Independent evidence
- **WHEN** the connection, setup receipt or installed manifest alone identifies BMAD 6
- **THEN** text and supported JSON diagnostics identify the source and the 0.5.1 route, including the connection prerequisite, without writes

#### Scenario: Conflicting evidence
- **WHEN** current installations disagree or metadata is damaged
- **THEN** the CLI reports a conflict without guessing or writing

#### Scenario: Historical files
- **WHEN** only archived sources, backups or completed migration records point to BMAD 6
- **THEN** these records do not block BMAD 7 operations

#### Scenario: Former command
- **WHEN** a user invokes migrate
- **THEN** the CLI rejects the unavailable command without conversion and omits it from current help

### Requirement: Guard an unfinished migration

The CLI MUST preserve pending evidence, refuse writes and withhold positive readiness before and after a connection switch. It SHALL check before operations, under the write lock and during source rechecks.

#### Scenario: Pending or damaged journal
- **WHEN** pending.json exists even with a BMAD 7 connection
- **THEN** the CLI preserves all files and directs investigation and recovery to the originating CLI

#### Scenario: Concurrent start
- **WHEN** the journal appears during inspection
- **THEN** the result cannot authorize work

## MODIFIED Requirements

### Requirement: Pin and explicitly update the project CLI version

Connections SHALL pin the CLI version. Workflow commands MUST reject missing or mismatched pins with recovery instructions. Update SHALL support native and migrated BMAD 7 projects from 0.5.0 and 0.5.1 with or without setup receipts.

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

## REMOVED Requirements

### Requirement: Preview and coordinate a connected BMAD migration

**Reason**: The 0.6.0 CLI refuses legacy projects and no longer converts documents or publishes migration state.

**Migration**: Use 0.5.1 for new migrations. Recover pending work with its originating CLI and verify the resulting local initiative before upgrading.

### Requirement: Match migrated stories to their original sources

**Reason**: The 0.6.0 CLI refuses legacy projects and no longer converts documents or publishes migration state.

**Migration**: Use 0.5.1 for new migrations. Recover pending work with its originating CLI and verify the resulting local initiative before upgrading.

### Requirement: Recover an interrupted connection switch

**Reason**: The 0.6.0 CLI refuses legacy projects and no longer converts documents or publishes migration state.

**Migration**: Use 0.5.1 for new migrations. Recover pending work with its originating CLI and verify the resulting local initiative before upgrading.

### Requirement: BMAD 6 adapter compatibility

**Reason**: The 0.6.0 CLI refuses legacy projects and no longer converts documents or publishes migration state.

**Migration**: Use 0.5.1 for new migrations. Recover pending work with its originating CLI and verify the resulting local initiative before upgrading.

### Requirement: Migrate project-local OpenSpec installations

**Reason**: The 0.6.0 CLI refuses legacy projects and no longer converts documents or publishes migration state.

**Migration**: Use 0.5.1 for new migrations. Recover pending work with its originating CLI and verify the resulting local initiative before upgrading.
