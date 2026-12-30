# Spec Delta

## MODIFIED Requirements

### Requirement: Gate inspection enablement on the installed package

Inspection MUST remain confined to qualification until the exact tarball passes installed safety, compatibility and report checks and the maintainer approves its provenance, platform matrix, limits and project pins after consumer review. The 0.8.0 and 0.8.1 archives MUST each qualify independently and receive approval before tagging. The release builder MUST reject a mismatch between the package version and explicit inspection pin.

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

#### Scenario: Qualify one 0.8.1 candidate archive
- **GIVEN** the staged archive reports MadOpenSpec 0.8.1 and the release explicitly selects inspection pin 0.8.1
- **WHEN** the maintainer verifies the same candidate on the qualification Mac and Ubuntu
- **THEN** the Mac checks confirm installed reader identity, safety, report parity and the 0.8.1 pin
- **AND** Ubuntu verifies the packaged BMAD 7 workflows and returns unavailable with UNSUPPORTED_PLATFORM, exit 1 and no rows before starting a reader
- **AND** qualification evidence identifies the archive, reader, build provenance, resource limits and check results for review

#### Scenario: Reject an out-of-sync inspection pin during packaging
- **GIVEN** the package version differs from the explicit candidate inspection pin
- **WHEN** the maintainer builds the inspection candidate
- **THEN** the build stops before producing the candidate archive

### Requirement: Document and verify the external inspection client

The packaged English guide SHALL document installation, trusted launch, supported configurations, limits, the versioned report, diagnostics, recovery, the inspection pin and explicit updates. Its examples MUST distinguish inspection responses from transport failures and keep previous snapshots visibly stale and scoped to the same project after failed refreshes. The 0.8.1 manifest, lockfile, installed CLI, guide and changelog MUST agree on the candidate version.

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

#### Scenario: Follow the 0.8.1 candidate instructions
- **GIVEN** a maintainer installs the 0.8.1 candidate outside a trusted 0.8.0 project
- **WHEN** the maintainer follows the packaged English update and inspection instructions
- **THEN** the guide identifies explicit update to 0.8.1 and the inspection configuration verified for that candidate
- **AND** the changelog describes the ordinary chat fixes, supported update paths and inspection pin
