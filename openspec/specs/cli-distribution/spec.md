# cli-distribution Specification

## Purpose
Provide a public npm installation of the CLI that can be traced to a tested revision of the source repository.

## Requirements

### Requirement: Public CLI installation

The npm package SHALL expose the `mad-openspec` command and the assets needed for project setup.

#### Scenario: Install a published version

- **WHEN** a user installs a released version in a clean directory
- **THEN** the executable reports that version and can plan project setup

### Requirement: Tagged CLI releases

A release SHALL publish only the tested tarball from a matching stable version tag after CI and all installed package checks pass. The release process MUST compare npm registry integrity with the SHA-512 digest of that tarball before announcing the release on GitHub.

#### Scenario: Publish a release
- **WHEN** a maintainer pushes a matching stable version tag and the project and tarball checks pass
- **THEN** the release process publishes the checked archive to npm without rebuilding and creates a GitHub Release only after integrity matches

#### Scenario: Invalid release candidate
- **WHEN** the tag differs from the package version or any pre-publication check fails
- **THEN** publication stops before writing to npm or creating a GitHub Release

#### Scenario: Supported workflow fails
- **WHEN** either supported profile or the installed ticket journey fails during release checks
- **THEN** the package job fails and neither npm publication nor GitHub release creation runs

#### Scenario: Registry integrity mismatch
- **WHEN** the registry reports a different digest after npm publication
- **THEN** the release process stops before creating a GitHub Release

### Requirement: Verify the packaged upgrade route

Release checks SHALL run the installed CLI in isolated projects without installing BMAD 6. The packaged README and guide MUST distinguish new, pending and completed migrations. Current help, skills, examples and release notes SHALL describe the repository ticket workflow.

#### Scenario: Packaged workflow
- **WHEN** release checks install the tarball in isolation
- **THEN** the installed CLI previews, installs and repeats default planning and explicit full setup with matching settings
- **AND** a blocked ticket can be prepared, becomes ready after its prerequisite closes and reaches verified closure with a matching archive receipt, main spec and completed plan
- **AND** retrying close preserves the same archive and plan
- **AND** minimal BMAD 6 metadata triggers read-only refusal with 0.5.1 guidance

#### Scenario: Upgrade instructions
- **WHEN** a maintainer follows the guide
- **THEN** the guide links the tagged 0.5.1 procedure for new BMAD 6 migrations, including backup, pin update, begin and finish previews, conversion and verification before updating to the current release
- **AND** pending recovery stays with the originating CLI and completed BMAD 7 projects proceed directly to update and rechecking

### Requirement: Ship a single BMAD Method installer

The packaged CLI and lockfile MUST pin one direct `bmad-method` dependency at 7.2.1. The release checks SHALL inspect the packed files and clean consumer dependency tree before accepting the archive.

#### Scenario: Clean consumer installation
- **WHEN** a clean consumer installs the candidate tarball
- **THEN** the resolved tree contains a single BMAD Method installation at 7.2.1 without a version alias or BMAD 6 dependency
- **AND** the package contains the BMAD 7 inventory, graph reader, planning template, schema and workflow skills and excludes legacy installer code, profile conversion and BMAD 6 planning assets

#### Scenario: Unexpected package contents
- **WHEN** a check finds an extra installer, a legacy asset or a missing required file
- **THEN** the candidate fails verification before publication

### Requirement: English CLI messages

MadOpenSpec SHALL use English for its own help, reports, labels, logs, diagnostics and recovery guidance, including human-readable JSON strings. It MUST preserve command syntax, exit statuses, diagnostic codes, JSON fields and machine-readable values. It MUST retain supplied project text and quoted external output in the original language.

#### Scenario: Use the installed CLI with different project languages
- **GIVEN** BMAD conversation and document settings differ from English
- **WHEN** a developer requests help, previews setup or update, connects a project, inspects dependencies or completes a story
- **THEN** MadOpenSpec prints its instructions, results and next steps in English regardless of the BMAD settings
- **AND** the configured conversation and document languages retain their independent effects

#### Scenario: Read a multilingual backlog
- **WHEN** a maintainer inspects status, summary, epic progress or task progress for non-English tickets
- **THEN** English labels surround the original titles, paths and task descriptions
- **AND** the available JSON reports retain the same data, schema version and state identifiers

#### Scenario: Recover from a failed operation
- **WHEN** a supported command reports an operational error in text or JSON mode
- **THEN** MadOpenSpec explains the error and any recovery steps in English with the existing error code and exit status
- **AND** JSON stdout contains one report without logs
- **AND** quoted diagnostics from child processes retain their original wording

#### Scenario: Reject an invalid invocation
- **WHEN** a developer supplies an unknown command
- **THEN** the CLI exits with 2 and provides English usage guidance without mutating project files

### Requirement: English public documentation and skill instructions

The distributed MadOpenSpec README, usage guide, release notes, examples and workflow skill instructions SHALL use English. The skills MUST direct agents to localize questions and prose choices to the user while retaining exact invocations.

#### Scenario: Follow the packaged instructions
- **WHEN** a developer follows the published guide from setup through closure
- **THEN** the documentation and examples use English terminology consistent with the installed help and reports
- **AND** the guide distinguishes CLI output from the BMAD conversation and document language settings

#### Scenario: Request a decision in another language
- **WHEN** a user working in a different language reviews a plan, chooses closure or selects the next step
- **THEN** the agent adapts questions and prose choices to that language while keeping the exact command and resolved identifiers
