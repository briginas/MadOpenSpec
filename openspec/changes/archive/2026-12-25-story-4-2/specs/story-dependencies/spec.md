# Spec Delta

## ADDED Requirements

### Requirement: Resolve inspection prerequisites from confined ticket evidence

Inspection SHALL resolve structured ticket and enclosing epic `after` declarations in memory within the saved initiative. It MUST expose direct story IDs in `dependsOn` and whole-epic slugs in `epicGates`, including inherited gates. Compare resolved targets across entry and leaf declarations. An affected list MUST be null when uncertain, with a scoped diagnostic. Verified empty lists MUST be `[]`. Declaration resolution alone MUST NOT establish readiness or closure.

#### Scenario: Equivalent sibling references
- **GIVEN** entry 2.2 names sibling 1 and its leaf names the corresponding file with or without the `.md` suffix
- **WHEN** inspection resolves both declarations
- **THEN** both identify 2.1 and the story reports it once without a disagreement

#### Scenario: Cross-epic reference and inherited gate
- **GIVEN** a ticket requires `1.3` and an entire upstream epic, and its enclosing epic declares another whole-epic prerequisite
- **WHEN** inspection resolves the selected initiative
- **THEN** `dependsOn` contains 1.3 and `epicGates` contains both verified slugs without expanding their members

#### Scenario: No declared prerequisites
- **GIVEN** the initiative index specifies epic ordering and the story text mentions earlier tickets
- **WHEN** inspection confirms no structured ticket prerequisites or enclosing epic gates
- **THEN** `dependsOn` and `epicGates` are both empty arrays

#### Scenario: Conflicting targets
- **GIVEN** the entry and leaf resolve to different sibling stories but agree on the gates
- **WHEN** inspection compares the resolved declarations
- **THEN** `dependsOn` is null with a diagnostic identifying the ticket and source
- **AND** verified gates, identity, raw status and independent rows remain intact

#### Scenario: Uncertain gate or changing reference source
- **GIVEN** a gate cannot be resolved or an observed prerequisite source changes before verification
- **WHEN** inspection derives the affected lists
- **THEN** it withholds the uncertain list without clearing a separately verified list
- **AND** drift produces `SOURCE_CHANGED` for affected consumers and unsupported references never imply independence
