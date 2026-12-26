# workflow-status Specification

## Purpose

Report story and change status from project files so users and agents can distinguish successful operations from incomplete work and unknown states.

## Requirements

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

### Requirement: Compact workflow summary

Status SHALL provide a `--summary` view that groups stories by epic, shows titles and counts by state, and lists all open stories. JSON SHALL include the same underlying data as additions to schema version 1. Status SHALL report dependency blockers separately from the lifecycle state. Reading status MUST NOT modify the project.

#### Scenario: Multiple epics and open stories
- **WHEN** the backlog contains multiple epics, closed stories, several open changes, and stories awaiting selection
- **THEN** the summary shows every epic and story in numeric ID order, with progress and overall counts
- **AND** it lists all open stories and does not mark an empty epic as complete

#### Scenario: Equivalent formats
- **WHEN** a user runs `status`, `status --summary`, `status --json`, or `status --summary --json`
- **THEN** all formats use the same state and both JSON invocations return the same full report
- **AND** the existing story, issue, dependency, and task fields remain available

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

### Requirement: Terminal status colors
Text views SHALL highlight workflow and diagnostic labels in an interactive terminal. Prepared and in-progress labels use blue, closed uses green, unspecified or waiting dependencies use yellow, and errors use red. Titles, counts and identifiers remain readable in the terminal's normal color.

#### Scenario: Plain text and JSON
- **WHEN** stdout is redirected or NO_COLOR is set to a nonempty value
- **THEN** text views contain the same labels without ANSI styling
- **AND** JSON output is independent of terminal and color settings

#### Scenario: Interactive status
- **WHEN** stdout is an interactive terminal with color enabled
- **THEN** both text views highlight the status labels and preserve their meaning when color is removed

### Requirement: Single-epic progress checklist
The CLI SHALL provide a read-only plain text `status --epic N` view of the current status report. It SHALL show the epic ID and title, confirmed closed and total story counts, a blank line and each story's ID and title in numeric order. Only `done` counts as closed. The optional `--just-closed N.M` annotation requires a confirmed closed link in the selected epic.

#### Scenario: Mixed workflow states
- **WHEN** an epic has closed, in-progress and other stories
- **THEN** each done story has a ✓, each in-progress story has a → and every other story has a ○ with its state
- **AND** ongoing work shows known task counts, completed tasks awaiting closure remain open, and blocked open stories show their blocking IDs

#### Scenario: Last story closes
- **WHEN** every story is done and the user requests the just-closed annotation
- **THEN** every row has a ✓, only the selected row is annotated, and the counts refer to stories irrespective of the epic's BMAD status

#### Scenario: Progress cannot be confirmed
- **WHEN** the backlog is unavailable, the epic is absent or the specified closed link cannot be verified in that epic
- **THEN** the command exits unsuccessfully with a diagnostic and no checklist

#### Scenario: Empty epic
- **WHEN** the selected epic exists in the backlog and contains no stories
- **THEN** the command shows zero of zero and an explicit empty list without declaring completion

### Requirement: Inspect BMAD 7 tickets without writing plans

Status SHALL report each story's initiative, epic and entry IDs, title, source, plan availability and current BMAD state. It MUST distinguish missing plans from unreadable or conflicting evidence. Status SHALL keep lifecycle, change progress and dependency readiness separate.

#### Scenario: Stories at different planning stages
- **GIVEN** one initiative contains a bare entry, a story file without a plan and a story with an existing plan
- **WHEN** the developer requests `status --json` and the epic overview
- **THEN** the report identifies each ticket and its source, distinguishes planned and backlog states and shows the existing plan's status
- **AND** the CLI neither creates missing files nor modifies any ticket, plan or registry record

#### Scenario: Review and build results
- **GIVEN** two plans have statuses `in-review` and `built`
- **WHEN** the developer inspects status
- **THEN** both raw values remain visible and both stories count as in progress
- **AND** neither counts as a confirmed completion

#### Scenario: Conflicting ticket evidence
- **GIVEN** a plan cannot be matched uniquely or a reported source conflicts with the selected ticket
- **WHEN** the developer requests status
- **THEN** the report identifies the affected source, retains independently verified rows and exits with 1
- **AND** the affected story has no confirmed readiness or completion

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

### Requirement: Version the external inspection report independently

For a valid `mad-openspec inspect --root <absolute-project-directory> --json` invocation the CLI SHALL emit one UTF-8 JSON object on stdout, including on handled failures. It MUST include `kind: "initiative-inspection"`, `schemaVersion: 1`, `availability`, `inputs`, `epics`, `stories` and `issues`. Each of `inputs.connection`, `inputs.initiative` and `inputs.backlog` MUST carry a relative path or null and a state of `present`, `missing`, `unknown`, `ambiguous` or `invalid`.

#### Scenario: Reject invalid syntax before project access
- **WHEN** the root is relative, a required argument is missing or the syntax is otherwise invalid
- **THEN** the CLI exits 2 before opening the project or starting the reader

#### Scenario: Verified empty index
- **WHEN** the saved index is valid, stable and empty with no diagnostics
- **THEN** the report has `complete`, present inputs, empty epic, story and issue arrays and exit 0

#### Scenario: Validate all four reference responses
- **WHEN** a consumer checks the version 1 examples
- **THEN** it accepts `complete` and `not-connected` with exit 0 and `partial` and `unavailable` with exit 1
- **AND** the partial example retains at least one scoped identity with a localized issue and explicit nulls for unavailable evidence
- **AND** it tolerates additive fields and rejects ordinary status, unknown versions, malformed data, incompatible types and exit mismatches

### Requirement: Report inspection failure without discovery

Inspection MUST give fatal session or selection errors precedence over all rows. It SHALL return `unavailable` with exit 1 and empty epic and story arrays for those errors or for damaged evidence without a reliable identity. It MUST use stable codes, controlled English messages and only safe relative paths. It MUST never retry through ordinary status, discovery or another reader.

#### Scenario: Failed refresh with a discoverable alternative
- **WHEN** selection fails in a project containing another readable initiative
- **THEN** the caller gets a diagnostic and no current rows from either initiative or a previous invocation
- **AND** neither stream discloses raw project snippets, external paths, stack traces or instructions from project data

#### Scenario: Preserve ordinary workflow contracts
- **WHEN** existing commands run on trusted reference projects after inspection is introduced
- **THEN** they retain their version checks, output formats, exit codes and record formats
- **AND** ordinary status still supports discovery and schema version 1

### Requirement: Identify indexed tickets in the saved initiative

Inspection SHALL enumerate only the saved initiative's indexed epics and identifiable entries in numeric epic and entry order. Each epic MUST have string `epicId` and `epicSlug`, nullable `title` and `bmadStatus`, and ordered `storyIds`. Each story MUST have string `storyId` (N.M), `epicId`, `ticket.initiative`, `ticket.epicSlug`, `ticket.entryId` and `ticket.index`. Preserve verified titles and project-relative sources. Never choose between duplicate identities.

#### Scenario: Reused numbers across initiatives
- **GIVEN** two initiatives have stories 1.1 and 1.2 with different titles and the selected index also contains IDs 10 and 2 out of order
- **WHEN** the client inspects before and after the titles are exchanged
- **THEN** all rows, membership and ticket index paths come from the saved initiative on each run
- **AND** 2 precedes 10 at both levels and in each epic's story list

#### Scenario: Declared epic without a folder
- **GIVEN** the selected index names an epic whose folder is confirmed absent
- **WHEN** inspection enumerates the epics
- **THEN** the epic retains its indexed identity and title with no invented members or confirmed completion

#### Scenario: Duplicate identity
- **GIVEN** two entries in one epic claim the same ID alongside a unique entry
- **WHEN** inspection builds the story list
- **THEN** neither conflicting entry wins and the unique entry remains visible with its own sources
- **AND** the report identifies the conflict without inventing a ticket for an unindexed file

### Requirement: Distinguish absent plans from uncertain plan evidence

Inspection SHALL expose nullable `title`, `bmadStatus`, `ticket.leaf`, `ticket.plan` and `ticket.planStatus` for each identifiable story. It MUST match leaves and plans within the indexed epic using BMAD Method 7.2.1 metadata, preserve verified raw states and withhold disputed values. It MUST leave all project files unchanged.

#### Scenario: Confirmed planning stages
- **GIVEN** one entry stands alone and another has a matching leaf
- **WHEN** inspection verifies that neither has a plan
- **THEN** their BMAD states are `planned` and `backlog` respectively, only the second has a leaf path and both have null plan paths and statuses
- **AND** no plan is created

#### Scenario: Plans targeted by ID and by leaf stem
- **GIVEN** two uniquely targeted plans report `in-review` and `built`
- **WHEN** inspection reads each plan
- **THEN** each story keeps the corresponding raw value in `bmadStatus` and `ticket.planStatus` and its verified plan path
- **AND** neither state proves completion

#### Scenario: Disputed plan status
- **GIVEN** a plan is unreadable or two plans target the same entry
- **WHEN** inspection can still verify the entry and its leaf
- **THEN** the affected story has null `bmadStatus` and `ticket.planStatus` and no unverified plan path
- **AND** its verified title, identity and leaf remain available with a scoped issue

### Requirement: Retain verified inspection facts after localized damage

Inspection MUST recheck source identity, contents, directory membership and confirmed absence through the same confined session. Drift SHALL produce `SOURCE_CHANGED` and invalidate every conclusion that relies on changed evidence. With localized diagnostics and at least one surviving story identity, inspection SHALL return `partial` and exit 1. It MUST retain independent facts, include scoped issues in the report and affected surviving rows, and give fatal failures precedence.

#### Scenario: Stable populated selection
- **GIVEN** the saved index contains identifiable tickets and all inspected evidence is consistent
- **WHEN** verification finishes without diagnostics
- **THEN** the client receives `complete` with populated rows and exit 0

#### Scenario: Local damage followed by index loss
- **GIVEN** one selected plan cannot be read and another branch remains intact
- **WHEN** the client inspects the project, corrupts the selected initiative index and inspects again
- **THEN** the first result is `partial` with exit 1, a scoped `SOURCE_UNREADABLE` and unchanged independent rows
- **AND** the second is `unavailable` with exit 1, a diagnostic and empty epic and story arrays

#### Scenario: Plan replacement or late creation
- **GIVEN** a plan was read or its absence confirmed
- **WHEN** the plan is replaced or appears before the final recheck
- **THEN** the affected row retains its independent identity but loses any status derived from the first observation
- **AND** the result is `partial` with `SOURCE_CHANGED` and exit 1 even if the replacement has identical bytes

#### Scenario: Loss of all identities
- **GIVEN** a ticket source supplies every story identity
- **WHEN** that source changes during inspection
- **THEN** the report is `unavailable` with `SOURCE_CHANGED`, exit 1 and no current rows

### Requirement: Inspect active task counts without running project tools

Inspection SHALL count tasks only from verified `tasks.md` bytes for a verified active link using the trusted OpenSpec 2.1.1 built-in checklist rules. It MUST report nonnegative `total`, `completed` and `remaining` counts with `remaining` equal to `total` minus `completed`. It MUST leave project data untouched and never invoke project tools or resume a workflow operation.

#### Scenario: Partial checklist with a dependency error
- **GIVEN** selected story 1.1 has one checked task out of three in `story-1-1` and a consistent open BMAD status
- **WHEN** inspection also finds an error in the prerequisite declarations
- **THEN** the row retains `linked`, `active`, `in-progress`, `open` and counts of 3 total, 1 completed and 2 remaining
- **AND** the dependency diagnostic remains visible independently

#### Scenario: Unavailable checklist
- **WHEN** a verified active link has a missing, unreadable or unsafe checklist
- **THEN** the row retains verified ownership and reports null `tasks` with the applicable source diagnostic

#### Scenario: No recognized tasks
- **WHEN** the parser reads a stable checklist containing no tasks
- **THEN** the row reports three zero counts and `EMPTY_TASKS` without claiming completion
- **AND** the report is `partial` with exit 1

#### Scenario: Checklist replacement
- **WHEN** the checklist is replaced before verification even with identical bytes
- **THEN** the row reports `SOURCE_CHANGED`, null tasks and no lifecycle conclusion from the old counts
- **AND** the verified link, ticket status and independent rows survive

### Requirement: Derive inspection progress independently of readiness

Inspection SHALL derive `workflowState` from verified ownership, raw BMAD status and applicable task evidence independently of dependency diagnostics. It MUST preserve raw status and verified counts. A checked active list MUST NOT establish closure, approval or passing checks.

#### Scenario: Verified unlinked states
- **WHEN** verified unlinked tickets report `planned`, `backlog`, `built`, `in-review`, `blocked` and `done`
- **THEN** the first two report `not-started`, the next three `in-progress` and the last `done`

#### Scenario: Nonempty active checklist
- **GIVEN** a verified active change belongs to a consistent open ticket
- **WHEN** inspection compares an unchecked list, a partly checked list and a fully checked list
- **THEN** zero checked yields `prepared` for an unstarted ticket or `in-progress` for ongoing work, partial completion yields `in-progress` and full completion yields `tasks-complete`
- **AND** closure stays `open` in all three cases

#### Scenario: Inconsistent active completion
- **WHEN** the ticket reports `done` while its verified change remains active
- **THEN** inspection reports `attention` and a diagnostic with unknown closure and retains verified counts

#### Scenario: Pending creation
- **WHEN** a verified link remains in `creating`
- **THEN** inspection reports `attention` with a diagnostic and no active counts
- **AND** the registry, change directory and ticket files remain untouched

### Requirement: Report story closure independently of task progress

Inspection SHALL report story `closure` as `open`, `closed` or `unknown`. It MUST require verified ownership or verified absence of a link, preserve independently verified ticket status and progress, and diagnose uncertain or contradictory evidence.

#### Scenario: Unlinked completion
- **GIVEN** the selected tickets are unambiguously unlinked
- **WHEN** one plan reports `done` and other tickets are unfinished, including `built` and `in-review`
- **THEN** only the done ticket reports `closed` and the others report `open`
- **AND** all have null `tasks`

#### Scenario: Disputed completion
- **GIVEN** a readable plan reports `done`
- **WHEN** ownership is disputed or a verified active link has all tasks checked
- **THEN** closure is `unknown` with a scoped issue and the raw `done` survives
- **AND** only the verified active link retains its checked counts, with `attention`

#### Scenario: Plan conflicts with a verified archive
- **GIVEN** a verified closed change has matching completed counts
- **WHEN** its plan is unfinished or unreadable
- **THEN** closure is `unknown` with a diagnostic and the verified counts survive
- **AND** inspection preserves any verified raw status

#### Scenario: Unresolved archive outcome
- **GIVEN** ownership verifies the phase `archiving` or `recovery-required`
- **WHEN** inspection cannot confirm the archive outcome
- **THEN** the row reports `attention`, `RECOVERY_REQUIRED`, `unknown` closure and null tasks
- **AND** inspection leaves the plan, archive and registry untouched

### Requirement: Verify archived completion during inspection

Inspection SHALL verify the exclusive archive and marker, receipt identity, synchronization, exact file hashes and nonempty fully completed checklist against the recorded counts. It MUST use the confined reader, withhold unverified counts and never resume or repair a change.

#### Scenario: Native and migrated closures
- **GIVEN** a `done` plan matches a `closed` link and all archive checks pass, including original ownership evidence for a migrated link
- **WHEN** later changes edit the main specs
- **THEN** inspection still reports `done`, `closed` and the verified counts with zero remaining

#### Scenario: Substituted original marker
- **GIVEN** a migrated ticket matches its current index and plan
- **WHEN** the archive carries a marker belonging to a different change
- **THEN** inspection reports an ownership conflict, `unknown` closure and null tasks while retaining the ticket and plan status

#### Scenario: Verified archive awaiting final writes
- **GIVEN** an `archived` receipt and current main spec hashes verify
- **WHEN** either the plan update is pending or the plan already says `done` and only the registry update remains
- **THEN** closure stays `open` with `attention`, `BMAD_UPDATE_PENDING` and verified counts
- **AND** the report is `partial` with exit 1 and no writes

#### Scenario: Pending synchronization no longer verifies
- **GIVEN** a pending archive has a receipt
- **WHEN** a required main spec no longer matches the recorded hash or expected absence
- **THEN** closure is `unknown` with a diagnostic and inspection never repeats the archive

#### Scenario: Legacy archive without deltas
- **GIVEN** a receipt has a valid nonempty historical main spec map and all other required checks pass without archived deltas
- **WHEN** inspection compares a `closed` link with a matching done plan and a pending `archived` link
- **THEN** only the closed link qualifies for the legacy exception and the pending row reports unknown closure with a diagnostic

#### Scenario: Damaged archive or receipt
- **GIVEN** the ticket and link remain identifiable
- **WHEN** the receipt identity, synchronization record, archive file set, file digests or completed counts fail verification
- **THEN** closure is `unknown` with a scoped issue and unverified counts are null
- **AND** a checklist mismatch reports `INVALID_TASK_RECEIPT` and independent facts survive

#### Scenario: Archive evidence changes before the final observation
- **GIVEN** inspection has collected evidence for multiple stories
- **WHEN** a receipt, archive listing, file or required pending main spec changes during verification
- **THEN** each affected conclusion is invalidated with `SOURCE_CHANGED` in the report and affected surviving rows
- **AND** independently verified facts remain available and the report is `partial` with exit 1 when identities survive

### Requirement: Refresh inspection readiness after evidence changes

Inspection SHALL recompute affected readiness, blockers and diagnostics from rechecked evidence before emitting the report. Every retry MUST use only the current saved selection. Known blockers alone MUST NOT produce a diagnostic or lower availability.

#### Scenario: Stable blocker followed by repair
- **GIVEN** the selected initiative contains 1.2 blocked only by 1.1 and another initiative reuses those IDs
- **WHEN** the client inspects, completes 1.1 with verified evidence and inspects again
- **THEN** both results are `complete` with exit 0 and only selected rows
- **AND** 1.2 changes from `blocked` to `ready` without retaining the prior blocker

#### Scenario: Change during verification
- **GIVEN** a plan appears, a listing changes or a verified marker or receipt is replaced between observations
- **WHEN** inspection rechecks the affected source
- **THEN** `SOURCE_CHANGED` reaches all dependent rows including those behind closed intermediates and the affected conclusions no longer rely on stale facts
- **AND** independent fields and branches survive in a `partial` report with exit 1 when identities remain

#### Scenario: Shared ownership changes
- **GIVEN** the registry changes after collection
- **WHEN** verification invalidates the ownership evidence
- **THEN** all consumers lose conclusions derived from that registry and retain independently verified ticket facts
- **AND** a retry after correction contains no prior diagnostics unless the problem recurs

#### Scenario: Fatal recheck
- **GIVEN** rows have been collected
- **WHEN** selection, guard integrity, root binding or the reader session fails during recheck
- **THEN** the response is `unavailable` with exit 1, an applicable diagnostic and no current epic or story rows
- **AND** no alternative initiative, ordinary status or previous snapshot supplies data
