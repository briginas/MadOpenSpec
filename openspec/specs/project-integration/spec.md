# project-integration Specification

## Purpose

Connect MadOpenSpec to an existing BMAD and OpenSpec project, verify tool versions, and safely record source paths and links between artifacts.

## Requirements

### Requirement: Explicit connection to an existing project

`connect` SHALL validate an existing local BMAD 7.2.1 initiative and local OpenSpec root and save their relative paths and version pins. It MUST preserve an existing selection and leave tickets, links and specifications untouched.

#### Scenario: Connect a valid project
- **WHEN** the user supplies existing paths and supported versions
- **THEN** the CLI saves the configuration in `.mad-openspec/` and reports its location
- **AND** the BMAD and OpenSpec planning documents retain their original content

#### Scenario: OpenSpec has not been initialized
- **WHEN** the user runs `connect` in a project without a valid local OpenSpec root
- **THEN** the CLI reports an error without creating a new OpenSpec root

#### Scenario: Connect without installing
- **WHEN** the project has exactly one eligible initiative and the user omits `--initiative`
- **THEN** the CLI validates and records that initiative and the default or supplied `--openspec-root` without installing or updating components

#### Scenario: Missing backlog
- **WHEN** no eligible initiative or required ticket index exists
- **THEN** the command identifies the missing source
- **AND** it creates neither a placeholder backlog nor an integration configuration

#### Scenario: Legacy command name
- **WHEN** the user runs `mad-openspec init`
- **THEN** the CLI exits with 2 and directs the user to `mad-openspec connect`
- **AND** it performs neither connection nor installation

#### Scenario: Connect an existing ticket tree
- **WHEN** the developer selects a compatible local initiative with `connect --initiative <path>`
- **THEN** the CLI saves the version pins and project-relative source paths and reports the selected initiative
- **AND** tickets, plans, registry links and OpenSpec content remain unchanged

### Requirement: Verify tool compatibility

The CLI MUST verify the local BMAD Method 7.2.1 repository ticket interface and OpenSpec 2.1.1 with the local `spec-driven` schema before connection. Incompatible, missing or external tools or stores MUST produce diagnostics before writes.

#### Scenario: Unsupported BMAD version
- **WHEN** the installed BMAD version is unknown or differs from 7.2.1
- **THEN** the CLI refuses the operation before writing and preserves applicable upgrade or recovery guidance

#### Scenario: Root redirects to an external store
- **WHEN** OpenSpec resolves the supplied path to a different root
- **THEN** the CLI reports the unsupported configuration and writes nothing there

#### Scenario: Incompatible ticket interface
- **GIVEN** a BMAD 7 installation with missing or incompatible ticket tooling
- **WHEN** the developer connects the initiative
- **THEN** the CLI identifies the failed compatibility check and preserves the existing configuration

### Requirement: Stable story IDs and link registry

The CLI SHALL resolve `N.M` within the saved initiative by epic and entry, independently of title. Each link MUST retain the owning index, scoped `statusKey`, automatically resolved `storyFile` when present, change ID and eventual archive path. The CLI MUST verify original migration evidence separately and never transfer ownership.

#### Scenario: Title of a linked story changes
- **WHEN** the user inspects the link for the original story ID
- **THEN** it identifies the same change regardless of the new title

#### Scenario: Ambiguous BMAD record
- **WHEN** no unique ticket matches the recorded identity or the same number belongs to another initiative
- **THEN** the CLI refuses reuse and preserves the connection, registry and change

### Requirement: Safe writes and interruption recovery

The CLI MUST confine writes to the configured project after resolving symlinks, serialize modifications, and protect the registry against partial JSON writes. On retry, it SHALL recognize incomplete steps and preserve existing documents.

#### Scenario: Destination outside the project
- **WHEN** a capability path, artifact path, or symlink leads outside the allowed project
- **THEN** the CLI rejects the operation before writing to that path

#### Scenario: Concurrent modifications
- **WHEN** another modifying command holds the project lock
- **THEN** the second command reports the lock conflict without applying its changes

#### Scenario: Corrupt registry
- **WHEN** the registry exists but cannot be read or fails structural validation
- **THEN** the CLI reports corruption and preserves the file without replacing it with an empty registry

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

### Requirement: Select a local BMAD 7 initiative

The CLI SHALL use the BMAD 7.2.1 ticket interface for a repository store inside the project. It MUST bind every lookup to the saved initiative, epic ID and entry ID. It MUST reject ambiguous selection, conflicting ownership and paths outside the project before persisting a connection.

#### Scenario: Same number in two initiatives
- **GIVEN** two candidate initiatives both contain 1.2 and neither is selected
- **WHEN** the developer runs `connect`
- **THEN** the CLI lists the candidates, requests `--initiative <path>` and writes nothing
- **AND** an explicit valid selection resolves 1.2 only within that initiative

#### Scenario: Existing connection or link
- **GIVEN** the project has a saved connection or an existing link for another source
- **WHEN** discovery changes or a developer requests a conflicting initiative
- **THEN** the CLI retains the saved selection and rejects conflicting requests without reassigning links
- **AND** a link for the same number in another initiative never supplies progress or closure evidence

#### Scenario: Unsupported store or escaping source
- **GIVEN** the effective store is an external tracker or an initiative source resolves outside the project through a symlink
- **WHEN** the developer attempts connection or inspection
- **THEN** the CLI identifies the unsupported store or path, makes no changes and cannot report readiness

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

### Requirement: Reject retired document options

The CLI MUST omit retired document options from help and reject them as invalid arguments before changing any project files.

#### Scenario: Retired connection flags
- **WHEN** a caller passes `--epics`, `--sprint-status` or `--bmad-manifest` to `connect`, including alongside a valid initiative
- **THEN** the CLI exits with 2 and leaves the project snapshot unchanged

#### Scenario: Manual leaf override
- **WHEN** a caller passes `--story-file` to `change create`
- **THEN** the CLI exits with 2 without creating a link or changing any files
