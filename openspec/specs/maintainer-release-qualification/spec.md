# maintainer-release-qualification Specification

## Purpose

Qualify a single reviewed archive and retain a verifiable local candidate before consumer review.

## Requirements

### Requirement: Build one archive from verified release source

Local release scripts SHALL verify the reviewed commit, package version, independent inspection pin and previous public baseline before building. They SHALL run clean installation, type checking, build, unit, strict OpenSpec, smoke and whitespace checks with a reproducible uv-provisioned Python and PyYAML environment isolated from the maintainer's checkout. The Mac SHALL pack the reviewed checkout once after passing source checks.

#### Scenario: Isolated reviewed source
- **GIVEN** a reviewed release commit and unrelated local edits
- **WHEN** qualification begins
- **THEN** source checks run on an isolated clean checkout with recorded tool versions before packing
- **AND** failure or temporary unreviewed source prevents packing
- **AND** local files and installations are preserved

### Requirement: Check identical installed artifacts on both hosts

Before each candidate installation the scripts SHALL compare the archive against the original digests. Both platforms SHALL reject maintainer tooling and check both BMAD 7 profiles, repeat setup, ticket closure and read-only legacy refusal without installing BMAD 6. Ubuntu SHALL verify refusal before any reader or fallback starts.

#### Scenario: Transfer the original archive
- **GIVEN** a Mac build and Ubuntu qualification host
- **WHEN** each platform installs the candidate
- **THEN** both verify the original bytes and exercise the packaged workflows
- **AND** changed bytes stop before installation
- **AND** Ubuntu reports unavailable and UNSUPPORTED_PLATFORM with exit 1 and no rows or additional process launches

#### Scenario: Compare the installed Mac inspector
- **WHEN** the installed tests and additional Mac procedure are run
- **THEN** the checks verify reader digest, mode and signature, all report outcomes, native and migrated parity, confinement, substitutions, volume crossing, cancellation and limits

### Requirement: Require attributable evidence for qualification

The report SHALL bind source, version, inspection pin, archive SHA-512 SRI and SHA-256, lockfile, reader source and binary, provenance, hosts, tool versions, limits and results. The maintainer MUST review separate attributable installed CLI and reader syscall evidence for successful and refused opens before confirming coverage. Incomplete, failed or inconsistent evidence MUST identify the affected checks and withhold qualification.

#### Scenario: Review successful and refused lookups
- **WHEN** the maintainer examines scoped syscall events and ordered reader replies
- **THEN** the review covers process launches, code origins, attempted writes, failed opens and sampling limits
- **AND** passing automation alone cannot establish audit coverage

#### Scenario: Reject evidence from an unreviewed source
- **GIVEN** matching archive digests in a temporary rehearsal and a reviewed build
- **WHEN** the rehearsal evidence or a report from another attempt is substituted
- **THEN** the discrepancy blocks consumer review
- **AND** fresh provenance and complete audit evidence are required

### Requirement: Pause and reconcile a saved local candidate

The skill SHALL save the source, paths, digests, results and pending decisions. Upon qualification it SHALL offer explicit stop and consumer review choices in ordinary chat and end its turn without request_user_input_async. Consumer review SHALL remain pending absent a clear choice and qualification SHALL grant no approval or remote action. Resume SHALL verify saved evidence against current source, files and relevant remote state before reporting the next unfinished action without rebuilding.

#### Scenario: Stop locally
- **WHEN** a report qualifies and the maintainer stops or has not responded
- **THEN** the local candidate is retained with consumer review pending and no approval or remote writes

#### Scenario: Resume in a fresh session
- **WHEN** the maintainer invokes resume
- **THEN** matching evidence identifies the next unfinished action without a build
- **AND** source, archive, report or remote evidence drift blocks reuse
- **AND** changed source or archive bytes require fresh qualification
