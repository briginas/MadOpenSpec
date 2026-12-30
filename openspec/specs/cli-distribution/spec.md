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
