# Spec Delta

## MODIFIED Requirements

### Requirement: Prepare a local BMAD 7 ticket

Creation SHALL require the owning epic index as `story.source` and validate schema 1 input and references against the selected local ticket. It MUST resolve any leaf automatically, reuse only a verified scoped link and leave the entire ticket tree unchanged.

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

#### Scenario: Prepare while blocked
- **WHEN** the selected ticket has an unfinished prerequisite and valid change input
- **THEN** creation records one change and leaves the prerequisite, plans and ticket index unchanged
- **AND** repeating the request after manual edits preserves those edits and the implementation restriction

#### Scenario: Migrated ownership mismatch
- **WHEN** a migrated link’s original marker matches but its current scoped key or owning index belongs to a different ticket
- **THEN** the CLI refuses reuse without replacing the original evidence
