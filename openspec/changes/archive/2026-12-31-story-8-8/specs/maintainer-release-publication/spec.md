# Spec Delta

## MODIFIED Requirements

### Requirement: Verify the published artifacts and isolated installation

The skill SHALL require successful installed BMAD 7 checks and recheck npm integrity and downloaded bytes, GitHub Release tag, notes and report against approval before accepting isolated installation results. Completion MUST require one success per required check bound to the verified publication, CLI version and approved reader digest. The skill SHALL preserve invalid evidence for diagnosis and retry.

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

#### Scenario: Reuse complete installation results
- **GIVEN** the verified publication including a recovered draft matches the approved candidate
- **WHEN** resume finds one success for each required check from the existing or current procedure
- **THEN** it reports completion across restarts without reinstalling or repeating remote writes
- **AND** the required results cover archive integrity and SHA-256, the installed CLI with both BMAD 7 profiles and signed reader, and each of the four project variants
- **AND** a changed remote report or npm download prevents reuse even with complete local results

#### Scenario: Diagnose invalid installation evidence
- **GIVEN** the installation record is missing, malformed, incomplete or inconsistent with the publication, CLI version or approved reader digest
- **WHEN** the maintainer resumes
- **THEN** the skill identifies the missing or invalid evidence and preserves the verified publication and conflicting data
- **AND** null, unknown or duplicate results cannot substitute for a required success

#### Scenario: Repeat only isolated installation verification
- **GIVEN** the publication still matches and the saved results cannot establish completion
- **WHEN** the maintainer repeats verification
- **THEN** the skill checks the same published archive on disposable projects without remote writes or changes to local work or the active installation
- **AND** failed and interrupted attempts remain pending until complete matching results are saved
- **AND** each project refuses both preview and update on local skill edits and applies exactly the previewed changes on a clean copy
