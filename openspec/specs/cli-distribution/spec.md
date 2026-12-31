# cli-distribution Specification

## Purpose
Provide a public npm installation of the CLI that can be traced to a tested revision of the source repository.

## Requirements

### Requirement: Public CLI installation

The npm package SHALL expose the `mad-openspec` command and the assets needed for project setup.

#### Scenario: Install a published version

- **WHEN** a user installs a released version in a clean directory
- **THEN** the executable reports that version and can plan project setup

### Requirement: Verify the packaged upgrade route

Independent development tests SHALL exercise installed upgrades in isolated projects without installing BMAD 6. These exercises MUST remain outside the release. The packaged README and guide MUST distinguish new, pending and completed migrations. Current help, skills, examples and release notes SHALL describe the repository ticket workflow.

#### Scenario: Packaged workflow
- **WHEN** a developer exercises the tarball in isolation
- **THEN** the installed CLI previews, installs and repeats default planning and explicit full setup with matching settings
- **AND** a blocked ticket can be prepared, becomes ready after its prerequisite closes and reaches verified closure with a matching archive receipt, main spec and completed plan
- **AND** retrying close preserves the same archive and plan
- **AND** minimal BMAD 6 metadata triggers read-only refusal with 0.5.1 guidance

#### Scenario: Upgrade instructions
- **WHEN** a maintainer follows the guide
- **THEN** the guide links the tagged 0.5.1 procedure for new BMAD 6 migrations, including backup, pin update, begin and finish previews, conversion and verification before updating to the current release
- **AND** pending recovery stays with the originating CLI and completed BMAD 7 projects proceed directly to update and rechecking

### Requirement: Ship a single BMAD Method installer

The packaged CLI and lockfile MUST pin one direct `bmad-method` dependency at 7.2.1. Development tests SHALL cover packed files and the consumer dependency tree independently of publication.

#### Scenario: Clean consumer installation
- **WHEN** a clean consumer installs the candidate tarball
- **THEN** the resolved tree contains a single BMAD Method installation at 7.2.1 without a version alias or BMAD 6 dependency
- **AND** the package contains the BMAD 7 inventory, graph reader, planning template, schema and workflow skills and excludes legacy installer code, profile conversion and BMAD 6 planning assets

#### Scenario: Unexpected package contents
- **WHEN** a check finds an extra installer, a legacy asset or a missing required file
- **THEN** the independent package test fails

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

The trusted launcher SHALL establish an external working directory, pinned absolute Node and installed package paths, private pipes and an allowlisted environment before starting Node. Inspection MUST load only trusted installed code and the packaged native macOS reader with verified digest and executable mode. The package MUST retain the native reader and its runtime configuration independently of the release procedure.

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
- **GIVEN** the package includes its native reader and recorded runtime configuration
- **WHEN** a maintainer installs the published npm version outside the target
- **THEN** the package contains its launcher, decoder, examples and one executable native reader bound to the packaged digest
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

The installed inspector MUST enforce the packaged host, reader and project pin restrictions. New releases SHALL omit qualification and consumer approval. Historical approval scenarios apply only to their named versions. The release builder MUST reject a mismatch between the package version and explicit inspection pin.

#### Scenario: Installed Mac audit
- **GIVEN** a clean external installation uses the candidate native reader
- **WHEN** the harness exercises populated reports, concurrent substitutions, malformed frames, timeout and cancellation
- **THEN** the audit verifies confined reads, trusted code origins, no attempted project writes, no external disclosure or fallback and unchanged fixture manifests apart from controlled edits
- **AND** failed or incomplete observations cannot establish audit coverage and are reported separately from release status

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

#### Scenario: Keep publication separate from inspection testing
- **WHEN** a maintainer publishes a new version
- **THEN** the release neither requires nor asserts a successful inspection audit
- **AND** runtime restrictions continue to apply on every inspection

### Requirement: Document and verify the external inspection client

The English guide SHALL cover installation, trusted launch, packaged configuration, limits, versioned reports, diagnostics, recovery, inspection pins and explicit updates without relying on a qualification report. Examples MUST distinguish transport failures from responses and mark prior snapshots stale and project-specific after failure. The manifest, lockfile, CLI, guide and changelog MUST agree on the version.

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

#### Scenario: Discover the packaged configuration
- **WHEN** a maintainer reads the current inspection instructions
- **THEN** the guide explains how to locate the packaged reader configuration without relying on a qualification attachment

### Requirement: Distribute a single build from a stable tag

GitHub Actions MUST publish the package built from the release edits for the matching stable tag. It SHALL preserve the native inspector and use the version-specific changelog for the GitHub Release.

#### Scenario: Publish the tagged package
- **WHEN** the version tag identifies the prepared source and its built archive
- **THEN** Actions publishes that archive without rebuilding, qualification or consumer installation
- **AND** the published GitHub Release names the same version and includes its notes

#### Scenario: Missing or conflicting handoff
- **WHEN** the archive is unavailable or does not belong to the tagged version
- **THEN** the workflow stops before npm publication without substituting another build
