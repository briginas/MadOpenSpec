---
title: BMAD 7 Support
project: MadOpenSpec
targetRelease: "0.5.0"
inputDocuments:
  - README.md
  - docs/usage.md
  - openspec/specs/project-integration/spec.md
  - openspec/specs/toolchain-setup/spec.md
  - openspec/specs/workflow-status/spec.md
  - openspec/specs/story-dependencies/spec.md
  - openspec/specs/story-change-preparation/spec.md
  - openspec/specs/change-completion/spec.md
  - openspec/specs/agent-workflow/spec.md
  - openspec/specs/cli-distribution/spec.md
---

# MadOpenSpec — BMAD 7 Support

## Overview

Teams adopting BMAD 7 should be able to take a local story through the same OpenSpec review, implementation and closure process as teams using BMAD 6. Existing projects choose when to migrate. The first release covers repository-backed tickets within the project root. External trackers and cross-repository writes are out of scope.

## Requirements and coverage

| Requirement | Story | Planning label | Expected change ID |
| --- | --- | --- | --- |
| Preserve BMAD 6 behavior behind a shared interface | 1.1 | `extract-bmad-adapter` | `story-1-1` |
| Connect and inspect a BMAD 7 ticket tree | 1.2 | `support-bmad7-backlog` | `story-1-2` |
| Prepare, implement and close a BMAD 7 story | 1.3 | `support-bmad7-story-lifecycle` | `story-1-3` |
| Install BMAD 7 explicitly and configure planning | 1.4 | `support-bmad7-setup` | `story-1-4` |
| Migrate existing projects on request | 1.5 | `migrate-bmad6-projects` | `story-1-5` |
| Default fresh installations to BMAD 7 | 1.6 | `default-to-bmad7` | `story-1-6` |

### Accepted baseline and proposed changes

The linked OpenSpec requirements and scenarios define accepted behavior. FR1–FR6 describe the work to support BMAD 7.2.1 and its [ticket tree](https://docs.bmad-method.org/reference/ticket-tree/). Recheck the relevant specs when preparing each story, since earlier stories may have changed them.

| OpenSpec capability | Accepted behavior to preserve | Work in this epic |
| --- | --- | --- |
| [Project integration](../../openspec/specs/project-integration/spec.md) | Explicitly connect a local BMAD 6.12.4 backlog and OpenSpec 2.1.1. Protect story identities and links across retries. | Isolate BMAD 6 handling (1.1), identify tickets across initiatives (1.2) and preserve links during explicit migration (1.5). |
| [Workflow status](../../openspec/specs/workflow-status/spec.md) | Report stories, links and blockers without creating changes. | Preserve existing reports (1.1) and read tickets with or without plans (1.2). |
| [Story dependencies](../../openspec/specs/story-dependencies/spec.md) | Require `done` and verify closure for linked prerequisites. Unknown dependencies block implementation. | Apply these checks to `after` references (1.2) and verify equivalent decisions after migration (1.5). |
| [Story preparation](../../openspec/specs/story-change-preparation/spec.md) | Reuse the linked change and preserve manual edits. | Resolve the source and requirements from the selected ticket (1.3). |
| [Agent workflow](../../openspec/specs/agent-workflow/spec.md) | Compare plans with accepted specs, plan only outstanding work and require approval before implementation. | Preserve approval and readiness checks for tickets (1.3) and deliver planning guidance to BMAD 7 agents (1.4). |
| [Change completion](../../openspec/specs/change-completion/spec.md) | Confirm the archive before marking a story done. Resume interrupted writes without reapplying the delta. | Update the selected ticket's plan (1.3) and preserve closure evidence during migration (1.5). |
| [Toolchain setup](../../openspec/specs/toolchain-setup/spec.md) | Install pinned versions, preview changes, preserve compatible installations and keep setup separate from connection. | Offer BMAD 7 explicitly (1.4), keep migration opt-in (1.5) and change the default for fresh projects (1.6). |
| [CLI distribution](../../openspec/specs/cli-distribution/spec.md) | Publish the tested npm tarball from a matching tag before announcing the GitHub release. | Exercise both BMAD versions with the packaged CLI (1.6). The publication process stays unchanged. |

### Delivery and release sequence

Use the separately installed MadOpenSpec 0.4.0, BMAD 6.12.4 planning profile and OpenSpec 2.1.1 to manage this backlog through the closure of Story 1.6. Prepare one linked change at a time. Review its design, delta specs and tasks before implementation. Exercise the development CLI in isolated test projects.

After all six stories close, rehearse migration on a copy of this repository with the 0.5.0 release candidate. Compare all six links, archives, receipts, statuses and dependency checks before and after migration. Resolve discrepancies before release. Upgrade this working repository only after publishing 0.5.0, using the explicit migration procedure.

## Epic 1: BMAD 7 Support

As a maintainer, I want to adopt BMAD 7 without losing the connection between planned stories, accepted specifications and archived changes.

### Story 1.1: Extract the BMAD 6 adapter

As a maintainer, I want version-specific backlog and status handling isolated so that adding BMAD 7 leaves existing projects usable.

**Dependencies:** none

**FR1:** Expose story identity, source evidence, dependencies, current status and completion writes through a shared adapter. Keep approval, readiness policy and archive verification in MadOpenSpec.

**Acceptance Criteria:**

- **Given** a connected BMAD 6.12.4 project, **when** the CLI reads the backlog, checks dependencies or closes a story through the adapter, **then** existing text, JSON, exit codes, registry format and completion behavior remain compatible.
- **Given** malformed or concurrently edited BMAD documents, **when** a check or write runs, **then** existing diagnostics and write protections still apply. Read-only calls leave the project unchanged.
- **Given** the refactor, **when** the current unit and packaged CLI smoke suites run, **then** they pass without a project migration or a change to the default installer.

### Story 1.2: Connect and inspect a BMAD 7 backlog

As a developer, I want to inspect a local BMAD 7 initiative so that I can identify the next story eligible for implementation.

**Dependencies:** Story 1.1

**FR2:** Connect an existing BMAD 7.2.1 repository store and resolve its stories, plans and structured prerequisites through the versioned ticket interface.

**Acceptance Criteria:**

- **Given** a local initiative with stories both with and without plans, **when** I connect and request status, **then** each story has an unambiguous identity, title, source and current state. Inspection creates no plans and changes no tickets.
- **Given** two initiatives with the same story number, **when** selection is ambiguous, **then** the CLI requires explicit selection and never reuses a link from another initiative.
- **Given** sibling, cross-epic and whole-epic `after` dependencies, **when** I check a story, **then** the result covers all reachable prerequisites. An unfinished prerequisite blocks implementation, including one at `in-review` or `built`. A linked prerequisite also requires verified closure.
- **Given** an unresolved reference, cycle, inconsistent source or unsupported tracker, **when** I inspect readiness, **then** the diagnostic identifies the problem and the affected story cannot start.

### Story 1.3: Complete a BMAD 7 story through OpenSpec

As a developer, I want to prepare, apply and close a selected ticket so that the accepted specs and ticket status agree after closure.

**Dependencies:** Story 1.2

**FR3:** Link one local ticket to one OpenSpec change and update its plan only after verified archiving.

**Acceptance Criteria:**

- **Given** a selected ticket and valid input, **when** I prepare it twice, **then** the same linked change is returned and manual refinements survive. Apply requires approval and a fresh successful dependency check.
- **Given** incomplete tasks, failed strict validation or an unconfirmed archive, **when** I close the change, **then** the ticket remains unfinished.
- **Given** a confirmed archive, **when** close succeeds, **then** only the selected ticket becomes `done`, its existing plan content is preserved and the registry records verifiable closure evidence.
- **Given** an interruption after archiving, **when** I retry, **then** the CLI verifies the archive and completes pending writes exactly once without applying the delta again.

### Story 1.4: Install BMAD 7 and configure planning

As a project owner, I want to opt into a reproducible BMAD 7 installation so that the team can plan against accepted OpenSpec behavior.

**Dependencies:** Story 1.3

**FR4:** Support explicit BMAD 7 setup for Codex with pinned installer and module versions, planning and full profiles, and project-local customization.

**Acceptance Criteria:**

- **Given** a fresh project, **when** I preview BMAD 7 setup, **then** the CLI reports the selected versions, profile and actions without network access or writes. The actual installation verifies the selected modules and runtime.
- **Given** a planning installation, **when** the team creates or revises requirements and stories, **then** BMAD consults the accepted OpenSpec specs before proposing outstanding work. Russian conversations and English documents can be configured independently.
- **Given** a compatible project, **when** I repeat setup, **then** it preserves files, timestamps, customizations, unrelated skills and existing OpenSpec content. Conflicts stop setup before installation. Setup never connects or migrates a backlog.

### Story 1.5: Migrate a connected BMAD 6 project

As a project owner, I want to preview and explicitly migrate my project so that existing story links remain verifiable and interruptions are recoverable.

**Dependencies:** Story 1.4

**FR5:** Coordinate the [BMAD 6 to 7 migration](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmod-method/migration-1.toml) with MadOpenSpec's registry, source paths and closure evidence.

**Acceptance Criteria:**

- **Given** an existing project, **when** I run ordinary setup, update or status, **then** it stays on BMAD 6. An explicit migration preview reports mappings, affected files and blockers without writing.
- **Given** migrated tickets, **when** matching old status keys to ticket identities, **then** the migration checks `v6_key` and source evidence. Missing, duplicate or conflicting mappings prevent reassignment. Unknown dependencies cannot silently become an empty list.
- **Given** active and closed links, **when** migration succeeds, **then** active work can resume and closed stories retain verifiable markers, archive paths and receipts. Dependency decisions agree with the original project.
- **Given** a simulated interruption during conversion, **when** the documented recovery procedure runs, **then** it can restore a consistent original state or resume safely without duplicate changes or lost history.

### Story 1.6: Default new projects to BMAD 7

As a new user, I want the standard setup to install BMAD 7 while existing teams can keep using BMAD 6 until they choose to migrate.

**Dependencies:** Story 1.5

**FR6:** Switch fresh installations to the BMAD 7 planning profile and document supported versions, selection, migration and recovery.

**Acceptance Criteria:**

- **Given** an empty project, **when** I run default setup from the packaged CLI, **then** preview and installation agree on BMAD 7 and the planning profile. A sample local story completes the connect, prepare, apply and close workflow.
- **Given** an existing BMAD 6 project or an explicit supported version selection, **when** I run setup, **then** the CLI respects the existing or chosen version and rejects incompatible requests without conversion.
- **Given** the packaged release candidate, **when** the release checks run, **then** both supported versions pass their smoke scenarios and the usage guide explains how to verify the selected version and recover a migration.
