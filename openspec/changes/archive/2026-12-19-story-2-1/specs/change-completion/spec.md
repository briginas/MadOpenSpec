# Spec Delta

## MODIFIED Requirements

### Requirement: Verify migrated links against original change evidence

Upgrades MUST preserve change IDs, input hashes, phases, original source hashes, task progress, archive paths, bytes and receipts. Verify the original marker independently of current ticket ownership, including the scoped key, index, leaf and unique legacy key for migrated links.

#### Scenario: Resume an active change
- **WHEN** the owner resumes an upgraded change after approval and a fresh check
- **THEN** manual edits and task counts survive and close archives once and completes only the selected plan

#### Scenario: Verify a closed change
- **WHEN** later changes update main specs and a dependent is checked or close retried
- **THEN** the original marker, archive, receipt, task counts and current done plan confirm completion without rewriting or archiving again

#### Scenario: Damaged evidence
- **WHEN** an ownership anchor, marker, receipt, archive or ticket identity is missing, duplicated or substituted
- **THEN** the affected link cannot authorize work or close and its evidence stays intact

#### Scenario: New ticket
- **WHEN** a new story in a migrated initiative has no legacy key
- **THEN** it can use the normal ticket workflow
