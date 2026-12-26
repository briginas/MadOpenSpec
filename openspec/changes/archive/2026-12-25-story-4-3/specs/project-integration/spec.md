# Spec Delta

## ADDED Requirements

### Requirement: Verify change ownership during inspection

Inspection SHALL report `linkState` as `linked` only for a unique match between the saved ticket, registry, change location and link marker. It MUST verify the index, scoped status key, leaf or confirmed absence, change ID, phase, path and input hash. It MUST expose `changeId`, `phase` and any applicable `archivePath` only for verified ownership.

#### Scenario: Same number and a new title
- **GIVEN** two initiatives contain 1.1 and the selected ticket owns active `story-1-1`
- **WHEN** the selected title changes without changing the ticket identity
- **THEN** the row remains `linked` to `story-1-1` with phase `active` and null `archivePath`
- **AND** the other initiative supplies no facts

#### Scenario: Migrated and native links
- **GIVEN** the same initiative contains migrated and native tickets
- **WHEN** inspection matches current ownership and checks the migrated link against its saved anchor, unique legacy key and original marker source
- **THEN** each valid link retains its own change ID and phase
- **AND** a verified archive location supplies its project-relative path without proving closure

#### Scenario: Conflicting ownership
- **WHEN** the ticket source, leaf, scoped key, exclusive location, marker source, ID, input hash, migration anchor or unique legacy mapping fails to match
- **THEN** the affected row has `unknown` ownership, null change fields and null tasks with a scoped conflict diagnostic
- **AND** independently verified tickets and links survive

#### Scenario: Registry-only identity
- **WHEN** a registry entry has no identifiable ticket in the selected index
- **THEN** inspection reports the discrepancy without adding a story or assigning its progress to another row

### Requirement: Distinguish absent links from missing evidence

Inspection MUST check the registry, migration claims and active and archive listings in the saved OpenSpec root before reporting `unlinked`. A directory name alone MUST NOT establish ownership. Inspection SHALL recheck positive and negative observations through the confined reader.

#### Scenario: Proven absence
- **GIVEN** the registry is absent or contains no entry for the ticket
- **WHEN** inspection rules out a matching active name, dated archive and migration claim
- **THEN** the story is `unlinked` with null change fields and null tasks

#### Scenario: Orphan or outstanding claim
- **WHEN** a matching active name, archive or migration claim lacks a registry entry, or a required listing cannot be verified
- **THEN** inspection reports `unknown` ownership and a diagnostic for each affected story without inferring a link or completion

#### Scenario: Corrupt registry with surviving tickets
- **GIVEN** the saved selection and ticket identities are verified
- **WHEN** the registry contains malformed JSON or a corrupt schema 1 structure
- **THEN** every row has `unknown` ownership with null change fields and tasks
- **AND** the report retains ticket facts and returns `partial` with `INVALID_REGISTRY` and exit 1

#### Scenario: Ownership evidence changes
- **WHEN** the registry, a listing or a marker changes between collection and verification
- **THEN** inspection reports `SOURCE_CHANGED` and invalidates ownership and progress for all consumers of the changed evidence
- **AND** an arriving registry invalidates earlier absence and a replaced marker affects only its consumers
