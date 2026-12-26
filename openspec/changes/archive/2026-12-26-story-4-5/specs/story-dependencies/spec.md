# Spec Delta

## ADDED Requirements

### Requirement: Explain inspection blockers across the verified graph

Inspection SHALL traverse every verified prerequisite in the saved initiative, including completed intermediates, inherited gates, whole-epic members and their prerequisites. Each required epic must itself be done. For every proven unfinished prerequisite, `blockedBy` MUST include one shortest `chain` from the selected story, `storyId`, nullable `title`, `bmadStatus` and `phase`. An epic blocker uses `type: epic`, its slug as `storyId` and a null phase.

#### Scenario: Direct blocker
- **GIVEN** 1.2 requires 1.1 and its active change has one of three tasks complete
- **WHEN** inspection verifies both stories
- **THEN** 1.2 reports `blocked` and the chain `1.2 → 1.1` with the title, raw status and active phase of 1.1
- **AND** 1.1 retains counts of 3 total, 1 completed and 2 remaining

#### Scenario: Competing paths through completed stories
- **GIVEN** 3.1 requires closed 2.1 and 2.2, both lead to open 1.1 and only 2.2 requires it directly
- **WHEN** inspection traverses the graph in either declaration order
- **THEN** 1.1 appears once with `3.1 → 2.2 → 1.1` and neither closed story appears as a blocker

#### Scenario: Inherited gate
- **GIVEN** 3.1 inherits a gate on open epic `epic-core` containing closed 1.2 which requires open 2.1
- **WHEN** inspection evaluates 3.1
- **THEN** the blockers include `3.1 → epic-core` and `3.1 → epic-core → 1.2 → 2.1`
- **AND** closing the epic alone leaves 2.1 as a blocker and reopening a member adds that member

#### Scenario: Closure evidence
- **GIVEN** a required story is built, in review, fully checked but active, or verifiably archived awaiting final writes
- **WHEN** inspection evaluates its dependents
- **THEN** the open story blocks them even if a pending plan already says `done`
- **AND** a verified unlinked completion or verified native or migrated closure satisfies only that story's own completion condition

### Requirement: Rank inspection readiness by verified evidence

Inspection SHALL evaluate each story independently using `invalid`, `unknown`, `blocked`, then `ready` in descending priority. It MUST retain proven blockers and report scoped diagnostics for graph errors without changing verified workflow facts. Only consistent selected evidence and a fully verified, satisfied reachable graph permit `ready`.

#### Scenario: Mixed branches
- **GIVEN** a story reaches an open prerequisite, an uncertain declaration and a proven cycle through an epic gate
- **WHEN** the client varies traversal order
- **THEN** the result stays `invalid` with a closed cycle chain and the proven blocker
- **AND** removing the cycle leaves `unknown` and resolving the uncertainty leaves `blocked` until the last prerequisite closes

#### Scenario: Proven structural error
- **GIVEN** a verified declaration targets itself or a target proven absent from intact sources
- **WHEN** inspection evaluates the declaring story and its dependents
- **THEN** each affected result is `invalid` with the offending IDs and a scoped diagnostic
- **AND** an independent consistent story with no prerequisites stays `ready`

#### Scenario: Incomplete proof
- **GIVEN** a reference is disputed or the target index, ownership or receipt cannot be verified
- **WHEN** inspection cannot prove a graph error
- **THEN** affected readiness is `unknown` with a diagnostic and no invented blocker for the uncertain target
- **AND** verified lists remain available and an unresolved list stays null

#### Scenario: Empty prerequisites
- **GIVEN** a story has no prerequisites but its plan is unreadable, ownership is uncertain or the verified phase is `creating`, `archiving` or `recovery-required`
- **WHEN** inspection evaluates that story
- **THEN** readiness is `unknown` despite an empty blocker list and interrupted phases retain `attention`

#### Scenario: Satisfied graph
- **GIVEN** the selected story has consistent evidence and every reachable requirement is verified and satisfied
- **WHEN** inspection evaluates readiness
- **THEN** the result is `ready` with no blockers even if the selected story itself is unfinished
- **AND** the result grants no approval and cannot replace a targeted implementation check
