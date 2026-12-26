# Spec Delta

## MODIFIED Requirements

### Requirement: Tagged CLI releases

A release SHALL publish the exact tested tarball from a matching stable tag after CI and installed checks pass. With inspection, the maintainer MUST approve the archive and source after consumer review and before tagging. The workflow SHALL verify the tag, approval, immutable artifact and SHA-512 before installed checks and publish. It MUST compare registry integrity against the approved SHA-512 before creating the GitHub Release.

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

#### Scenario: Qualify and approve the release candidate before tagging
- **GIVEN** one archive from the fixed source revision passes the installed Mac and Ubuntu checks
- **WHEN** the maintainer approves the candidate after reviewing the archive, provenance, compatibility and limit evidence with the consumer
- **THEN** the matching stable tag identifies the source commit and approved artifact and digest

#### Scenario: Unapproved or substituted candidate
- **GIVEN** the approval is missing or mismatched, the candidate source differs from the tag, or the bytes differ from the approved digest
- **WHEN** the release verifies the tag, approval or archive at any handoff
- **THEN** it refuses publication
- **AND** it does not rebuild or select a replacement artifact

#### Scenario: Verify the publication handoff
- **GIVEN** the package job has passed both BMAD 7 profiles and the Ubuntu refusal on the approved archive
- **WHEN** the candidate reaches the npm and GitHub release jobs
- **THEN** each job verifies the same expected digest from the approved candidate

### Requirement: Isolate the inspection launch and native package

The trusted launcher SHALL establish an external working directory, pinned absolute Node and installed package paths, private pipes and an allowlisted environment before starting Node. Inspection MUST load only trusted installed code and the packaged native macOS reader with verified digest and executable mode. It MUST remain confined to qualification builds until final approval of the release archive and supported configuration.

#### Scenario: Unsafe launcher inputs
- **WHEN** the launcher cannot establish these conditions
- **THEN** it refuses to start Node and the caller treats this as a launch failure

#### Scenario: Hostile project startup files
- **WHEN** the target contains preload hooks, package overrides, Python scripts and command shims
- **THEN** inspection loads no project modules and starts only the trusted reader as a child
- **AND** it invokes no shell, Python, package manager, compiler, download or project tool

#### Scenario: Unsupported or damaged installation
- **WHEN** the host lacks a required protection or the helper is missing, altered or unusable
- **THEN** the CLI reports `unavailable` with `UNSUPPORTED_PLATFORM` or `READER_UNAVAILABLE` and exit 1

#### Scenario: Install the public inspection package
- **GIVEN** the archive passed installed qualification and release integrity checks
- **WHEN** a maintainer installs the approved npm version outside the target
- **THEN** the package contains its launcher, decoder, examples and one executable native reader bound to the approved digest
- **AND** the ordinary CLI remains usable when the host cannot run the reader

### Requirement: Gate inspection enablement on the installed package

Inspection MUST remain confined to qualification until the same identified tarball passes installed safety, compatibility and report checks and the maintainer approves the build provenance, platform matrix, limits and project pins after review with the consumer. Only approved combinations may be enabled. The exact public 0.8.0 archive MUST receive separate approval before tagging.

#### Scenario: Installed Mac audit
- **GIVEN** a clean external installation uses the candidate native reader
- **WHEN** the harness exercises populated reports, concurrent substitutions, malformed frames, timeout and cancellation
- **THEN** the audit verifies confined reads, trusted code origins, no attempted project writes, no external disclosure or fallback and unchanged fixture manifests apart from controlled edits
- **AND** failure, missing evidence or false readiness prevents enablement

#### Scenario: Unsupported host
- **GIVEN** Ubuntu installs the identical tarball
- **WHEN** the client requests inspection
- **THEN** inspection returns `unavailable` with `UNSUPPORTED_PLATFORM`, exit 1 and no rows without starting the Mac reader or another tool
- **AND** ordinary workflows remain usable

#### Scenario: Resource exhaustion
- **GIVEN** the installed client inspects large or densely connected projects
- **WHEN** graph work, output or elapsed time exceeds the inspection budget
- **THEN** the client receives `unavailable` with `LIMIT_EXCEEDED`, exit 1 and no truncated rows

#### Scenario: Qualify the public 0.8.0 archive independently
- **GIVEN** the private 0.7.1 trial was approved for its own installation
- **WHEN** the 0.8.0 candidate is installed on the intended Mac configuration
- **THEN** the candidate passes the installed safety, report and compatibility checks for the 0.8.0 pin before approval
- **AND** the trial approval supplies no approval for the public archive

#### Scenario: Verify the activated public installation
- **GIVEN** the registry integrity matches the approved archive
- **WHEN** the maintainer installs the approved version from npm in the active profile
- **THEN** the active command resolves to 0.8.0 and its installed reader matches the approved digest and mode
- **AND** a trusted external launch reports the saved initiative on an isolated project explicitly updated to 0.8.0

### Requirement: Document and verify the external inspection client

The packaged English guide SHALL describe trusted launch, supported configurations and limits, the versioned report, diagnostics and recovery. It MUST document the supported public inspection installation, its independent project pin and the explicit update route. Its examples MUST distinguish handled responses from failed transport and keep any previous snapshot visibly stale and scoped to the same project after a failed refresh.

#### Scenario: Clean installation
- **GIVEN** a client follows the packaged guide outside the target
- **WHEN** it invokes `inspect --root <absolute-project-directory> --json` through the trusted launcher
- **THEN** it validates kind, version, required fields and exit pairing for all four outcomes and tolerates additive fields
- **AND** it replaces complete data, clears a confirmed disconnection, shows only verified partial data and treats unavailable as no current rows

#### Scenario: Rejected response
- **GIVEN** a test client receives ordinary status JSON, malformed output, an unknown kind or version, an invalid field or an exit mismatch
- **WHEN** it validates the response or encounters launch failure, crash or timeout
- **THEN** it accepts no current report and distinguishes transport failure from a valid diagnostic response
- **AND** it retries only by fresh inspection after correction without filling gaps from an earlier snapshot

#### Scenario: Follow the public package instructions
- **WHEN** a maintainer uses the packaged guide for a clean 0.8.0 installation
- **THEN** the guide identifies the qualified host, runtime, project toolchain and resource limits and describes the trusted launch
- **AND** it explains how to update a trusted 0.7.1 project and handle unsupported hosts and pins
