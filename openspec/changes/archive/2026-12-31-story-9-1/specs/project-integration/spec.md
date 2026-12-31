# Spec Delta

## MODIFIED Requirements

### Requirement: Restrict inspection to tested project configurations

For a saved connection the reader and CLI SHALL admit only supported combinations of CLI pin, schema 3 connection, schema 1 registry when present, local BMAD Method 7.2.1 repository store and local OpenSpec 2.1.1 built-in `spec-driven` layout. They MUST check saved paths, manifests, store settings and any setup receipt before reading tickets. This list MUST NOT relax workflow version checks.

#### Scenario: Missing or unlisted project pin
- **WHEN** a connected project lacks a CLI pin or its pin differs from the explicit inspection pin
- **THEN** the result is `unavailable` with `VERSION_MISMATCH`, recovery guidance and no rows

#### Scenario: Incompatible evidence under a candidate pin
- **WHEN** a fixture uses an external store, redirected schema, contradictory setup receipt or unsupported metadata version
- **THEN** inspection rejects the selection before reporting tickets or following redirects

### Requirement: Qualify inspection pins independently of workflow versions

The inspector MUST use the explicit packaged inspection pin independently of workflow upgrade eligibility. New releases MUST NOT require per-release parity exercises or approval. Public 0.8.0 SHALL admit only project pin 0.8.0. The 0.8.1 candidate SHALL admit only project pin 0.8.1 during independent qualification. Inspection SHALL preserve ordinary command version checks, machine values, exit codes, project languages and records.

#### Scenario: Candidate pin
- **GIVEN** a connected fixture uses project pin `0.7.1` with the required local toolchain
- **WHEN** the maintainer reviews eligibility for the historical private trial
- **THEN** the evidence compares ticket identity, declarations, readiness, blockers, progress and closure with trusted expectations including migrated links
- **AND** a missing comparison, discrepancy or outstanding approval keeps the combination outside the supported list

#### Scenario: Version refusal
- **GIVEN** the connection has a missing or unlisted pin
- **WHEN** the installed inspector reads it on a supported host
- **THEN** it returns `unavailable`, `VERSION_MISMATCH`, recovery guidance, exit 1 and no rows without changing the pin

#### Scenario: Ordinary commands
- **GIVEN** the same trusted fixtures run through the baseline and candidate workflow commands
- **WHEN** the maintainer compares results
- **THEN** ordinary status retains discovery and schema 1, targeted checks still exit 1 for blockers and existing version refusals and stored formats remain intact

#### Scenario: Public candidate pin
- **GIVEN** native and migrated reference fixtures have been explicitly updated to 0.8.0 with the required local toolchain
- **WHEN** the maintainer reviews eligibility for the exact public candidate
- **THEN** the evidence compares ticket identity, declarations, readiness, blockers, progress and closure with trusted expectations including migrated links
- **AND** a missing comparison, discrepancy or outstanding approval keeps the combination outside the supported list

#### Scenario: Private trial pin remains separate
- **GIVEN** 0.7.1 passed qualification for a separate historical private installation
- **WHEN** the public 0.8.0 inspector reads a connection still pinned to 0.7.1
- **THEN** it returns unavailable with VERSION_MISMATCH, exit 1 and no rows

#### Scenario: Inspect projects explicitly updated to 0.8.1
- **GIVEN** trusted native and migrated projects have been explicitly updated from 0.8.0 to 0.8.1 with the required local toolchain
- **WHEN** the installed 0.8.1 candidate inspects them on the qualification Mac
- **THEN** the report agrees with trusted ticket identity, progress, blockers and closure evidence
- **AND** read-only inspection leaves project files and metadata unchanged

#### Scenario: Refuse older inspection pins in the 0.8.1 candidate
- **GIVEN** a connected project uses a 0.8.0 or 0.7.1 pin and a matching setup receipt when present
- **WHEN** the installed 0.8.1 candidate inspects it on the qualification Mac before explicit update
- **THEN** the report is unavailable with VERSION_MISMATCH, exit 1 and no rows

#### Scenario: Keep the runtime pin after an unattended release
- **WHEN** a project still uses the previous workflow pin and the new inspector requires its own version
- **THEN** inspection refuses the older pin until an explicit project update
- **AND** publication and installation do not rewrite projects
