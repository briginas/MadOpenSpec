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

### Requirement: Verify the saved selection for inspection

Inspection SHALL check live migration and setup evidence and use only the saved local initiative. It MUST require stable, repeated confirmation of missing configuration without a registry, conflicting metadata or pending recovery before reporting `not-connected`. It MUST recheck all observations, including absences, before reporting success.

#### Scenario: Disconnected project with discoverable tickets
- **WHEN** the absence checks succeed even though local tickets exist
- **THEN** inspection returns `not-connected`, exit 0, missing connection and empty row and issue arrays without searching for initiatives

#### Scenario: Lost or invalid connection
- **WHEN** a registry survives a missing config, the config is malformed or access is denied
- **THEN** inspection returns `unavailable` with the applicable configuration or access diagnostic and no rows

#### Scenario: Live and historical guards
- **WHEN** a pending migration or live BMAD 6 installation is detected
- **THEN** inspection returns `unavailable` with `MIGRATION_PENDING` or `BMAD6_UNSUPPORTED` respectively
- **AND** historical migration documents alone do not block inspection

#### Scenario: Selection changes during the session
- **WHEN** the root binding, guards, saved selection or empty index changes between observations
- **THEN** inspection discards the result and reports `unavailable` with `SOURCE_CHANGED` for drift without consuming replacement data outside the acquired root

### Requirement: Restrict inspection to tested project configurations

For a saved connection the reader and CLI SHALL admit only supported combinations of CLI pin, schema 3 connection, schema 1 registry when present, local BMAD Method 7.2.1 repository store and local OpenSpec 2.1.1 built-in `spec-driven` layout. They MUST check saved paths, manifests, store settings and any setup receipt before reading tickets. This list MUST NOT relax workflow version checks.

#### Scenario: Missing or unlisted project pin
- **WHEN** a connected project lacks a CLI pin or its pin differs from the explicit inspection pin
- **THEN** the result is `unavailable` with `VERSION_MISMATCH`, recovery guidance and no rows

#### Scenario: Incompatible evidence under a candidate pin
- **WHEN** a fixture uses an external store, redirected schema, contradictory setup receipt or unsupported metadata version
- **THEN** inspection rejects the selection before reporting tickets or following redirects

### Requirement: Verify change ownership during inspection

Inspection SHALL report `linkState` as `linked` only for a unique match between the saved ticket, registry, change location and link marker. It MUST verify the index, scoped status key, leaf or confirmed absence, change ID, phase, path and input hash. It MUST expose `changeId`, `phase` and any applicable `archivePath` only for verified ownership.

#### Scenario: Same number and a new title
- **GIVEN** two initiatives contain 1.1 and the selected ticket owns active `story-1-1`
- **WHEN** the selected title changes without changing the ticket identity
- **THEN** the row remains `linked` to `story-1-1` with phase `active` and null `archivePath`
- **AND** the other initiative supplies no facts

#### Scenario: Migrated and native links
- **GIVEN** the same initiative contains migrated and native tickets
- **WHEN** inspection matches current ownership and checks the migrated link against its saved anchor, unique legacy key and original marker source
- **THEN** each valid link retains its own change ID and phase
- **AND** a verified archive location supplies its project-relative path without proving closure

#### Scenario: Conflicting ownership
- **WHEN** the ticket source, leaf, scoped key, exclusive location, marker source, ID, input hash, migration anchor or unique legacy mapping fails to match
- **THEN** the affected row has `unknown` ownership, null change fields and null tasks with a scoped conflict diagnostic
- **AND** independently verified tickets and links survive

#### Scenario: Registry-only identity
- **WHEN** a registry entry has no identifiable ticket in the selected index
- **THEN** inspection reports the discrepancy without adding a story or assigning its progress to another row

### Requirement: Distinguish absent links from missing evidence

Inspection MUST check the registry, migration claims and active and archive listings in the saved OpenSpec root before reporting `unlinked`. A directory name alone MUST NOT establish ownership. Inspection SHALL recheck positive and negative observations through the confined reader.

#### Scenario: Proven absence
- **GIVEN** the registry is absent or contains no entry for the ticket
- **WHEN** inspection rules out a matching active name, dated archive and migration claim
- **THEN** the story is `unlinked` with null change fields and null tasks

#### Scenario: Orphan or outstanding claim
- **WHEN** a matching active name, archive or migration claim lacks a registry entry, or a required listing cannot be verified
- **THEN** inspection reports `unknown` ownership and a diagnostic for each affected story without inferring a link or completion

#### Scenario: Corrupt registry with surviving tickets
- **GIVEN** the saved selection and ticket identities are verified
- **WHEN** the registry contains malformed JSON or a corrupt schema 1 structure
- **THEN** every row has `unknown` ownership with null change fields and tasks
- **AND** the report retains ticket facts and returns `partial` with `INVALID_REGISTRY` and exit 1

#### Scenario: Ownership evidence changes
- **WHEN** the registry, a listing or a marker changes between collection and verification
- **THEN** inspection reports `SOURCE_CHANGED` and invalidates ownership and progress for all consumers of the changed evidence
- **AND** an arriving registry invalidates earlier absence and a replaced marker affects only its consumers

### Requirement: Qualify inspection pins independently of workflow versions

The inspector MUST use the explicit packaged inspection pin independently of workflow upgrade eligibility. New releases MUST NOT require per-release parity exercises or approval. Public 0.8.0 SHALL admit only project pin 0.8.0. The 0.8.1 candidate SHALL admit only project pin 0.8.1 during independent qualification. Inspection SHALL preserve ordinary command version checks, machine values, exit codes, project languages and records.

#### Scenario: Candidate pin
- **GIVEN** a connected fixture uses project pin `0.7.1` with the required local toolchain
- **WHEN** the maintainer reviews eligibility for the historical private trial
- **THEN** the evidence compares ticket identity, declarations, readiness, blockers, progress and closure with trusted expectations including migrated links
- **AND** a missing comparison, discrepancy or outstanding approval keeps the combination outside the supported list

#### Scenario: Version refusal
- **GIVEN** the connection has a missing or unlisted pin
- **WHEN** the installed inspector reads it on a supported host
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

#### Scenario: Keep the runtime pin after an unattended release
- **WHEN** a project still uses the previous workflow pin and the new inspector requires its own version
- **THEN** inspection refuses the older pin until an explicit project update
- **AND** publication and installation do not rewrite projects
