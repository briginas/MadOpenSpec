# Spec Delta

## Purpose

Authorize the release trigger, reconcile partial publication and verify the installed release.

## ADDED Requirements

### Requirement: Authorize the exact publication trigger

The release skill SHALL require distinct explicit decisions to publish and to push the approved tag. Before each trigger it MUST recheck the approved source, archive, report, candidate ref and tag.

#### Scenario: Publication or tag push is pending
- **GIVEN** the approved annotated tag is local
- **WHEN** either decision is missing or ambiguous
- **THEN** the skill offers localized text choices in ordinary chat and waits without pushing the tag

#### Scenario: Send the exact approved tag
- **GIVEN** both decisions name the verified tag object and destination
- **WHEN** the live evidence matches the offered action
- **THEN** the skill pushes only that tag and identifies the Release workflow and its external effects

#### Scenario: Authorization no longer matches
- **GIVEN** an approved input or ref changed
- **WHEN** the skill rechecks the handoff
- **THEN** it withholds the trigger and reports the conflict

### Requirement: Reconcile Actions and remote writes

The skill SHALL reconcile the approved Git refs, Release workflow, run and attempt, npm and GitHub Release before retrying. It SHALL monitor an active matching run and MUST require fresh permission for the specific retry and its publication effects.

#### Scenario: Observe a matching run
- **GIVEN** the tag was sent and the workflow may be active
- **WHEN** the maintainer resumes
- **THEN** the skill reports the exact run, attempt and affected job and starts no other run while it is active

#### Scenario: Recover a failed artifact handoff
- **GIVEN** the matching run failed and npm has no target version
- **WHEN** the maintainer authorizes dispatch and its publication effects
- **THEN** the skill dispatches from main for the original tag and archive without rebuilding

#### Scenario: Recover after npm publication
- **GIVEN** npm contains the exact approved bytes and the GitHub Release is absent
- **WHEN** the maintainer authorizes the retry and its remaining effects
- **THEN** recovery skips npm publication and completes only the remaining release action

#### Scenario: Handle uncertain or complete state
- **GIVEN** a write response was lost, a service is unavailable, or a stale failure arrives
- **WHEN** the maintainer resumes
- **THEN** the skill reconciles live evidence and withholds new writes when any evidence is uncertain, conflicting or already complete

### Requirement: Verify the published artifacts and isolated installation

The skill SHALL require successful installed BMAD 7 checks, compare npm integrity and downloaded bytes with approval, and check the GitHub Release tag, notes and attached report before verifying the exact installed CLI and reader on disposable projects.

#### Scenario: Verify release evidence
- **GIVEN** the package job verified the approved archive
- **WHEN** npm and GitHub publish the release
- **THEN** the skill compares the downloaded archive and qualification report to approval and the release notes to the tagged changelog

#### Scenario: Exercise native and migrated upgrades
- **GIVEN** the exact published package is installed in isolation
- **WHEN** native and migrated copies with and without setup receipts are checked
- **THEN** old inspection pins are refused, preview and repeat write nothing, explicit update preserves project state, and inspection agrees with trusted status and targeted checks

#### Scenario: Preserve edited skills and verification state
- **GIVEN** a managed skill has local edits or an installed check fails
- **WHEN** the skill verifies the release on a disposable project
- **THEN** the edit blocks all project writes and any failed verification remains pending without repeating publication
