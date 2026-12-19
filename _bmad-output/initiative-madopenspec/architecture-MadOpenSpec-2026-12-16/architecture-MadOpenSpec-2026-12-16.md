---
title: MadOpenSpec architecture
name: MadOpenSpec
type: architecture-spine
purpose: build-substrate
altitude: initiative
paradigm: Modular monolith
scope: Local CLI, agent skills and release package through MadOpenSpec 0.6.0
status: final
created: '2026-12-16'
updated: '2026-12-19'
binds: [cli-distribution, toolchain-setup, project-integration, agent-workflow, workflow-status, story-dependencies, story-change-preparation, change-completion]
sources:
  - package.json
  - src/
  - skills/
  - openspec/specs/
  - .github/workflows/release.yml
companions:
  - _bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md
  - _bmad-output/initiative-madopenspec/archive-v6/epics.md
---

# MadOpenSpec architecture

## Design paradigm

MadOpenSpec 0.4.0 is a modular monolith distributed as a local Node.js CLI with agent skills. The agent harness loads the skills and runs CLI commands. Each invocation reconstructs project state from files. The repository holds the durable records. The workflow requires no MadOpenSpec service or database.

The arrows show who calls whom. The [PRD](../prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md) describes the user outcomes.

```mermaid
flowchart TD
    Skills[Agent skills] --> CLI[MadOpenSpec CLI]
    Skills --> Apply[OpenSpec implementation workflow]
    CLI --> Setup[Setup, update and connection]
    CLI --> Read[Status and dependency checks]
    CLI --> Write[Create and close]
    Setup --> Install[Tool installers]
    Setup --> Project[Project configuration]
    Read --> BMAD[BMAD documents]
    Write --> BMAD
    Read --> Registry[Link registry]
    Write --> Registry
    Write --> Native[OpenSpec CLI]
    Native --> Files[Changes, main specs and archives]
    Apply --> Tasks[Change tasks and project code]
```

## Invariants and rules

AD-1 through AD-7 describe the original 0.4.0 design. For epic 2, apply the [0.6.0 decisions](#support-boundary-for-060) below wherever the source format or supported versions differ.

### AD-1: Separate human approval from machine checks [ADOPTED]

- **Binds** the [agent workflow](../../../openspec/specs/agent-workflow/spec.md), [skills](../../../skills/) and [CLI](../../../src/cli.ts).
- **Prevents** the agent from treating a generated change or a `ready` status as user approval.
- **Rule** — Planning skills consult the relevant main specs. The prepare skill translates the selected story into [structured input](../../../schemas/change-input.schema.json) and refines the generated artifacts. The apply skill confirms the active link and user approval, runs a fresh targeted check, then uses OpenSpec for implementation and task tracking. If the approved outcome changes, pause, revise the same change and obtain approval again. Run project checks before offering closure. The CLI validates records and artifacts. It cannot certify approval or test results.

### AD-2: Keep installation and connection independent [ADOPTED]

- **Binds** [toolchain setup](../../../openspec/specs/toolchain-setup/spec.md) and [project integration](../../../openspec/specs/project-integration/spec.md).
- **Prevents** installation from silently selecting a backlog or switching a connected project to another toolchain.
- **Rule** — [Setup](../../../src/setup.ts) records settings and steps in `.mad-openspec/setup-state.json`. [Connect](../../../src/connect.ts) validates existing sources and saves relative paths and version pins in `.mad-openspec/config.json`. [Project loading](../../../src/project.ts) checks the selected local OpenSpec root and `spec-driven` schema. Route supported pin changes through [update](../../../src/update.ts). Preserve compatible project settings and stop on conflicts.

### AD-3: Bind each story to one change [ADOPTED]

- **Binds** [story preparation](../../../openspec/specs/story-change-preparation/spec.md), [creation](../../../src/create.ts) and [registry validation](../../../src/state.ts).
- **Prevents** title changes, retries or an occupied directory from assigning the wrong change.
- **Rule** — Store each link under `stories["N.M"]` in `.mad-openspec/registry.json` (schema version 1). Record the backlog path, exact sprint key, optional story file, `story-N-M` change ID and SHA-256 hash of canonical input. After validating the input and target, persist `creating` before invoking OpenSpec. Match the directory's `.mad-openspec-link.json` against the story, source, change and hash before reuse. An interrupted create may fill missing files in a verified directory. Persist `active` once the initial proposal, deltas and tasks exist. Preserve edits and refine the change in place.

### AD-4: Evaluate readiness from current evidence [ADOPTED]

- **Binds** [workflow status](../../../openspec/specs/workflow-status/spec.md), [story dependencies](../../../openspec/specs/story-dependencies/spec.md) and [dependency evaluation](../../../src/dependencies.ts).
- **Prevents** unrelated dependency errors from blocking a story and stale evidence or unfinished prerequisites from letting it start.
- **Rule** — Report progress (`workflowState`) separately from readiness (`dependencyState`). Status and dependency checks read without acquiring the write lock or changing the project. Recheck tracked inputs before returning results and invalidate readiness if a source changed. Parse explicit dependency fields in the connected epic document. Check every reachable prerequisite against the current sprint and registry. An unlinked story needs an unambiguous `done`. A linked one also needs `closed`, a verified marker and archive, complete task counts and matching BMAD records. Before each implementation or resume, require `change check --story N.M --json` to report `ready` for that story. Keep preparation and recovery available to blocked stories.

### AD-5: Serialize project writes and detect conflicts [ADOPTED]

- **Binds** all CLI writers, [path validation](../../../src/project.ts) and [state storage](../../../src/state.ts).
- **Prevents** concurrent CLI writes, writes outside the project and partial registry replacement.
- **Rule** — Acquire `.mad-openspec/write.lock` exclusively for mutations. Resolve paths including symlink targets within the project. Replace registry files through a temporary file and rename. Recheck source snapshots at the relevant write boundaries. Editors and external tools can still change files. A multi-file operation can stop between writes, so recovery depends on the recorded phase.

### AD-6: Confirm the archive before completing BMAD [ADOPTED]

- **Binds** [change completion](../../../openspec/specs/change-completion/spec.md), [close](../../../src/close.ts), [OpenSpec](../../../src/openspec.ts) and [BMAD writes](../../../src/bmad.ts).
- **Prevents** a premature `done` or a second application of the same delta.
- **Rule** — Require a verified link, readable proposal, delta specs, design and tasks, a nonempty completed task list and strict validation. OpenSpec owns the merge and archive. Verify its response, archive location, marker, archived files and required main specs. Synchronization can succeed with zero changes when all operation counts are zero. Persist `archived` with a receipt containing archive metadata, file hashes and task counts. Then mark the selected sprint entry and optional registered story file `done` and persist `closed`.

### AD-7: Release the tested package [ADOPTED]

- **Binds** [CLI distribution](../../../openspec/specs/cli-distribution/spec.md), the [package manifest](../../../package.json) and [release workflow](../../../.github/workflows/release.yml).
- **Prevents** publishing a different build from the one checked in a clean consumer directory.
- **Rule** — Run CI and match the stable tag to the package version. Install the packed archive in isolation and check the CLI version and setup preview. Publish that tarball to npm. Check the registry integrity value against the tested tarball’s SHA-512 digest before creating the GitHub release. Exercise development builds in isolated projects and use the separately installed CLI for this repository.

## Registry phases and recovery

| Registry phase | Safe action |
| --- | --- |
| `creating` | Resume with matching input and verify ownership of any existing directory. |
| `active` | Refine or implement through the skills. On close, persist `archiving` with the change and main spec hashes before invoking archive. |
| `archiving` | An interrupted call leaves an uncertain outcome. A retry stops for recovery. If the CLI catches an archive error, it can restore `active` only if the change files and main specs still match their snapshots. |
| `recovery-required` | Inspect the [recovery guidance](../../../docs/usage.md), registry and files before any further archive attempt. |
| `archived` | Recheck the receipt against the archive and main specs. Finish outstanding BMAD writes and record `closed`. |
| `closed` | Verify archive evidence and BMAD consistency. Later edits to the main specs are allowed. |

## Stack

| Component | Version in the 0.4.0 baseline |
| --- | --- |
| Node.js | 22.20.0 minimum |
| TypeScript | 6.0.3 |
| BMAD core and BMM | 6.12.4 |
| OpenSpec | 2.1.1 |
| Python for automatic BMAD discovery | 3.11 minimum |

BMAD skills use `uv`. The [usage guide](../../../docs/usage.md) also documents connection with explicit paths.

## Historical transition to 0.5.0

The [first epic](../archive-v6/epics.md) isolated BMAD 6 and introduced the local BMAD 7.2.1 ticket store. Schema 3 binds a connection to one initiative. The registry still uses schema 1. Its status key identifies a scoped ticket for BMAD 7, while migrated entries also keep their original BMAD 6 identity. Version 0.5.1 can still coordinate the switch between these stores.

## Support boundary for 0.6.0

The [BMAD 7 only epic](../tickets/epic-bmad-7-only/epic-bmad-7-only.md) narrows the toolchain. The [implementation notes](../tickets/epic-bmad-7-only/architecture.md) map each decision to its affected contracts and verification cases.

### AD-8 — Separate migration from evidence verification

Retire the conversion command and its journal writer. Keep read-only detection of incomplete migrations, the write lock and snapshot checks. A finished migration leaves a supported schema 3 connection. Verify the original marker and receipt alongside current ticket ownership. This extends AD-2, AD-3 and AD-5.

### AD-9 — Use one ticket source

Replace the document paths in AD-3, AD-4 and AD-6 with initiative-scoped tickets, structured prerequisites and plan completion. Preserve AD-1, the registry phases and archive recovery. Keep source parsing separate from readiness policy without a second adapter.

### AD-10 — Verify the shipped BMAD 7 package

Apply AD-7 with a single pinned BMAD 7.2.1 dependency, local OpenSpec 2.1.1 and Python 3.11+ with PyYAML. Test the installed tarball from setup to closure. Keep migration instructions tied to the 0.5.1 tag.
