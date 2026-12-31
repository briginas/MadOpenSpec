# Spec Delta

## ADDED Requirements

### Requirement: Build and run unit tests once

The release MUST validate the prepared sources with only one package build and one unit suite across the skill and Actions. It SHALL omit audits, two-host checks, consumer installation, smoke tests, upgrade exercises and separate reader verification.

#### Scenario: Build the distributable package
- **WHEN** the skill validates the prepared version
- **THEN** it builds the complete package once with the launcher and native reader and runs unit tests once
- **AND** no audit, consumer review, installation, qualification report or manual step is requested

#### Scenario: Validation failure
- **WHEN** either the package build or unit suite fails
- **THEN** the skill reports the failing step and cause before any release commit, tag, push or publication

## REMOVED Requirements

### Requirement: Build one archive from verified release source

**Reason**: Story 9.1 removes separate qualification and its review checkpoints.

**Migration**: Use the single build and unit suite. Keep historical evidence outside new release runs.

### Requirement: Check identical installed artifacts on both hosts

**Reason**: Story 9.1 removes separate qualification and its review checkpoints.

**Migration**: Use the single build and unit suite. Keep historical evidence outside new release runs.

### Requirement: Require attributable evidence for qualification

**Reason**: Story 9.1 removes separate qualification and its review checkpoints.

**Migration**: Use the single build and unit suite. Keep historical evidence outside new release runs.

### Requirement: Pause and reconcile a saved local candidate

**Reason**: Story 9.1 removes separate qualification and its review checkpoints.

**Migration**: Use the single build and unit suite. Keep historical evidence outside new release runs.
