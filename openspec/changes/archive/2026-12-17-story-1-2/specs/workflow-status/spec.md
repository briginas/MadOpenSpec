# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Document availability before connection

Status SHALL report the connection state and availability of the backlog and sprint status for BMAD 6 or the initiative and ticket sources for BMAD 7 both before and after `connect`. Saved paths SHALL take precedence. Before connection, discovery SHALL use BMAD configuration and the rules used by `connect`. Status MUST distinguish a missing, ambiguous, or damaged source from one whose availability is unknown. Status MUST NOT create a configuration, choose an ambiguous source, or install tools.

#### Scenario: Documents ready before connection
- **WHEN** the project is disconnected but its BMAD configuration unambiguously identifies accessible documents
- **THEN** status shows epics, stories, and available BMAD statuses, reports the missing connection, and suggests `connect`
- **AND** it leaves dependency readiness for implementation unconfirmed until connection

#### Scenario: Incomplete project
- **WHEN** BMAD configuration is absent or the configured BMAD 6 directories lack a backlog or sprint status
- **THEN** status reports an unknown location or confirmed absence for each document, preserves available data, and gives the next step
- **AND** expected absence before connection is a normal result, while a read error, resolver error, or ambiguous source produces exit code 1

#### Scenario: Damaged connection
- **WHEN** the saved configuration is damaged or points to unavailable documents
- **THEN** status reports a diagnostic and exits with 1 without falling back to other discovered files or presenting empty lists as proof that no stories exist

#### Scenario: Inspect an unconnected initiative
- **GIVEN** BMAD 7 identifies one local initiative
- **WHEN** a developer requests status before connecting
- **THEN** status reports available ticket data and suggests connecting without confirming implementation readiness

#### Scenario: Ambiguous initiative before connection
- **WHEN** more than one local initiative is available and none is selected
- **THEN** status reports the candidates, exits with 1 and leaves the project disconnected
