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

### Requirement: Verify the packaged upgrade route

The installed candidate SHALL exercise the BMAD 7 ticket journey and legacy refusal. The README and packaged guide MUST distinguish new, pending and completed migrations.

#### Scenario: Packaged workflow
- **WHEN** release checks install the tarball in isolation
- **THEN** default planning setup, connection, preparation, readiness and verified ticket closure must pass and minimal BMAD 6 metadata must fail safely before publication

#### Scenario: Upgrade instructions
- **WHEN** a maintainer follows the guide
- **THEN** the tagged 0.5.1 procedure covers backup, pin update, begin and finish previews, BMAD conversion and verification before 0.6.0 update and rechecking. Pending recovery stays with the originating CLI.
