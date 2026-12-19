---
type: prd
title: MadOpenSpec product requirements
project: MadOpenSpec
status: final
created: '2026-12-16'
updated: '2026-12-19'
baseline: '0.5.1'
targetRelease: '0.6.0'
inputDocuments:
  - README.md
  - docs/usage.md
  - openspec/specs/cli-distribution/spec.md
  - openspec/specs/toolchain-setup/spec.md
  - openspec/specs/project-integration/spec.md
  - openspec/specs/agent-workflow/spec.md
  - openspec/specs/workflow-status/spec.md
  - openspec/specs/story-dependencies/spec.md
  - openspec/specs/story-change-preparation/spec.md
  - openspec/specs/change-completion/spec.md
  - _bmad-output/initiative-madopenspec/archive-v6/epics.md
---

# MadOpenSpec product requirements

## What the product solves

MadOpenSpec links each selected BMAD story to one OpenSpec change. Developers can see which work can start, and maintainers can verify which changes reached the accepted specifications.

BMAD records planned work. OpenSpec keeps proposed changes separate from accepted behavior. MadOpenSpec checks prerequisites and records the evidence needed to close each story.

## Who uses it

- **Developers working with a coding agent** select a story, review the proposed behavior and tasks, implement the approved change, and check what remains.
- **Project maintainers** connect an existing backlog, preserve previously accepted behavior, investigate interrupted operations, and verify completed work before a release.

## Accepted requirements in 0.4.0

The linked OpenSpec requirements and scenarios define the detailed behavior. These product IDs summarize existing capabilities for planning. The [usage guide](../../../docs/usage.md) covers commands and recovery.

### Adopt MadOpenSpec in an existing repository

- **FR-101:** A maintainer can [install the published CLI](../../../openspec/specs/cli-distribution/spec.md), [preview setup](../../../openspec/specs/toolchain-setup/spec.md), and reuse compatible tools and local settings. Conflicts stop installation before it changes the project.
- **FR-102:** A maintainer can [connect](../../../openspec/specs/project-integration/spec.md) an existing BMAD 6.12.4 backlog to a local OpenSpec 2.1.1 project using the `spec-driven` schema. Setup and connection are separate actions. Connecting preserves the planning documents and existing specifications.

### Decide what to build

- **FR-103:** During [BMAD planning](../../../openspec/specs/agent-workflow/spec.md), the agent compares the request and available product documents with relevant main specifications, including changes made directly through OpenSpec. It identifies remaining work, carries forward constraints and asks the user to resolve conflicts that would change the plan.
- **FR-104:** A developer can [inspect progress](../../../openspec/specs/workflow-status/spec.md) and [trace blockers](../../../openspec/specs/story-dependencies/spec.md) separately. A developer can prepare a blocked story. Implementation can start only after MadOpenSpec verifies completion of all direct and indirect prerequisites.

### Take one story through review and closure

- **FR-105:** A developer can [prepare one change](../../../openspec/specs/story-change-preparation/spec.md) with requirement references, proposed behavior and tasks. Repeating preparation preserves manual edits. A change to an approved outcome requires renewed review of the same linked change.
- **FR-106:** Before starting or resuming implementation, the agent confirms approval and checks current dependencies. It tracks tasks in OpenSpec and runs the applicable project checks during implementation.
- **FR-107:** A maintainer can [close the change](../../../openspec/specs/change-completion/spec.md) once all required artifacts are present, the task list contains at least one task, all tasks are complete, and strict validation passes. After OpenSpec confirms the archive and synchronization of the main specs, MadOpenSpec marks the selected story `done`. Other stories and the epic keep their statuses.

## Quality and evidence of success

- **NFR-1:** Compatibility. A project with an incompatible CLI version receives an explicit update instruction before story work proceeds.
- **NFR-2:** Integrity. An ambiguous story, an unverifiable linked prerequisite or a conflicting write stops the affected operation. Read-only inspection leaves project files intact.
- **NFR-3:** Recovery. After a confirmed archive, a retry verifies the evidence and finishes pending writes without applying the delta twice. An uncertain archive outcome requires investigation.

A successful handoff lets a second developer find the archive from the story and verify completion even after later changes update the same main specification. A completed task list alone leaves the story open.

## Delivered in 0.5.x

### Planned direction for 0.5.0

The [first epic](../archive-v6/epics.md) added repository tickets, explicit migration and BMAD 7.2.1 as the default. The migrated repository retains the six original story links.

### Current baseline

Version 0.5.1 still supports BMAD 6.12.4. It defaults both languages to English for new installations and preserves existing settings.

## BMAD 7 only in 0.6.0

Maintainers will support one installed toolchain and one ticket workflow. The [second epic](../tickets/epic-bmad-7-only/epic-bmad-7-only.md) retires the BMAD 6 adapter, installer, document flags, migration command and positive release tests. The BMAD 6 promises in FR-102 and epic 1 apply through 0.5.x. FR-103 through FR-107 and NFR-1 through NFR-3 still govern the BMAD 7 workflow.

- R14: IF a project uses BMAD 6, THEN MadOpenSpec shall refuse project operations with migration guidance for MadOpenSpec 0.5.1.
- R15: IF a BMAD migration remains pending, THEN MadOpenSpec shall block writes and positive readiness decisions until recovery with the originating CLI.
- R16: WHEN upgrading a BMAD 7 project from 0.5.0 or 0.5.1, MadOpenSpec shall preserve verifiable ownership of active and closed changes.
- R17: MadOpenSpec shall use local BMAD 7.2.1 tickets exclusively for connection, inspection, readiness, change creation and completion.
- R18: MadOpenSpec shall install only BMAD 7.2.1 with the selected Codex profile and language settings.
- R19: The release pipeline shall verify the packaged BMAD 7 workflow without installing or exercising BMAD 6.
- R20: The usage guide shall direct BMAD 6 maintainers through MadOpenSpec 0.5.1 before upgrading to 0.6.0.

### Upgrade paths

| Starting point | Maintainer action | Proof before proceeding |
| --- | --- | --- |
| New repository | Preview setup and install BMAD 7, then connect a local initiative separately. | Setup reports the selected profile and languages. Connection names the intended initiative. |
| Native or migrated BMAD 7 on 0.5.x | Preview and run the 0.6.0 update. | Existing settings, story identities, blockers, active edits and closed archives survive. |
| Connected BMAD 6 without a pending operation | Back up the project. Use 0.5.1 for the [migration procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project). | Verify the BMAD 7 connection and story evidence with 0.5.1 before installing 0.6.0. |
| Incomplete migration | Keep the backup and journal. Resume or restore and abort with the CLI that began the migration. | The journal is cleared by that CLI. After abort the project still uses BMAD 6. |

The release succeeds when a clean installation completes a ticket, an upgraded project retains its history and rejected operations leave legacy projects untouched. No release step converts user documents.

## Keeping the plan current

When planning a change, check the affected main specifications first. Update this summary when a product decision changes, and use the [architecture decisions](../architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md) for implementation constraints. Keep detailed scenarios in OpenSpec and create stories only for outstanding work.
