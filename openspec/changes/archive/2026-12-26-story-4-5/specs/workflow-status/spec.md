# Spec Delta

## ADDED Requirements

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
