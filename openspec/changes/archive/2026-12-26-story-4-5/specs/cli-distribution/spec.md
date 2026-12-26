# Spec Delta

## ADDED Requirements

### Requirement: Gate inspection enablement on the installed package

Inspection MUST remain confined to qualification until the same identified tarball passes installed safety, compatibility and report checks and the maintainer approves the build provenance, platform matrix, limits and project pins after review with the consumer. Only approved combinations may be enabled.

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

### Requirement: Document and verify the external inspection client

The packaged English guide SHALL describe trusted launch, supported configurations and limits, the versioned report, diagnostics and recovery. Its examples MUST distinguish handled responses from failed transport and keep any previous snapshot visibly stale and scoped to the same project after a failed refresh.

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
