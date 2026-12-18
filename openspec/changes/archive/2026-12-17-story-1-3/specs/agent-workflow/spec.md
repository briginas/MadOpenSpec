# Spec Delta

## ADDED Requirements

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
