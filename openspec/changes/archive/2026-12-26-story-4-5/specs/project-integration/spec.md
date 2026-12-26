# Spec Delta

## ADDED Requirements

### Requirement: Qualify inspection pins independently of workflow versions

Each inspection compatibility entry MUST have recorded parity results on trusted reference copies and maintainer approval before admission. Inspection SHALL leave ordinary command version checks, machine values, exit codes, project languages and records intact.

#### Scenario: Candidate pin
- **GIVEN** a connected fixture uses project pin `0.7.1` with the required local toolchain
- **WHEN** the maintainer reviews eligibility
- **THEN** the evidence compares ticket identity, declarations, readiness, blockers, progress and closure with trusted expectations including migrated links
- **AND** a missing comparison, discrepancy or outstanding approval keeps the combination outside the supported list

#### Scenario: Version refusal
- **GIVEN** the connection has a missing or unlisted pin
- **WHEN** the installed inspector reads it on a qualified host
- **THEN** it returns `unavailable`, `VERSION_MISMATCH`, recovery guidance, exit 1 and no rows without changing the pin

#### Scenario: Ordinary commands
- **GIVEN** the same trusted fixtures run through the baseline and candidate workflow commands
- **WHEN** the maintainer compares results
- **THEN** ordinary status retains discovery and schema 1, targeted checks still exit 1 for blockers and existing version refusals and stored formats remain intact
