# Spec Delta

## MODIFIED Requirements

### Requirement: Analysis before change creation

The preparation skill SHALL resolve the selected initiative, index entry, epic, optional leaf and existing plan. It MUST compare the ticket with related requirements, accepted specs and active changes, resolve material ambiguity with the user and obtain dependencies from `dependencies extract --json` without inferring edges.

#### Scenario: Prepare an existing story
- **WHEN** the user selects a story for implementation
- **THEN** the agent reads the context, prepares structured input, and calls the creation command for that story alone
- **AND** the agent extracts dependencies from the current backlog through the CLI and uses its diagnostics

#### Scenario: Use dependencies extracted by the CLI
- **WHEN** the CLI reports structured references and inherited epic gates
- **THEN** the agent uses those IDs, gates and known empty lists without registering its own graph
- **AND** other tickets and BMAD content remain untouched

#### Scenario: Unknown dependency field
- **WHEN** the CLI cannot establish a structured prerequisite or inherited gate
- **THEN** the agent identifies the affected ticket, source and diagnostic and asks for clarification through the ticket owner
- **AND** the agent retains uncertainty without inferring edges from order or prose

#### Scenario: Clarification in chat
- **WHEN** the user explains a dependency while structured references remain inconsistent
- **THEN** the agent keeps implementation on hold
- **AND** a fresh targeted check must confirm the corrected source

#### Scenario: Prepare a blocked story
- **WHEN** a prerequisite is unfinished or its evidence is uncertain
- **THEN** the agent can prepare or refine the linked change
- **AND** the agent explains the blocking chain or diagnostic before implementation

### Requirement: Handle changes to an approved story during apply

The apply skill SHALL distinguish implementation adjustments from changes to an agreed requirement or acceptance criterion. On a changed outcome it MUST pause implementation and task completion, state the old and new criterion and affected documents, and carry forward any explicit user decision.

#### Scenario: Repair the parser to meet the approved criterion
- **WHEN** the parser needs a fix to find a house in NSPD and confirm its cadastral number as agreed
- **THEN** the agent continues the current OpenSpec apply and verifies the existing criterion

#### Scenario: Accept a map outline and defer confirmation to scene creation
- **WHEN** the user decides that displaying a Yandex or OSM building outline suffices at lookup and that house confirmation is required separately at scene creation
- **THEN** the agent pauses code edits and task completion and records the changed criterion and affected BMAD and OpenSpec documents
- **AND** it uses the decision without asking the user to choose the behavior again

#### Scenario: Update affected BMAD sources
- **WHEN** a changed outcome affects the ticket, epic, PRD or architecture
- **THEN** the agent routes revisions through the installed BMAD 7 owners and pauses implementation and task completion
- **AND** apply leaves planning files untouched and identifies any blocked handoff

#### Scenario: Reconcile completed work and resume the same story
- **WHEN** the affected BMAD documents reflect the decision
- **THEN** the agent invokes prepare for the same story ID and refines requirements, design, tasks and verification in the existing linked change
- **AND** it retains work and completion marks supported by the revised criteria and reopens tasks needing changes
- **AND** after strict validation succeeds it presents the revised plan for approval
- **AND** only after approval does it invoke MadOpenSpec apply for the same story and require a fresh successful `mad-openspec change check --story N.M --json` before resuming OpenSpec implementation

### Requirement: Review and apply a BMAD 7 ticket

The agent SHALL resolve the selected ticket from the connected initiative, compare its requirements with accepted specs and present the linked change for review. It MUST obtain approval and a fresh successful targeted check before starting or resuming implementation. OpenSpec SHALL own implementation tasks throughout.

#### Scenario: Insufficient ticket detail
- **GIVEN** an entry lacks enough evidence to establish its acceptance criteria
- **WHEN** the agent prepares the ticket
- **THEN** the agent asks for the missing criteria before generation and does not infer them from epic coverage

#### Scenario: Approval and readiness are independent
- **GIVEN** the selected ticket has a prepared change
- **WHEN** approval is absent or the current targeted check does not confirm `ready` for the selected story
- **THEN** the agent leaves implementation and task completion on hold even if BMAD lists the ticket as ready

#### Scenario: Start or resume an approved ticket
- **GIVEN** the current change is approved and its scoped link is verified
- **WHEN** a fresh `mad-openspec change check --story N.M --json` succeeds with `ready` for that ticket
- **THEN** the agent invokes OpenSpec apply for the verified change ID and tracks tasks there
- **AND** it leaves the BMAD plan untouched and runs the applicable project checks

#### Scenario: Guide a disconnected project
- **WHEN** guide finds multiple local initiatives and no selected connection
- **THEN** it lists the reported paths for explicit selection and offers the corresponding connect command without sprint discovery

#### Scenario: Approval no longer applies
- **WHEN** the agreed outcome changed after an earlier approval
- **THEN** apply waits for approval of the revised linked change and a new successful check for the same ticket before resuming

#### Scenario: Close an interrupted ticket
- **WHEN** the CLI reports a pending plan update after verified archive
- **THEN** close directs retry for the same change through MadOpenSpec and leaves the ticket tree and archive to the CLI

## REMOVED Requirements

### Requirement: Reconcile product plans with current capability specifications

**Reason**: The retired document workflows no longer own planning decisions.

**Migration**: Use BMAD 7 PM and PO reconciliation against accepted specifications and refresh the comparison whenever scope or sources change.
