# Spec Delta

## ADDED Requirements

### Requirement: Isolate the inspection launch and native package

The trusted launcher SHALL establish an external working directory, pinned absolute Node and installed package paths, private pipes and an allowlisted environment before starting Node. Inspection MUST load only trusted installed code and the packaged native macOS reader with verified digest and executable mode. It MUST remain confined to qualification builds until final approval.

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

### Requirement: Confine every inspection lookup to one read-only session

The native reader SHALL bind authority to the directory acquired at session start. Every lookup, listing, absence check and verification MUST remain within that root and the permitted source roles during lookup. It MUST reject unsafe objects before consuming contents. Inspection MUST attempt no project write and preserve contents, membership, links, modes and modification times on every outcome.

#### Scenario: Substitution during lookup
- **WHEN** a root, parent or leaf is replaced by a link, or a descendant moves outside during open, enumeration or verification
- **THEN** the session never follows a substitute or consumes external contents
- **AND** lost confinement or root integrity yields `unavailable` without a weaker retry

#### Scenario: Reject unsafe paths and objects
- **WHEN** a request encounters traversal, ambiguous names, symlinks, multiple hard links, special files, a volume crossing or an unauthorized role
- **THEN** the reader refuses the unsafe access before reading data and reports a controlled diagnostic

#### Scenario: Audit all outcomes
- **WHEN** the installed candidate succeeds, fails or is cancelled
- **THEN** the audit records no attempted project writes, locks, caches, repairs or temporary files
- **AND** before and after manifests agree apart from explicit fixture edits and host-managed access times

### Requirement: Bound inspection work and terminate failed sessions

Inspection SHALL bound individual and aggregate bytes, listings, depth, parser expansion, graph work, output and elapsed time per project inspection. All verification reads MUST count toward the same limits and five-second hard deadline. It MUST terminate the reader and release session resources on cancellation or failure. A handled failure MUST produce `unavailable` with exit 1 and no current rows.

#### Scenario: Charge verification to the original inspection
- **GIVEN** initial limits of 1 MiB per file, 16 MiB total, 4,096 directory entries, depth 32, 100,000 parsed nodes, 100,000 graph operations and 4 MiB of UTF-8 output
- **WHEN** the initial pass reads 8 MiB and verification reads the same 8 MiB within five seconds
- **THEN** the aggregate read budget is exactly exhausted and the verified result can be emitted
- **AND** an extra byte of required evidence would fail this inspection
- **AND** a new project inspection starts with fresh limits

#### Scenario: Deadline expires before publication
- **WHEN** five seconds elapse before the verified response is ready
- **THEN** the CLI discards any provisional success and returns `unavailable` with `LIMIT_EXCEEDED`, exit 1 and no rows

#### Scenario: Budget exhaustion
- **WHEN** a request exceeds a configured budget
- **THEN** the CLI returns `unavailable` with `LIMIT_EXCEEDED`, exit 1 and no rows, without fallback, retry or truncated success

#### Scenario: Protocol or process failure
- **WHEN** the reader crashes or returns a malformed or unexpected frame
- **THEN** the CLI reports `READER_UNAVAILABLE` and keeps logs out of JSON stdout

#### Scenario: Caller cancels inspection
- **WHEN** the caller cancels an active session
- **THEN** the reader terminates and no successful report is published
