# Spec Delta

## ADDED Requirements

### Requirement: Reject retired document options

The CLI MUST omit retired document options from help and reject them as invalid arguments before changing any project files.

#### Scenario: Retired connection flags
- **WHEN** a caller passes `--epics`, `--sprint-status` or `--bmad-manifest` to `connect`, including alongside a valid initiative
- **THEN** the CLI exits with 2 and leaves the project snapshot unchanged

#### Scenario: Manual leaf override
- **WHEN** a caller passes `--story-file` to `change create`
- **THEN** the CLI exits with 2 without creating a link or changing any files

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Resolve source paths from BMAD configuration

**Reason**: Document discovery can select a backlog outside the connected ticket tree.

**Migration**: For a new migration use 0.5.1 first. Connect a local BMAD 7 initiative with `--initiative` when selection is ambiguous.
