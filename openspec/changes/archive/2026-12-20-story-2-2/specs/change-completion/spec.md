# Spec Delta

## MODIFIED Requirements

### Requirement: Archive before marking a story complete

The CLI SHALL use standard OpenSpec archive and verify synchronization, archive location, marker, files and task counts before persisting a receipt. Only then MAY it set the selected ticket plan to `done`. It MUST preserve all other BMAD content and verify the resulting ticket before recording `closed`.

#### Scenario: Successful close
- **WHEN** OpenSpec confirms archive and synchronization and the CLI verifies the evidence
- **THEN** the CLI records the actual archive path and receipt before completing the linked plan
- **AND** the epic, index, leaf, sibling plans and existing plan body remain unchanged

#### Scenario: Archive error or conflict
- **WHEN** OpenSpec has not confirmed both the spec update and the archive operation
- **THEN** the CLI reports an error without marking the story complete

#### Scenario: Failure after verified archival
- **WHEN** the plan write fails after the receipt is durable
- **THEN** the link stays archived and reports the pending BMAD update
- **AND** retry verifies ownership, receipt and required main specs and only finishes pending writes without a second archive
