# Spec Delta

## ADDED Requirements

### Requirement: Prepare one stable version without prompting

The skill SHALL use the last reachable stable tag and subsequent committed changes. Without an override it MUST select the largest applicable SemVer increment. It MUST stop before editing on invalid, ambiguous, conflicting or occupied targets.

#### Scenario: Choose the increment
- **WHEN** the range contains fixes, compatible features or breaking changes
- **THEN** the skill selects patch, minor or major respectively without a question
- **AND** uncommitted changes do not affect the version or release notes

#### Scenario: Honor explicit input
- **GIVEN** the baseline is 0.8.1 and targets are available
- **WHEN** the maintainer supplies patch, minor, major or 1.2.3
- **THEN** the skill selects 0.8.2, 0.9.0, 1.0.0 or 1.2.3 respectively

#### Scenario: Refuse an unsafe selection
- **WHEN** the baseline is ambiguous, no release change exists, the version is invalid or older, a tag conflicts or npm lists the target
- **THEN** the skill reports the cause with no release edits or publication

### Requirement: Preserve unrelated work through validation

The skill MUST isolate the release edits from staged, unstaged and untracked work and commit only those edits after successful validation. It MUST stop on overlap or source drift.

#### Scenario: Separate local changes
- **WHEN** the release is prepared with unrelated work
- **THEN** the build and commit contain only committed source plus the release edits
- **AND** local work and staging remain intact

#### Scenario: Conflicting edits
- **WHEN** the preparation would overlap local edits or the source changes before commit
- **THEN** the skill preserves the user changes and stops before committing or pushing

## MODIFIED Requirements

### Requirement: Prepare consistent versions and consumer assets

Release scripts SHALL synchronize package metadata, tests and current guides with the selected version. They SHALL retain tested upgrade sources and recognize released managed skills. The skill SHALL set the inspection pin explicitly and draft English notes from committed changes. The package MUST exclude repository-only release tooling.

#### Scenario: Prepare the first successor to 0.8.1
- **WHEN** scripts apply the checked version edits and English notes
- **THEN** the manifest, both root lockfile version fields, current tests, setup instructions, inspection guidance and changelog agree with the chosen version
- **AND** the outgoing version remains an upgrade source and the package build requires a matching inspection pin

#### Scenario: Preserve upgrade coverage and package scope
- **GIVEN** native and migrated projects use supported pins including the original 0.6.0 and 0.8.1 managed skills
- **WHEN** the supported upgrade routes and consumer package are checked
- **THEN** all upgrade sources including the outgoing version remain explicit, setup and update deliver only the four managed MadOpenSpec skills, and local skill edits block update

## REMOVED Requirements

### Requirement: Review and select a stable release version

**Reason**: An interactive recommendation blocks a bare invocation.

**Migration**: Select the version directly from committed changes or the supplied target.

### Requirement: Authorize and verify the exact local release commit

**Reason**: The release invocation covers one release commit after validation.

**Migration**: Isolate release edits, preserve unrelated work and stop on conflicts.
