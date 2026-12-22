---
title: Safe initiative reports for external clients
template: solution-design
version: 1.0.0
category: decisions
status: final
created: '2026-12-22'
updated: '2026-12-22'
sources:
  - _bmad-output/initiative-madopenspec/initiative-madopenspec.md
  - _bmad-output/initiative-madopenspec/tickets/tickets.toml
  - _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md
  - _bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md
  - openspec/specs/
  - package.json
  - src/
  - assets/bmad7-graph.py
  - _bmad/method/scripts/tickets.py
  - scripts/build.ts
  - test/bmad7.test.ts
  - test/dependencies.test.ts
  - test/status-project.test.ts
  - test/status.test.ts
  - .github/workflows/ci.yml
  - .github/workflows/release.yml
  - https://github.com/apple-oss-distributions/xnu/blob/main/bsd/man/man2/open.2
  - https://docs.python.org/3.11/library/os.html
  - https://nodejs.org/docs/latest-v22.x/api/fs.html
  - https://man7.org/linux/man-pages/man2/openat2.2.html
---

# Safe initiative reports for external clients

## Table of Contents

- [Executive summary](#executive-summary) — scope of approval
- [Problem and constraints](#problem-and-constraints) — existing execution paths
- [Options considered](#options-considered) — interface and runtime
- [Proposed solution](#proposed-solution) — trust and data ownership
- [Integration and data flows](#integration-and-data-flows) — client contract and evidence
- [Operational and security posture](#operational-and-security-posture) — confinement and failure isolation
- [Rollout and risks](#rollout-and-risks) — fixture gates and rollback
- [Cost and effort](#cost-and-effort) — boundaries for replanning
- [Open questions](#open-questions) — decisions and evidence still needed

## Executive summary

AI Agent Dashboard needs to refresh an initiative on macOS before trusting the project. The maintainer approved this architecture for replanning. The trusted installation would provide a separate `inspect` command and a bundled native reader. The reader confines filesystem access during lookup. TypeScript interprets project bytes and returns a versioned report for the saved initiative. No project code runs. Inspection never calls ordinary status.

The maintainer selected a tested project compatibility list, four availability outcomes and story-level closure. A verified unlinked done story can satisfy a prerequisite. A corrupted registry cannot prove absence. Existing workflow commands retain their current version checks.

The main costs are Mac package qualification and maintaining parity with pinned BMAD and OpenSpec semantics. The main release risk is assuming filesystem guarantees from headers alone. Require observable confinement on every supported configuration. The maintainer approved the five-story plan separately. Implementation and publication remain outside this approval.

## Problem and constraints

AI Agent Dashboard v0.1 needs to refresh and recover a saved initiative before trusting a project (story 1.3). The first consumer uses macOS. A second initiative can reuse every story number. Discovering it after a failed read could silently replace the user's selection.

The [initiative requirements](../initiative-madopenspec.md#requirements) define the scope of external inspection (R27–R37). The [approved epic](../tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md#story-coverage-matrix) maps these requirements to five stories.

| Evidence in 0.7.1 | Consequence for external clients |
| --- | --- |
| [Project status](../../../src/status-project.ts) discovers candidates after a missing connection. | Only a verified saved selection may supply rows. |
| [Ticket lookup](../../../src/bmad7-install.ts) executes project Python. The [batch reader](../../../assets/bmad7-graph.py) imports it. [Snapshot comparison](../../../src/bmad7-snapshot.ts) checks two project copies. | Both copies can agree and remain untrusted. Neither can run. |
| [Active progress](../../../src/status.ts) invokes [OpenSpec](../../../src/openspec.ts) in the project. | Interpret verified checklist bytes with trusted code. |
| [Path checks](../../../src/paths.ts) return strings for later access. | A substituted parent can redirect a later open. Confinement must apply during lookup. |

Preserve [compatibility, integrity and recovery](../prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md#quality-and-evidence-of-success) (NFR-1–3). The [architecture](../architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md#invariants-and-rules) separates approval, ownership, readiness and completion (AD-1–6). Its [BMAD 7 decisions](../architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md#support-boundary-for-060) preserve migration evidence, one ticket source and package verification (AD-8–10). No numeric refresh objective is specified.

Inspection cannot grant approval, replace a fresh targeted check, certify project claims or repair records. Dashboard implementation, trackers, workflow mutations, changes to stored data and publication remain outside this proposal.

## Options considered

| Option | Strength | Cost or failure mode | Fit |
| --- | --- | --- | --- |
| Keep status or wait for project trust | No new code or parsing drift | Cannot refresh before trust. A status flag also shares discovery and imports. | Fails the consumer goal or R28–31 |
| Publish a snapshot during trusted workflow operations | Fast portable consumption with a small schema | Misses manual edits, needs new writes and still needs safe access. | Fails current evidence and R36 |
| Ship a trusted copy of Method | Preserves upstream resolution behavior | Its filesystem access and shared module loading still need isolation. An exported data model requires upstream changes. | Future parity option |
| Separate command with Node file paths | Single runtime and portable packaging | [Node file opens](https://nodejs.org/docs/latest-v22.x/api/fs.html#file-open-constants) with final-component no-follow leave ancestor replacement unresolved. | Insufficient for R29 |
| Separate command with isolated Python | [Descriptor operations](https://docs.python.org/3.11/library/os.html#os.open) and an existing BMAD prerequisite reduce build work. | Adds interpreter trust and discovery. Local Python 3.11.15 exposes `O_NOFOLLOW_ANY` but lacks `O_RESOLVE_BENEATH`. | Declined for this client |
| Separate command with a bundled native reader | Kernel checks during lookup, a narrow process interface and no Python dependency | Requires Mac builds, package provenance, capability tests and parity fixtures. | Selected for R27–37 subject to verification |

A Node add-on could access the same primitives. A separate process permits termination on time or protocol violations and keeps native faults out of the CLI process. It does not sandbox the caller. Linux would need independent [openat2](https://man7.org/linux/man-pages/man2/openat2.2.html) validation. Windows would need separate handle and reparse-point rules. Neither platform receives an alternate reader in this scope.

## Proposed solution

The maintainer selected a separate `inspect` command, macOS first, a packaged native process and an explicit compatibility list. The following boundaries guide replanning.

```mermaid
flowchart LR
  subgraph Trusted["Trusted installation outside project"]
    C[Client launcher] --> I[Inspect entry]
    I --> S[Evidence collector]
    S -->|bounded read and list| R[Mac reader]
    R -->|bytes, identity, errors| S
    S --> P[Pure interpreters]
    P --> V[Verify evidence and derive rows]
    V -->|recheck| S
    V -->|one report| C
  end
  subgraph Data["Untrusted project"]
    D[(Saved connection, tickets, registry, changes, archives)]
  end
  R -->|read only through pinned root| D
```

| Decision | Binds | Prevents | Rule |
| --- | --- | --- | --- |
| **AD-11 — Isolated entry** | Launcher and CLI | Running target code before checks | Dispatch before project initialization. Load only a trusted, closed dependency tree. Never invoke status, discovery or fallback. |
| **AD-12 — Confined reads** | Collector and native process | Redirected reads and target writes | Route every project access through one bounded read-only session, including failures, listings, missing-file checks and verification. |
| **AD-13 — Evidence separation** | Ticket, workflow and graph logic | Confusing identity, progress or readiness with closure | Parse data in memory. Track provenance per conclusion. Reuse only pure policies with parity tests. |
| **AD-14 — Independent compatibility** | Producer and clients | Misreading status or requiring project migration | Version the report independently. Admit only tested project tuples. Preserve all existing commands and records. |

The [package](../../../package.json) supplies Node.js code targeting 22.20.0 or later, TOML and YAML parsers and OpenSpec 2.1.1. Keep all project formats in TypeScript. The reader owns filesystem operations only. Its private protocol accepts a fixed root once, then validated relative components for read or list. Return typed errors, file identities and bounded bytes or directory entries. Reject unexpected frames and close all handles on termination.

The saved connection owns selection. BMAD owns ticket identity, declared prerequisites and plan state. The registry owns recorded links. OpenSpec artifacts and receipts supply corroborating evidence. MadOpenSpec alone evaluates the combined state. No second store, service or persistent index is needed.

## Integration and data flows

The caller passes `inspect --root <absolute-project-directory> --json` as separate arguments. The trusted CLI emits one UTF-8 JSON object on stdout for a valid invocation, including handled failures. Syntax errors exit 2 without inspecting the project.

```mermaid
sequenceDiagram
    participant C as Client
    participant I as Inspect
    participant R as Mac reader
    participant P as In-memory policies
    C->>I: Absolute root and JSON request
    I->>R: Pin root and check capabilities
    I->>R: Observe guards, connection and registry presence
    alt Verified selection
        I->>R: Read selected indices, leaves, plans and change evidence
        I->>P: Resolve ticket identity, ownership, closure and graph
        P-->>I: Rows, issues and evidence dependencies
        I->>R: Recheck observations including absent paths
        I->>P: Invalidate affected facts and recompute dependents
    else Missing connection or unsafe selection
        I->>R: Verify absence if safe, otherwise stop
    end
    I-->>C: Typed report and exit code
```

**Wire contract.** Require `kind: "initiative-inspection"`, `schemaVersion: 1`, `availability`, `inputs`, `epics`, `stories` and `issues`. Validate required fields, types and outcome against exit code. Ignore additive fields. Reject unknown versions, incompatible values and ordinary status JSON, even when its schema number matches. Breaking changes require a new version.

| Availability | Exit | Evidence and caller action |
| --- | --- | --- |
| `complete` | 0 | All required evidence resolved. Replace the snapshot even for an empty index, unfinished work or known blockers. |
| `not-connected` | 0 | Verified absent config without registry, conflicting metadata or pending migration. Return empty arrays for rows. Clear the current selection. Never discover candidates. |
| `partial` | 1 | At least one scoped story identity survives a localized error. Show verified fields with diagnostics. Never fill gaps from a prior refresh. |
| `unavailable` | 1 | Unsafe root, unsupported reader, invalid selection, pending migration, unsupported pin, or damage with no reliable row. Return no current rows. |

Use one precedence rule. A fatal session or selection error wins over all rows. Verified absence yields `not-connected` only after a stable negative check. Otherwise, any diagnostic yields `partial` with surviving story identities or `unavailable` without them. Known blockers and expected optional absence add no diagnostic.

| Error scope | Example stable codes | Invalidation |
| --- | --- | --- |
| Reader or selection | `UNSUPPORTED_PLATFORM`, `READER_UNAVAILABLE`, `INVALID_CONFIG`, `MIGRATION_PENDING`, `VERSION_MISMATCH`, `LIMIT_EXCEEDED` | Entire report |
| Source | `UNSAFE_PATH`, `SOURCE_UNREADABLE`, `SOURCE_CHANGED` | All consumers of that source. Root and selection errors are fatal. |
| Ownership or evidence | `INVALID_REGISTRY`, `CHANGE_CONFLICT`, `EMPTY_TASKS`, `INVALID_TASK_RECEIPT`, `BMAD_UPDATE_PENDING` | Affected conclusions. A corrupt registry affects every ownership check. |
| Graph | `DEPENDENCY_CYCLE`, `DEPENDENCY_STORY_MISSING`, `DEPENDENCY_STATE_UNKNOWN` | Affected nodes and dependents. Preserve lifecycle facts. |

If the CLI detects a reader crash or invalid frame, it returns `unavailable` and exits 1. If the CLI itself fails to launch, times out, crashes or emits malformed output, the client records a transport failure. Keep an earlier snapshot only as visibly stale for the same project. Retry with a new inspection after correction. Each invocation is independent. A failed reader session cannot resume on an ordinary path.

**Input and row types.** Reuse the [status vocabulary](../../../src/types.ts) with these inspection-specific guarantees. Sort epics and stories by numeric ID. Return required keys with explicit nulls for unavailable evidence.

| Group | Contract |
| --- | --- |
| Inputs | `connection`, `initiative`, `backlog` each carry a relative `path` or null and a state from `present / missing / unknown / ambiguous / invalid`. |
| Epics | String `epicId`, `epicSlug`, nullable `title` and `bmadStatus`, ordered `storyIds`. A declared epic without a folder has no confirmed completion. |
| Story identity | String `storyId` (N.M), `epicId`, `ticket.initiative` (saved relative path), `ticket.epicSlug`, `ticket.entryId` and `ticket.index`. Scope by initiative, epic and entry. |
| Story evidence | Nullable string `title`, `bmadStatus`, `ticket.leaf`, `ticket.plan`, `ticket.planStatus`. Distinguish unreadable sources from confirmed absence through scoped issues. |
| Change | `linkState` is `linked / unlinked / unknown`. Nullable `changeId`, `phase` and `archivePath` reflect verified ownership only. `tasks` is null or nonnegative integer counts `total`, `completed`, `remaining`. |
| Outcome | `closure` is story completion (`open / closed / unknown`). `workflowState` uses `not-started / prepared / in-progress / tasks-complete / done / attention / unknown`. |
| Dependencies | `dependencyState` is `ready / blocked / unknown / invalid`. `dependsOn` and `epicGates` are string arrays or null. `blockedBy` lists proven blockers with `storyId`, nullable `title`, `bmadStatus` and `phase`, and shortest `chain` of IDs. Epic blockers carry `type: epic` and the slug in `storyId`. |
| Diagnostics | Report and row `issues` arrays contain a stable `code`, English `message` and applicable safe `path`, `storyId` or `chain`. Branch on codes. An empty blocker list alone cannot establish readiness. |

**Interpretation order**

1. Apply [live upgrade guards](../../../src/upgrade-guard.ts) and check the [saved configuration](../../../src/project.ts). Reject active BMAD 6 evidence, pending recovery and contradictory setup pins. Ignore historical migration documents. Only confirmed missing data counts as absence. A registry without a connection is an error. Classify `not-connected` before applying version checks that require a connection.
2. Use an exact allowlist of project pin, connection schema 3, registry schema 1, BMAD Method 7.2.1 repo store and local OpenSpec 2.1.1 built-in `spec-driven` layout. Check setup receipts when present, Method manifest, store configuration and saved paths. Reject redirects, external stores and overrides. Never substitute the active initiative. Qualify 0.7.1 using fixtures before admission. Missing or unlisted pins yield `VERSION_MISMATCH` with recovery guidance.
3. Reconstruct the supported [ticket interface](../../../src/bmad7.ts) from indexed epics and entries, matching metadata, optional leaves and uniquely targeted plans. A bare entry is planned. A leaf without a plan is backlog. Preserve raw plan states. Duplicate IDs or conflicting sources cannot select a winner. Retain independently identifiable rows. Registry-only references produce diagnostics without fabricated tickets.
4. Check [registry shape](../../../src/state.ts), [current identity](../../../src/bmad7-write.ts) and [marker](../../../src/create.ts). Match the index, leaf, initiative-qualified status key, change ID, phase, path and input hash. Verify migrated anchors, unique legacy keys and original marker sources separately. Check [orphan names](../../../src/workflow-links.ts) in active and archive listings. A missing registry can mean no links only after excluding orphans and migration claims. A corrupt registry makes ownership unknown. Never infer ownership from a directory alone.
5. For active changes, validate the built-in layout and count `tasks.md` from bytes using the trusted [content parser](../../../src/openspec.ts). Remaining equals total minus completed. Missing or unsafe evidence yields null. A parsed empty checklist yields zero counts and `EMPTY_TASKS`. Pass only lifecycle issues to the [workflow state calculation](../../../src/status-summary.ts). Append graph issues separately so they cannot erase progress.
6. Apply [closure rules](../../../src/close.ts) before [dependency evaluation](../../../src/dependencies.ts). Use only structured references. Compare against the pinned [Method resolver](../../../_bmad/method/scripts/tickets.py) on trusted fixtures. Never execute it during inspection. Resolve sibling IDs and leaf names, scoped cross-epic references and inherited gates. Unsupported reference forms yield uncertainty. Epic index ordering declarations alone create no edges. Traverse completed intermediates and whole-epic members. Require the epic itself to be done. Compare leaf and entry references after resolution. Preserve a cycle chain and unaffected branches.

| Evidence | Story closure and effect on dependents |
| --- | --- |
| Verified unlinked `done` | Closed, tasks null. Satisfies its own completion condition. |
| Verified unfinished work, including `built`, `in-review` or fully checked active tasks | Open. Blocks dependents. Checked active tasks can report `tasks-complete`. |
| `archived` pending a plan or registry update | Open with attention and verified counts when the receipt and current main hashes verify. Blocks dependents. |
| `creating`, `archiving`, `recovery-required` | Attention. Withhold positive readiness. Report uncertainty when ownership or outcome cannot be proven. |
| Linked `done` and `closed` | Require matching marker, exclusive archive, exact file hashes, synchronization evidence and nonempty completed counts matching the receipt. Return `closure: closed` and verified counts. This satisfies the story’s completion condition. Later main-spec edits are allowed. |
| Contradictory status, uncertain ownership or bad receipt | Unknown closure and diagnostic. Return null for unverified counts. Preserve independently verified identity, status and progress. |

Follow existing legacy receipt checks for closed archives without recorded deltas. Never use that exception for pending closure. Precedence is `invalid`, `unknown`, `blocked`, then `ready`. A proven missing target, self-reference or cycle is invalid. Incomplete evidence or conflicting declarations yield unknown. An unresolved list is null. A verified empty list is `[]`. Uncertain evidence for the selected story yields unknown readiness even with no prerequisites. Only consistent selected evidence and a fully verified reachable graph can yield ready. A known unfinished prerequisite yields blocked when no stronger error applies.

## Operational and security posture

**Authority.** The client chooses one absolute, physical project directory and launches a pinned Node executable and package by absolute path. It supplies a trusted working directory outside the target, an allowlisted environment and private pipes. Apply this boundary before Node starts. Exclude shell evaluation, inherited startup options, loader variables, project search paths, caches, package managers and automatic downloads. Load the reader only from the verified distribution. Never accept executable locations from project data. Failure to establish this boundary means no launch.

**Threat model.** Treat every name, byte and project version claim as hostile. Allow concurrent edits, renames, hard links and symlink substitutions. Trust the OS, caller, installation tree, root selection and local mount namespace. Require a local volume without adversary-controlled mounts, virtual devices or privileged attackers. An unsupported environment is unavailable. The root means the directory object acquired at session start. Replacing the path cannot transfer authority. The path grants authority at acquisition time. If a client requires continuity with a previously opened directory, path alone is insufficient. Refuse that request without a trusted identity binding before the first project read. The path-only interface does not provide continuity across sessions.

**Reader policy.** [Apple's open documentation](https://github.com/apple-oss-distributions/xnu/blob/main/bsd/man/man2/open.2) and the local SDK identify candidate primitives. Their presence in headers alone cannot qualify a platform.

1. Open the absolute root as a directory with `O_NOFOLLOW_ANY`. Reject aliases through symlinks, including dangling links. Pin its descriptor and identity.
2. Reject absolute child paths, traversal, empty or ambiguous components, separators in IDs, NUL and noncanonical encodings. Map a saved OpenSpec root of `.` to the root handle.
3. For each request, use one root-relative `openat` lookup with `O_RESOLVE_BENEATH` and `O_NOFOLLOW_ANY`. Never trust a checked string or resume from a moved descendant. Require `O_DIRECTORY` for directories and `O_UNIQUE` for files. Use read-only, close-on-exec, nonblocking and no-controlling-terminal flags as applicable.
4. Check descriptor type, volume, identity and regular-file link count before reading. Reject special files, multiple links, ambiguous case or normalization aliases and cross-volume access. Enumerate only through checked directory descriptors. Recheck identities and link counts after reading. Fail on missing or ineffective protections, without weaker retries.
5. Constrain paths by role as well as root. Read only guard metadata, saved sources, matching ticket folders, orphan listings, marker files, task files and required archive evidence. Never follow document links, prior migration paths, arbitrary receipt keys or schema redirects. Derive main-spec paths from validated deltas.

**Consistency.** Record identities, exact bytes or digests, membership and confirmed absence in memory. Repeat all relevant observations through the same boundary before emission. A new plan, missing marker, changed checklist or replaced archive invalidates derived fields and reachable dependents with `SOURCE_CHANGED`. Preserve independent facts. Recheck the root binding without reading from a replacement. Losing selection, guard integrity or the reader session invalidates the report. Verification detects drift between observations. It cannot guarantee atomicity or detect every transient edit. Confinement must hold even when drift goes undetected.

**Resource and privacy controls.** Bound file and aggregate bytes, listings, depth, parser expansion, graph work, output and elapsed time. Reject duplicate keys, unsafe numeric IDs, YAML aliases and custom tags. Stop on exhaustion without publishing a truncated success. Terminate the reader on cancellation. Forbid writes, temporary files, locks, caches and repairs in the project. Disable telemetry. Test content, mode, membership, links and modification times. Filesystem-managed access times require separate host controls if preservation is required.

Return only approved fields, scoped relative paths and controlled English diagnostics. Preserve project text in its original language as inert untrusted data. Exclude raw file snippets, external paths, stack traces and executable suggestions from project content. Surface failures to the caller locally. There is no background service, credential, hosted alert channel or model invocation.

## Rollout and risks

Qualify the reader on a Mac first. Then compare passive interpretation with trusted reference fixtures. Expose inspection only when the installed package passes both safety and report checks. The [build](../../../scripts/build.ts) copies assets into the distribution. The existing [CI](../../../.github/workflows/ci.yml) and [package workflow](../../../.github/workflows/release.yml) run on Ubuntu. They cannot establish Mac behavior. Build the native artifact on a trusted Mac, bind its digest and executable mode to the package, and exercise the same tarball on Mac and Ubuntu. Never compile or fetch a helper during inspection.

| Controlled fixture | Required observation | Coverage |
| --- | --- | --- |
| Install outside disposable roots. Plant sentinel ticket scripts in both locations, batch imports, local packages, preload files and command shims. | Observe child processes and module origins. Only the trusted reader launches. Sentinels remain untouched on every outcome. | R28, R30, R31 |
| Substitute root, parent or leaf at deterministic barriers before open, enumeration and verification. Include dangling links, hard links to an external sentinel, FIFO, socket and traversal. | Audit opens and reads, including failed attempts. No external target is consumed. Check stdout and stderr separately. Compare manifests, discounting only harness edits. Test real-directory replacement before acquisition, moving a parent outside during lookup and case aliases. | R29–31 |
| Absent config with a discoverable initiative, config loss with registry, denied access, guards, missing helper, unsupported Mac, unknown pin, malformed config, empty index. | Assert exact type, exit, state and issue. No discovery, alternate process or invented empty backlog. | R27–32 |
| Two initiatives share IDs. Selected 1.1 owns active story-1-1 with one of three tasks complete. Story 1.2 requires it. | Only selected rows appear. Counts are 3/1/2 for total/completed/remaining. Closure is open. The blocker chain is 1.2 → 1.1. | R33–34 |
| Bare entry, leaf without plan, unreadable plan, missing versus empty tasks, duplicate ownership, broken graph, inherited gate, independent branch. | Expect planned, backlog and unknown respectively. Assert null versus zero, exact chains and unaffected progress. A cycle or empty checklist with surviving rows yields partial and exit 1. | R33–35 |
| Native and migrated closure, later main edits, pending archive, bad marker, corrupt receipt, unlinked done. Change a plan, listing, registry or guard during refresh. | Only verified completions satisfy prerequisites. Propagate drift through affected evidence. A verified pending archive yields partial and exit 1. A changed selection yields unavailable and exit 1. | R34–35 |
| Timeout, over-budget data, reader crash, malformed JSON, wrong kind, foreign version and exit mismatch. | No fallback or silent success. A stale snapshot never becomes current. | R31–32, R37 |
| Trusted reference copies with [ticket](../../../test/bmad7.test.ts), [graph](../../../test/dependencies.test.ts), [status](../../../test/status.test.ts) and [selection](../../../test/status-project.test.ts) expectations. | Compare fields with hand-checked results and pinned tools only on trusted copies. Verify status schema 1, existing command outputs, exit codes and unchanged project pins. Allow additive help for inspection. | R27, R36–37 |

Capture before/after hashes, file types, names, symlink text, modes and modification times. Monitor attempted writes as well as final contents. Run adversarial fixtures only against inspection. Check the [packaged guide](../../../docs/usage.md) examples from a clean installation, including recovery and unsupported hosts. Any escape, write, execution, false readiness or legacy regression blocks enablement. Roll back by disabling inspection or restoring a previously qualified package. Leave projects intact.

| Approver | Area | Status |
| --- | --- | --- |
| Maintainer | Platform, packaging direction, command, compatibility policy, availability and story closure | Agreed in architecture discussion |
| Maintainer | Complete proposal and replanning handoff | Approved for replanning |
| Maintainer | Supported runtime matrix and fixture evidence | Required before enablement |

## Cost and effort

The new costs are native build and verification on Mac, a second interpretation of the pinned ticket format, and recurring parity checks. Archive verification scales with archived bytes. Computing blocker chains for every row can dominate large graphs. Cache verified evidence only within one invocation. No hosted infrastructure, metered API, project migration or external Python installation is needed for inspection.

**Guidance for Sofia.** The following review boundaries inform the five approved stories in epic 4.

| Boundary | Can proceed against | Exit evidence |
| --- | --- | --- |
| Client contract and compatibility | Four outcomes and agreed identity rules | Golden JSON, pin matrix and negative client cases |
| Trusted launch and file access | Fixed reader protocol and Mac trust assumptions | Installed-package confinement, resource and substitution checks |
| Ticket and graph interpretation | In-memory fixture observations | Pinned Method parity including incomplete data |
| Ownership, tasks and closure | Scoped tickets and recorded workflow evidence | Active changes, native and migrated archives, localized failures |
| End-to-end report | All preceding contracts | Drift propagation, compatibility, isolated package checks and English guide |

Define the wire examples and validate Mac feasibility early. Model graph and workflow evidence independently, then join them for readiness. Include safety and negative checks at each boundary. Never ship a temporary path-based reader.

Review [workflow status](../../../openspec/specs/workflow-status/spec.md) for the additive report, [project integration](../../../openspec/specs/project-integration/spec.md) for explicit inspection-only pin rules and [distribution](../../../openspec/specs/cli-distribution/spec.md) for native packaging. Document passive equivalence against [dependency](../../../openspec/specs/story-dependencies/spec.md) and [closure](../../../openspec/specs/change-completion/spec.md) rules. Keep the existing workflows intact.

## Open questions

| Decision or proof | Owner | Needed by |
| --- | --- | --- |
| Which macOS releases, processors and local filesystems enforce all required flags? How will builds be signed and verified? | MadOpenSpec maintainer | Before promising a supported matrix |
| What file, graph, output and time limits fit representative Dashboard workspaces? | Maintainer with Dashboard consumer | Before freezing fixture budgets |
| Which exact project pins pass parity, starting with 0.7.1? | MadOpenSpec maintainer | Before allowlisting each pin |
