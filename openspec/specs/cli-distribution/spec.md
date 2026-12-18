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

A release SHALL publish the tested tarball from a matching version tag and announce it on GitHub only after successful npm publication.

#### Scenario: Publish a release

- **WHEN** a maintainer pushes a matching stable version tag and the project and tarball checks pass
- **THEN** the release process publishes the checked archive to npm and creates a GitHub Release for that tag

#### Scenario: Invalid release candidate

- **WHEN** the tag differs from the package version or any release check fails
- **THEN** publication stops before writing to npm or creating a GitHub Release

### Requirement: Verify both BMAD versions in the release package

Before publication, release checks SHALL install the candidate npm tarball in isolation and exercise both supported BMAD versions using its CLI. A failed check for either version MUST prevent publication. The packaged usage guide SHALL explain version selection and verification, explicit migration and recovery from an interrupted migration.

#### Scenario: Complete a local ticket with the default installation
- **GIVEN** an empty project and the installed candidate CLI
- **WHEN** the release check previews and runs default setup
- **THEN** both select BMAD 7.2.1 planning
- **AND** a sample repository initiative connects and its ticket resolves to one prepared change
- **AND** the sample models approved work, verifies current readiness and completes the OpenSpec tasks before close
- **AND** close produces a verified archive, synchronizes the main spec and marks the ticket plan `done`

#### Scenario: Keep BMAD 6 usable
- **GIVEN** a separate project using the same candidate CLI
- **WHEN** the release check installs BMAD 6.12.4 explicitly and repeats setup without a version
- **THEN** the installation stays on BMAD 6.12.4 and a sample backlog can connect, prepare and close a story with verified archive and sprint status

#### Scenario: Failure in either supported version
- **WHEN** one of the packaged smoke scenarios fails
- **THEN** the release stops before npm publication or GitHub release creation
