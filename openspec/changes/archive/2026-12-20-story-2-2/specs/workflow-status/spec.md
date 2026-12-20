# Spec Delta

## ADDED Requirements

### Requirement: Report ticket and change failures

Status SHALL report inaccessible or ambiguous records, invalid graphs and unfinished writes without repairing files. It MUST preserve verifiable rows and distinguish unavailable counts from zero.

#### Scenario: Pending BMAD write
- **WHEN** a verified archive awaits a plan update
- **THEN** status identifies the pending update and recommends retrying close for that change
- **AND** dependent work remains blocked

#### Scenario: Uncertain archive
- **WHEN** a link is in archiving or requires recovery
- **THEN** status directs the operator to inspect evidence before any repeat operation

#### Scenario: Unreadable task list
- **WHEN** OpenSpec cannot supply the checklist
- **THEN** status reports the error and unknown counts without declaring completion

#### Scenario: Independent branch
- **WHEN** a ticket has conflicting evidence or a cycle outside the selected branch
- **THEN** status reports attention, identifies affected IDs and available cycle chains and exits with 1
- **AND** an independently verifiable ticket retains its own readiness and progress

### Requirement: Show ticket progress at a glance

Default text SHALL show lifecycle counts, open stories with known task progress, readiness and actionable diagnostics. The summary MUST retain all stories, available sources and next steps.

#### Scenario: Prepared ticket with an unfinished prerequisite
- **WHEN** one linked ticket has zero of seven tasks checked and an outstanding prerequisite
- **THEN** text identifies the prepared ticket, change ID, 0/7 progress and blocker separately
- **AND** the overview lists all ticket titles in numeric order within each epic

#### Scenario: Unavailable ticket source
- **WHEN** a required source cannot be read
- **THEN** text identifies the affected input and a recovery step without directing the user to sprint planning

## MODIFIED Requirements

### Requirement: Current story status

The full JSON report SHALL include each story's ID, title, BMAD status, linked active change or archive, and counts of completed and remaining tasks. Status SHALL count unlinked stories without creating changes and distinguish open changes from BMAD status. For each story, JSON SHALL include direct dependencies, the dependency check result, and blocking stories with their dependency chains, using the same rules as `change check`.

#### Scenario: Backlog and active change
- **WHEN** one story has an active change and the others have yet to be selected
- **THEN** status shows the active change and its tasks only for the selected story
- **AND** default text counts the remaining stories and the epic overview lists them individually

#### Scenario: Waiting for a prerequisite
- **WHEN** a structured prerequisite is incomplete
- **THEN** status shows the blocker’s ID, title, raw status and chain with `dependencyState: blocked`
- **AND** a normal blocker alone adds no issue and status exits with 0

#### Scenario: Independent story
- **WHEN** the ticket interface resolves no direct dependencies or inherited gates
- **THEN** connected status reports `ready` with empty dependencies and blockers
- **AND** lower numbered unfinished tickets do not block it

### Requirement: Text and JSON interfaces

The CLI SHALL use the same source data for text status and `status --json`. JSON SHALL contain machine-readable IDs, statuses, counts, and diagnostics. The CLI MUST keep operational logs out of JSON stdout. Each story SHALL include `dependencyState`, `dependsOn`, and `blockedBy` and preserve the meaning and availability of existing `schemaVersion: 1` fields.

#### Scenario: Agent requests status
- **WHEN** the agent runs `mad-openspec status --json`
- **THEN** stdout contains one valid JSON document with every story and diagnostic underlying both text views

#### Scenario: Unknown dependency list
- **WHEN** the selected entry and its leaf disagree about prerequisites
- **THEN** JSON shows `dependsOn: null`, `unknown` readiness and the conflicting source
- **AND** text reports the uncertainty even if the blocker list is empty

#### Scenario: Schema 1 compatibility
- **WHEN** a client reads ticket status before or after connection
- **THEN** the report keeps `inputs.sprintStatus` with state `unknown` and path `null`
- **AND** the placeholder never triggers discovery, affects stage or produces sprint advice

### Requirement: Deterministic story states

Status SHALL derive `workflowState` from the BMAD status, verified link, and task counts. An open change MUST NOT imply that implementation has started. Completed tasks MUST NOT imply closure. Status SHALL show unknown or conflicting data explicitly, exclude those stories from confirmed completions, and report dependency state separately.

#### Scenario: Open change and task progress
- **WHEN** a verified active link has a nonempty checklist and a consistent open ticket
- **THEN** all tasks checked yields `tasks-complete`, partial completion or ongoing BMAD work yields `in-progress`, and otherwise zero completed tasks yields `prepared`
- **AND** completed tasks alone do not confirm closure or passing checks

#### Scenario: Closure and backlog
- **WHEN** an unlinked ticket is planned, in backlog, in progress or done
- **THEN** planned and backlog count as `not-started`, ongoing work including `blocked`, `in-review` and `built` counts as `in-progress`, and only done counts as complete
- **AND** a linked ticket needs both a verified closed link and a done plan

#### Scenario: Damaged data and unfinished operations
- **WHEN** data is unavailable, a status is unrecognized, or the evidence conflicts
- **THEN** status reports `unknown` or `attention`, includes a diagnostic, and exits with 1
- **AND** it reports `attention` for a change being created or closed, and preserves a known lifecycle state when dependencies have errors

### Requirement: Document availability before connection

Status SHALL report the connection, initiative and ticket index using saved paths first and the same local selection rules as connect otherwise. It MUST distinguish missing, unknown, ambiguous and damaged sources without installing tools, writing configuration or selecting an ambiguous initiative.

#### Scenario: Documents ready before connection
- **WHEN** a disconnected project has one readable local initiative
- **THEN** status reports available tickets, epic counts and raw states and recommends `mad-openspec connect`
- **AND** it withholds readiness until connected

#### Scenario: Incomplete project
- **WHEN** the installation location is unknown or an initiative has no tickets
- **THEN** status distinguishes unavailable paths from a confirmed empty backlog and gives the appropriate setup or planning advice
- **AND** expected absence before connection alone is normal while ambiguous or unreadable sources produce exit code 1

#### Scenario: Damaged connection
- **WHEN** the saved connection is damaged or its selected index cannot be read
- **THEN** status reports the diagnostic and exits with 1 without switching initiatives or inferring that all work is complete

#### Scenario: Inspect an unconnected initiative
- **GIVEN** BMAD 7 identifies one local initiative
- **WHEN** a developer requests status before connecting
- **THEN** status reports available ticket data and suggests connecting without confirming implementation readiness

#### Scenario: Ambiguous initiative before connection
- **WHEN** more than one local initiative is available and none is selected
- **THEN** status reports the candidates, exits with 1 and leaves the project disconnected

## REMOVED Requirements

### Requirement: Report errors and incomplete operations

**Reason**: Missing prose fields have no diagnostic meaning for repository tickets.

**Migration**: Use ticket source, graph, task and recovery diagnostics to interpret incomplete reports.

### Requirement: At-a-glance status

**Reason**: A missing Markdown field count would misrepresent structured dependencies.

**Migration**: Read the compact ticket summary and inspect the affected IDs and diagnostics in the epic overview.
