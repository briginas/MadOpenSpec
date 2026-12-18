# Spec Delta

## ADDED Requirements

### Requirement: Preserve dependency decisions across BMAD migration

Migration MUST compare the declared prerequisites and readiness results of every original story with the converted ticket graph, including inherited gates, reachable blockers and linked completion evidence. Unknown or invalid dependencies MUST block migration.

#### Scenario: Unresolved prerequisites
- **GIVEN** an original dependency declaration is missing, ambiguous or invalid
- **WHEN** the owner previews or starts migration
- **THEN** the report identifies the story and source problem and the CLI never substitutes an empty list

#### Scenario: Changed prerequisite
- **GIVEN** a converted ticket drops a completed dependency or gains an inherited gate
- **WHEN** the owner checks or finalizes the conversion
- **THEN** the CLI reports the difference and refuses to switch even if the current readiness result is unchanged

#### Scenario: Equivalent decisions
- **GIVEN** the source contains both ready and transitively blocked stories
- **WHEN** migration succeeds
- **THEN** fresh targeted checks return the same decisions and blocking chains for the mapped stories
- **AND** review and in-review both remain incomplete
