# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Stable story IDs and link registry

The CLI SHALL identify each story by its `N.M` ID, unique within the connected BMAD 6 backlog or selected BMAD 7 initiative and independent of the title. The registry SHALL record the story ID, source document, exact BMAD 6 status key or scoped BMAD 7 ticket identity, change ID, and actual archive path after close. A linked ID cannot be reassigned to another story.

#### Scenario: Title of a linked story changes
- **WHEN** the user inspects the link for the original story ID
- **THEN** it identifies the same change regardless of the new title

#### Scenario: Ambiguous BMAD record
- **WHEN** zero or multiple keys in `development_status` match the source story
- **THEN** a command that would modify the project reports the error without selecting a key
