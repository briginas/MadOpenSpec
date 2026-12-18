# project-integration Specification

## Purpose

Connect MadOpenSpec to an existing BMAD and OpenSpec project, verify tool versions, and safely record source paths and links between artifacts.

## Requirements

### Requirement: Explicit connection to an existing project

For BMAD 6.12.4, `connect` SHALL record the existing `epics.md` backlog, `sprint-status.yaml` and manifest paths, resolving omitted document paths from effective BMAD configuration including overrides. For BMAD 7.2.1, it SHALL record one existing local repository initiative. In both cases it SHALL record the local OpenSpec root and validate sources and tool compatibility without installing tools or creating BMAD files.

#### Scenario: Connect a valid project
- **WHEN** the user supplies existing paths and supported versions
- **THEN** the CLI saves the configuration in `.mad-openspec/` and reports its location
- **AND** the BMAD and OpenSpec planning documents retain their original content

#### Scenario: OpenSpec has not been initialized
- **WHEN** the user runs `connect` in a project without a valid local OpenSpec root
- **THEN** the CLI reports an error without creating a new OpenSpec root

#### Scenario: Connect without installing
- **WHEN** the user omits document paths, the BMAD configuration identifies one valid epics file and sprint status file, and the tools are compatible
- **THEN** the command validates the documents and records their paths without installing or updating components

#### Scenario: Missing backlog
- **WHEN** the user runs `connect` before creating the required documents
- **THEN** the command returns an error listing the missing sources
- **AND** it creates neither a placeholder backlog nor an integration configuration

#### Scenario: Legacy command name
- **WHEN** the user runs `mad-openspec init`
- **THEN** the CLI exits with 2 and directs the user to `mad-openspec connect`
- **AND** it performs neither connection nor installation

#### Scenario: Connect an existing ticket tree
- **GIVEN** a compatible BMAD 7.2.1 repository store with one selected initiative
- **WHEN** the developer runs `connect` without BMAD 6 documents
- **THEN** the CLI saves the version pins and project-relative source paths and reports the selected initiative
- **AND** tickets, plans, registry links and OpenSpec content remain unchanged

### Requirement: Verify tool compatibility

The CLI MUST support BMAD 6.12.4 and local BMAD 7.2.1 repository stores for connection and inspection. Both integrations MUST use OpenSpec 2.1.1 with the `spec-driven` schema. Before modifying the project, it SHALL verify the actual versions and the local OpenSpec root. An incompatible or unknown version, an external tracker or an external OpenSpec store SHALL stop the write and produce a diagnostic.

#### Scenario: Unsupported BMAD version
- **WHEN** the installed BMAD version is neither 6.12.4 nor 7.2.1
- **THEN** a command that would modify the project fails before writing

#### Scenario: Root redirects to an external store
- **WHEN** OpenSpec resolves the supplied path to a different root
- **THEN** the CLI reports the unsupported configuration and writes nothing there

#### Scenario: Incompatible ticket interface
- **GIVEN** a BMAD 7 installation with missing or incompatible ticket tooling
- **WHEN** the developer connects the initiative
- **THEN** the CLI identifies the failed compatibility check and preserves the existing configuration

### Requirement: Stable story IDs and link registry

The CLI SHALL identify each story by its `N.M` ID, unique within the connected BMAD 6 backlog or selected BMAD 7 initiative and independent of the title. The registry SHALL record the story ID, source document, exact BMAD 6 status key or scoped BMAD 7 ticket identity, change ID, and actual archive path after close. A linked ID cannot be reassigned to another story.

#### Scenario: Title of a linked story changes
- **WHEN** the user inspects the link for the original story ID
- **THEN** it identifies the same change regardless of the new title

#### Scenario: Ambiguous BMAD record
- **WHEN** zero or multiple keys in `development_status` match the source story
- **THEN** a command that would modify the project reports the error without selecting a key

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

### Requirement: Resolve source paths from BMAD configuration

On the first BMAD 6 connection, `connect` SHALL resolve omitted document paths from the effective BMAD configuration, including overrides. It SHALL locate epics under `planning_artifacts` and sprint status under `implementation_artifacts`, and validate a sole candidate before connecting. Missing sources SHALL produce an error. Ambiguous results SHALL require explicit paths without an interactive prompt. Configuration errors MUST NOT trigger a fallback to default paths.

#### Scenario: Custom directories and overrides
- **WHEN** the user omits paths and the effective BMAD configuration points to custom directories with one epics file and one sprint status file
- **THEN** connect validates those files and connects the backlog
- **AND** it reports the resolved paths and how it determined them

#### Scenario: Multiple candidates
- **WHEN** discovery finds multiple candidates for one document
- **THEN** connect returns `BACKLOG_AMBIGUOUS` and a stable list of candidates
- **AND** it asks the user to specify `--epics` or `--sprint-status` without selecting the first file or prompting interactively

#### Scenario: One explicit path
- **WHEN** the user supplies the path to one document
- **THEN** connect skips discovery for that document and validates the supplied path
- **AND** it resolves the other document's path independently

#### Scenario: All paths supplied explicitly
- **WHEN** the user supplies all required paths and the documents are valid
- **THEN** connect links the backlog without invoking the resolver or requiring Python

#### Scenario: Invalid BMAD configuration
- **WHEN** the resolver fails or cannot resolve a required directory
- **THEN** connect reports the configuration error and stops
- **AND** it does not search a hard-coded `_bmad-output` directory in place of the configured location

#### Scenario: BMAD is not installed
- **WHEN** the user runs connect in a project without BMAD
- **THEN** the command reports the missing tool without installing it or creating an integration configuration

#### Scenario: Backlog already connected
- **WHEN** a valid integration configuration exists and BMAD now points to different directories
- **THEN** connect retains the registered paths and existing story links

### Requirement: Pin and explicitly update the project CLI version

A newly connected project SHALL record the running package version. Project commands SHALL diagnose a missing or different pin before doing workflow work and give a recovery command. Help and version SHALL remain available. Status SHALL report the diagnostic through its normal report.

#### Scenario: Existing connected project
- **GIVEN** a legacy 0.3.3 connection without a CLI version
- **WHEN** the operator runs `mad-openspec update` from the project root
- **THEN** it upgrades the configuration and managed skills to the running release and preserves story links, planning documents and unrelated settings

#### Scenario: Different release
- **GIVEN** the configured release differs from the running CLI
- **WHEN** the operator runs a workflow command
- **THEN** it reports both versions and stops before performing project operations

#### Scenario: Repeat or preview an update
- **GIVEN** a configured project or a project prepared only with setup
- **WHEN** the operator previews the update with `--dry-run --json` or repeats a completed update
- **THEN** it reports the outcome and leaves persistent files intact

#### Scenario: Modified skill
- **GIVEN** a managed skill contains local edits
- **WHEN** the user runs update
- **THEN** it identifies the conflicting file and preserves the old version and user edits

### Requirement: Migrate project-local OpenSpec installations

Update SHALL upgrade supported 1.16.0 connections and completed setup receipts to 2.1.1, refresh managed project skills, and retain active changes, archives, BMAD records and project settings. Preview SHALL list the writes. Conflicts SHALL preserve user edits. Repeating an update SHALL leave persistent files untouched.

#### Scenario: Connected story in progress
- **WHEN** a project with an active linked change upgrades
- **THEN** status identifies the same story and change, and close can archive it and mark the story done

#### Scenario: Setup-only installation
- **WHEN** a project upgrades before connecting a backlog
- **THEN** update refreshes the skills at its configured OpenSpec root and updates the setup receipt

#### Scenario: Local skill edits
- **WHEN** a managed skill differs from the recognized original and the target version
- **THEN** update reports the conflicting path before writing project files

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
