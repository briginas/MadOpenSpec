# story-dependencies Specification

## Purpose

Extract prerequisites deterministically from explicit BMAD story fields and check them before implementation. Explain what blocks a story while keeping independent stories available.

## Requirements

### Requirement: Structural validity of the extracted graph

The CLI MUST detect duplicate ticket IDs, duplicate edges, missing targets, self-dependencies and cycles across tickets and epic gates. Diagnostics SHALL identify participants and show a closed chain for a cycle. Uncertain references MUST remain unresolved even in an otherwise acyclic graph.

#### Scenario: Missing prerequisite story
- **WHEN** story 1.3 explicitly depends on story 9.1, which is absent from the backlog
- **THEN** the CLI reports `invalid` for that dependency and shows IDs 1.3 and 9.1

#### Scenario: Cross-epic cycle
- **WHEN** structured references link 1.1 to 2.1 and 2.1 to 1.1
- **THEN** the CLI reports `invalid` and the chain `1.1 -> 2.1 -> 1.1`

#### Scenario: Unknown part of the graph
- **WHEN** a ticket has unreliable prerequisite evidence in an otherwise acyclic graph
- **THEN** full extraction exits with 1 and retains the affected diagnostic

### Requirement: Read current sources without side effects

Extraction, check and status SHALL read current ticket evidence without locks, caches, metadata or edits. Extraction SHALL identify the initiative index and report SHA-256 hashes of the sources read. The CLI MUST recheck relevant sources, ownership and completion evidence before returning readiness.

#### Scenario: Dependency changes between calls
- **WHEN** a ticket’s structured prerequisites change between checks
- **THEN** the next check uses the new references without registration or cache removal

#### Scenario: Source changes during the check
- **WHEN** the connection, ticket tree, registry or required archive evidence changes during a check
- **THEN** the CLI reports `unknown` and `SOURCE_CHANGED` and denies permission to start

#### Scenario: Read-only commands
- **WHEN** the developer runs extraction, check, or status, regardless of the result
- **THEN** project files remain byte-for-byte identical, and the command creates no metadata or lock

### Requirement: Prerequisite completion

An unlinked prerequisite SHALL count as complete when its BMAD status is unambiguously `done`. For a linked story, the CLI MUST also verify the `closed` phase, archive, marker, and receipt. An active change, completed tasks, `review`, archiving, or a pending BMAD update MUST NOT establish completion. Unknown or conflicting data MUST prevent implementation from starting.

#### Scenario: Prerequisite completed through BMAD
- **WHEN** a prerequisite has no MadOpenSpec link and its sole BMAD status is `done`
- **THEN** it satisfies the dependency without requiring a change

#### Scenario: Archived prerequisite with an incomplete close
- **WHEN** a linked prerequisite is in phase `archived` and all its tasks are complete
- **THEN** the dependent story remains blocked until close completes successfully

#### Scenario: Closed story with unverifiable evidence
- **WHEN** a prerequisite has BMAD status `done` and phase `closed` but the archive or receipt cannot be verified
- **THEN** the check reports that completion is unknown and explains the verification failure
- **AND** implementation of the dependent story cannot start

#### Scenario: Main specs change after a successful close
- **WHEN** a prerequisite closed successfully and later changes updated the main specs through the normal workflow
- **THEN** those updates alone do not invalidate the prerequisite's confirmed completion

### Requirement: Targeted pre-implementation check

`change check --story N.M [--json]` SHALL verify the selected ticket, all reachable prerequisites and inherited gates, including dependencies of completed tickets. It SHALL return `storyId`, `dependencyState`, `dependsOn`, `epicGates`, `blockedBy` and `issues`. Only `ready` exits with 0. Blocked, unknown and invalid results exit with 1. Invalid arguments exit with 2.

#### Scenario: Incomplete direct dependency
- **WHEN** story 1.2 depends on incomplete story 1.1
- **THEN** the check returns `blocked` and exits with 1
- **AND** the message says that story 1.2 is blocked until story 1.1 is complete and includes the current title and status of 1.1

#### Scenario: Dependency chain
- **WHEN** 2.1 requires 1.3, which requires 1.1, and both are unfinished
- **THEN** the result includes both prerequisites and their chains from 2.1
- **AND** the message identifies 1.1 as the first prerequisite if eligible

#### Scenario: Transitive dependency through a completed story
- **WHEN** story 2.1 depends on completed story 1.3 but transitive prerequisite 1.1 is incomplete
- **THEN** the check blocks 2.1 and shows the chain `2.1 -> 1.3 -> 1.1`

#### Scenario: Unknown field on a reachable prerequisite
- **WHEN** a reachable ticket has an unreliable `after` field
- **THEN** the check returns `unknown` and exits with 1 even if that ticket is done
- **AND** the diagnostic identifies the ticket and source

#### Scenario: Independent story with an unrelated graph error
- **WHEN** the selected ticket has no prerequisites and another branch contains an unresolved reference or cycle
- **THEN** the selected check returns `ready` and exits with 0
- **AND** full extraction reports the unrelated problems

#### Scenario: All prerequisites complete
- **WHEN** all reachable ticket dependencies and gates are known, valid and verifiably complete
- **THEN** the check returns `ready` with an empty `blockedBy` and exits with 0

### Requirement: Preparation and recovery remain available

Unfinished, unknown or invalid prerequisites MUST NOT by themselves prevent preparation, refinement, close or recovery. The CLI SHALL read current dependencies independently of the original change input and verify ownership and operation-specific preconditions.

#### Scenario: Prepare a change in advance
- **WHEN** the developer prepares a change for a story with incomplete or unknown prerequisites
- **THEN** preparation can proceed and the implementation restriction is reported explicitly

#### Scenario: Correct the field of a story with an existing change
- **WHEN** the owner corrects the ticket’s `after` field and the CLI reads it again
- **THEN** the existing change retains its original input hash, marker, artifacts and link

#### Scenario: Recover a prerequisite story
- **WHEN** a prerequisite needs another close attempt while its upstream dependencies are unresolved
- **THEN** close remains available and verifies its own preconditions

### Requirement: Resolve structured BMAD 7 prerequisites

Extraction, status and targeted checks SHALL resolve only structured `after` references and inherited epic gates through the BMAD 7.2.1 ticket interface. They MUST evaluate sibling, cross-epic and whole-epic prerequisites within the selected initiative. Ticket order, narrative text and manually supplied graphs MUST NOT establish edges.

#### Scenario: Sibling and cross-epic chain
- **GIVEN** 2.2 depends on sibling 1 and 2.1 depends on 1.3 in another epic
- **WHEN** the developer extracts dependencies and checks 2.2
- **THEN** extraction reports 2.1 as the direct dependency of 2.2
- **AND** an unfinished 1.3 blocks 2.2 with the chain 2.2 → 2.1 → 1.3 even if 2.1 is done

#### Scenario: Whole epic and inherited gate
- **GIVEN** a ticket or its enclosing epic requires a whole upstream epic
- **WHEN** the developer checks the ticket
- **THEN** the check requires the upstream epic to be done and traverses its members and their prerequisites
- **AND** an unfinished member or an open epic appears in the blocking chain

#### Scenario: Known empty list
- **GIVEN** the ticket interface resolves no direct prerequisites or inherited gates
- **WHEN** the developer extracts the ticket's dependencies
- **THEN** the list is known and empty regardless of ticket order or narrative mentions

#### Scenario: Invalid graph
- **GIVEN** an `after` reference cannot be resolved or forms a cycle through tickets or epic gates
- **WHEN** the developer checks an affected story
- **THEN** the CLI reports the unresolved reference or closed cycle chain, returns `invalid` and exits with 1
- **AND** a separately verifiable branch retains its own result

#### Scenario: Extraction report
- **WHEN** the developer runs `dependencies extract --json`
- **THEN** stdout contains a single report with ticket IDs, titles, extraction states, direct dependencies, epic gates and diagnostics
- **AND** a known valid graph exits with 0, unknown or invalid data or read errors exit with 1 and invalid arguments exit with 2

#### Scenario: Uncertain list
- **WHEN** the interface cannot establish a ticket’s direct prerequisites because its sources disagree
- **THEN** the report identifies the affected ticket and source and keeps unresolved dependencies null instead of assuming independence

### Requirement: Verify BMAD 7 completion from current sources

MadOpenSpec SHALL require `done` for every prerequisite and verify the scoped link, closed phase, marker, archive, receipt and completed task counts for each linked prerequisite. It MUST deny readiness when the selected ticket or reachable evidence is inconsistent, unavailable or changes during inspection.

#### Scenario: Upstream review is insufficient
- **GIVEN** the BMAD ready list accepts a prerequisite at `in-review` or `built`
- **WHEN** the developer checks the dependent story
- **THEN** MadOpenSpec reports `blocked` with the prerequisite's ID, raw status and chain and exits with 1

#### Scenario: Linked completion
- **GIVEN** a prerequisite has a `done` plan and a matching link
- **WHEN** the developer checks the dependent story
- **THEN** an open link still blocks and unverifiable closure yields `unknown` with a diagnostic
- **AND** when closure is verified and all other prerequisites are satisfied the result is `ready`

#### Scenario: Conflicting dependency data
- **GIVEN** a ticket file and its entry disagree on `after` or the interface reports unreliable plan data
- **WHEN** a developer checks a story that depends on the affected record
- **THEN** the check identifies the conflict and exits with 1 without treating uncertain dependencies as an empty list

#### Scenario: Concurrent edit
- **GIVEN** the CLI has read the ticket tree
- **WHEN** a source changes or a previously absent plan appears before the check finishes
- **THEN** the check returns `unknown` with `SOURCE_CHANGED` and exits with 1
- **AND** the read creates no lock, plan, cache or change

### Requirement: Resolve inspection prerequisites from confined ticket evidence

Inspection SHALL resolve structured ticket and enclosing epic `after` declarations in memory within the saved initiative. It MUST expose direct story IDs in `dependsOn` and whole-epic slugs in `epicGates`, including inherited gates. Compare resolved targets across entry and leaf declarations. An affected list MUST be null when uncertain, with a scoped diagnostic. Verified empty lists MUST be `[]`. Declaration resolution alone MUST NOT establish readiness or closure.

#### Scenario: Equivalent sibling references
- **GIVEN** entry 2.2 names sibling 1 and its leaf names the corresponding file with or without the `.md` suffix
- **WHEN** inspection resolves both declarations
- **THEN** both identify 2.1 and the story reports it once without a disagreement

#### Scenario: Cross-epic reference and inherited gate
- **GIVEN** a ticket requires `1.3` and an entire upstream epic, and its enclosing epic declares another whole-epic prerequisite
- **WHEN** inspection resolves the selected initiative
- **THEN** `dependsOn` contains 1.3 and `epicGates` contains both verified slugs without expanding their members

#### Scenario: No declared prerequisites
- **GIVEN** the initiative index specifies epic ordering and the story text mentions earlier tickets
- **WHEN** inspection confirms no structured ticket prerequisites or enclosing epic gates
- **THEN** `dependsOn` and `epicGates` are both empty arrays

#### Scenario: Conflicting targets
- **GIVEN** the entry and leaf resolve to different sibling stories but agree on the gates
- **WHEN** inspection compares the resolved declarations
- **THEN** `dependsOn` is null with a diagnostic identifying the ticket and source
- **AND** verified gates, identity, raw status and independent rows remain intact

#### Scenario: Uncertain gate or changing reference source
- **GIVEN** a gate cannot be resolved or an observed prerequisite source changes before verification
- **WHEN** inspection derives the affected lists
- **THEN** it withholds the uncertain list without clearing a separately verified list
- **AND** drift produces `SOURCE_CHANGED` for affected consumers and unsupported references never imply independence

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
