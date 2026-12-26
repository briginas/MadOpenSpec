# Spec Delta

## ADDED Requirements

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
