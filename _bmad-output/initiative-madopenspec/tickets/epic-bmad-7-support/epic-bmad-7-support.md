---
type: epic
title: BMAD 7 Support
parent: initiative-madopenspec
covers: ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10", "R11", "R12", "R13"]
sources: ["_bmad-output/initiative-madopenspec/archive-v6/epics.md"]
companions: ["_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md"]
status: done
risk: low
---

# BMAD 7 Support

## Description

A maintainer can adopt BMAD 7 while keeping the connection between planned stories, accepted specifications and archived changes.

## Outcome

Teams can take a local BMAD 7 ticket through review, implementation and verified closure while existing BMAD 6 projects choose when to migrate.

## Requirements

- R1 (parent R1): A maintainer can install the published CLI, preview setup, and reuse compatible tools and local settings. Conflicts stop installation before it changes the project.
- R2 (parent R2): A maintainer can connect an existing BMAD 6.12.4 backlog to a local OpenSpec 2.1.1 project using the `spec-driven` schema. Setup and connection are separate actions. Connecting preserves the planning documents and existing specifications.
- R3 (parent R3): During BMAD planning, the agent compares the request and available product documents with relevant main specifications, including changes made directly through OpenSpec. It identifies remaining work, carries forward constraints and asks the user to resolve conflicts that would change the plan.
- R4 (parent R4): A developer can inspect progress and trace blockers separately. A developer can prepare a blocked story. Implementation can start only after MadOpenSpec verifies completion of all direct and indirect prerequisites.
- R5 (parent R5): A developer can prepare one change with requirement references, proposed behavior and tasks. Repeating preparation preserves manual edits. A change to an approved outcome requires renewed review of the same linked change.
- R6 (parent R6): Before starting or resuming implementation, the agent confirms approval and checks current dependencies. It tracks tasks in OpenSpec and runs the applicable project checks during implementation.
- R7 (parent R7): A maintainer can close the change once all required artifacts are present, the task list contains at least one task, all tasks are complete, and strict validation passes. After OpenSpec confirms the archive and synchronization of the main specs, MadOpenSpec marks the selected story `done`. Other stories and the epic keep their statuses.
- R8 (parent R8): Expose story identity, source evidence, dependencies, current status and completion writes through a shared adapter. Keep approval, readiness policy and archive verification in MadOpenSpec.
- R9 (parent R9): Connect an existing BMAD 7.2.1 repository store and resolve its stories, plans and structured prerequisites through the versioned ticket interface.
- R10 (parent R10): Link one local ticket to one OpenSpec change and update its plan only after verified archiving.
- R11 (parent R11): Support explicit BMAD 7 setup for Codex with pinned installer and module versions, planning and full profiles, and project-local customization.
- R12 (parent R12): Coordinate the BMAD 6 to 7 migration with MadOpenSpec's registry, source paths and closure evidence.
- R13 (parent R13): Switch fresh installations to the BMAD 7 planning profile and document supported versions, selection, migration and recovery.

## Constraints

- C1 (NFR-1): Compatibility. A project with an incompatible CLI version receives an explicit update instruction before story work proceeds.
- C2 (NFR-2): Integrity. An ambiguous story, an unverifiable linked prerequisite or a conflicting write stops the affected operation. Read-only inspection leaves project files intact.
- C3 (NFR-3): Recovery. After a confirmed archive, a retry verifies the evidence and finishes pending writes without applying the delta twice. An uncertain archive outcome requires investigation.

## Done when

- Both supported BMAD versions pass the packaged setup and closure scenarios.
- Local tickets resolve to their own changes, and dependency checks stop blocked work.
- Explicit migration preserves all six links, archives, receipts, statuses and dependency decisions.

## Boundaries

The release supports repository-backed tickets within the project root. External trackers and cross-repository writes are outside its scope.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements
- prd — _bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md, Accepted requirements in 0.4.0 and Planned direction for 0.5.0
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, Invariants and rules
- backlog — _bmad-output/initiative-madopenspec/archive-v6/epics.md, Requirements and coverage
