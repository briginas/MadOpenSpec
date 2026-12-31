# maintainer-release-preparation Specification

## Purpose

Prepare a stable release version and verify its local source commit for qualification.

## Requirements

### Requirement: Review and select a stable release version

The repository release skill SHALL distinguish the last reachable stable tag, subsequent committed changes and local uncommitted changes. It SHALL summarize committed user-visible changes for every choice, recommend a stable version when invoked without an argument, and accept patch, minor, major or an explicit stable X.Y.Z. It SHALL show the resolved version, source range and intended files before editing. Ambiguous baselines and invalid, conflicting or released targets MUST stop preparation.

#### Scenario: Discover the next release
- **GIVEN** v0.8.1 is the last reachable stable tag with later commits and local edits
- **WHEN** the maintainer invokes the release skill without arguments
- **THEN** the skill presents the tag, range and local changes separately, gives a reasoned recommendation from committed changes and waits for a version choice without editing

#### Scenario: Resolve and check a version choice
- **GIVEN** v0.8.1 is the last reachable stable tag
- **WHEN** the maintainer independently selects patch, minor, major or 1.2.3
- **THEN** the skill resolves 0.8.2, 0.9.0, 1.0.0 or 1.2.3, respectively
- **AND** a prerelease, occupied target or ambiguous baseline stops before editing

### Requirement: Prepare consistent versions and consumer assets

Release scripts SHALL synchronize package metadata, tests and current guides with the selected version. They SHALL retain tested upgrade sources and recognize released managed skills. The inspection pin SHALL be explicit and the qualification baseline SHALL be the previous public release. The skill SHALL draft English notes from reviewed changes. Package checks MUST reject an inconsistent inspection pin and any repository-only release tooling.

#### Scenario: Prepare the first successor to 0.8.1
- **WHEN** scripts apply the checked version edits and English notes
- **THEN** the manifest, both root lockfile version fields, current tests, setup instructions, inspection guidance and changelog agree with the chosen version
- **AND** the qualification baseline is 0.8.1 and a stale inspection pin blocks packaging

#### Scenario: Preserve upgrade coverage and package scope
- **GIVEN** native and migrated projects use supported pins including the original 0.6.0 and 0.8.1 managed skills
- **WHEN** the supported upgrade routes and consumer package are checked
- **THEN** all upgrade sources including the outgoing version remain explicit, setup and update deliver only the four managed MadOpenSpec skills, and local skill edits block update

### Requirement: Authorize and verify the exact local release commit

The skill SHALL require separate explicit version and exact-diff commit decisions. Scripts MUST refuse overlap or uncertain ownership before editing, preserve unrelated staged, unstaged and untracked work, and require renewed review on source or diff drift. Preparation SHALL stop at the reviewed local commit. The skill MUST verify the resulting source commit before handing it to qualification.

#### Scenario: Wait for two explicit decisions
- **GIVEN** ordinary chat may have a choice tool available
- **WHEN** the skill offers a version or asks for permission to commit the displayed exact diff
- **THEN** it uses localized text alternatives, preserves literal commands and identifiers and ends the turn without calling request_user_input_async
- **AND** a timeout, suggestion, unrelated or ambiguous reply cannot authorize any action
- **AND** selecting the version cannot authorize the commit

#### Scenario: Preserve unrelated work and verify the approved commit
- **GIVEN** the checkout has unrelated work or changes after review
- **WHEN** the maintainer prepares a version or approves a reviewed diff
- **THEN** overlap stops preparation and base or diff drift requires fresh review
- **AND** only the exact approved edits enter a commit and unrelated staging and files remain intact
- **AND** a mismatched commit cannot advance to qualification
