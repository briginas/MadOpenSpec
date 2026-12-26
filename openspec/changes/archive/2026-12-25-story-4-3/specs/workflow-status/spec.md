# Spec Delta

## ADDED Requirements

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
