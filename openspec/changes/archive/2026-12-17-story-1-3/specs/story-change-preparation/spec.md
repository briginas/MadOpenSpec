# Spec Delta

## ADDED Requirements

### Requirement: Prepare a local BMAD 7 ticket

For a connected BMAD 7.2.1 repository initiative, creation SHALL bind the selected ID to its owning epic index and scoped ticket identity. It MUST validate the input against that ticket, preserve its requirement references and reuse only a verified link. Preparation MUST leave the ticket tree unchanged.

#### Scenario: Prepare with or without a story file
- **GIVEN** a selected entry with sufficient requirements in its own record or linked sources
- **WHEN** the agent supplies its epic `tickets.toml` as `story.source` and valid input
- **THEN** the CLI creates one linked change for that entry and records the scoped identity
- **AND** the proposal points to the index and applicable story and requirement sources
- **AND** no plan is created or modified

#### Scenario: Retry after refinement or interruption
- **GIVEN** a verified link for the same initiative, epic and entry
- **WHEN** the developer repeats creation with the original input
- **THEN** the CLI returns the same link and preserves manual refinements byte for byte
- **AND** only a verified incomplete creation may fill missing artifacts

#### Scenario: Conflicting evidence
- **GIVEN** a source from another epic or initiative, a mismatched marker or a conflicting ticket identity
- **WHEN** the developer requests creation or reuse
- **THEN** the CLI rejects the conflict without adopting or overwriting a change

#### Scenario: Different input for the same ticket
- **GIVEN** the ticket already has a verified change
- **WHEN** the developer prepares it with different input
- **THEN** the CLI identifies the existing change for refinement and leaves its files intact
