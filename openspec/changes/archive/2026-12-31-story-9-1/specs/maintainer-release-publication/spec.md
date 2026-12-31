# Spec Delta

## ADDED Requirements

### Requirement: Publish the prepared version once

The skill SHALL follow the matching tag-triggered Actions run. Actions MUST publish the built archive to npm once and publish its GitHub Release only after npm succeeds. Failed or uncertain operations MUST NOT cause blind repeated writes.

#### Scenario: Observe publication
- **WHEN** the source and version tag have been pushed
- **THEN** the skill follows the matching Release run without dispatching a second run
- **AND** Actions uses the existing package without rebuilding it or repeating tests

#### Scenario: Partial publication
- **WHEN** npm succeeds but GitHub publication fails
- **THEN** the skill reports partial publication and the failing step
- **AND** neither recovery nor a repeated invocation may republish the npm version

#### Scenario: Unresolved outcome
- **WHEN** the expected run or a write result cannot be established within the observation window
- **THEN** the skill reports the unresolved stage without repeating the write or claiming success

### Requirement: Confirm two public records

Final verification SHALL check only for the target npm version and the published GitHub Release for its tag.

#### Scenario: Both records exist
- **WHEN** npm lists the version and the matching GitHub Release is public
- **THEN** the skill reports success with the version and links without downloading or installing the package or checking a report

#### Scenario: Incomplete publication
- **WHEN** a public record is unavailable, belongs to another version or is still a draft
- **THEN** the skill reports incomplete publication and identifies the missing record without prompting

## REMOVED Requirements

### Requirement: Authorize the exact publication trigger

**Reason**: New releases do not use candidate decisions, qualification reports or installed verification.

**Migration**: Follow the tagged workflow and report publication state. Preserve completed writes and historical releases.

### Requirement: Reconcile Actions and remote writes

**Reason**: New releases do not use candidate decisions, qualification reports or installed verification.

**Migration**: Follow the tagged workflow and report publication state. Preserve completed writes and historical releases.

### Requirement: Verify the published artifacts and isolated installation

**Reason**: New releases do not use candidate decisions, qualification reports or installed verification.

**Migration**: Follow the tagged workflow and report publication state. Preserve completed writes and historical releases.

### Requirement: Recover the exact approved GitHub Release draft

**Reason**: New releases do not use candidate decisions, qualification reports or installed verification.

**Migration**: Follow the tagged workflow and report publication state. Preserve completed writes and historical releases.

### Requirement: Authorize and complete only remaining draft actions

**Reason**: New releases do not use candidate decisions, qualification reports or installed verification.

**Migration**: Follow the tagged workflow and report publication state. Preserve completed writes and historical releases.
