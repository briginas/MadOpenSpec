# Spec Delta

## MODIFIED Requirements

### Requirement: Recover the exact approved GitHub Release draft

The skill and workflow SHALL classify releases using complete draft-visible evidence and verify each draft against its authorized origin and approved candidate. Creation MUST preserve that proof on the draft even after a lost response. The skill before dispatch and the workflow before each recovery write MUST verify successful CI and package jobs and unique successful installed BMAD 7 and archive handoff checks in the originating attempt.

#### Scenario: Discover the original draft across pages
- **GIVEN** GitHub has no published release for the approved tag and the originating job lost the draft creation response
- **WHEN** the skill or workflow reconciles complete draft-visible releases
- **THEN** it recognizes only the uniquely verified draft ID, repository, originating run and attempt, tag object, source, candidate, stable title and tagged notes
- **AND** a hidden, ambiguous, substituted or unverified draft blocks writes
- **AND** a verified absence permits only the independently authorized normal creation path

#### Scenario: Withhold dispatch without original package checks
- **GIVEN** a draft was created by an authorized tag push or earlier dispatch
- **WHEN** evidence for the original CI job, package job, installed check or archive check is missing, incomplete, duplicate, inaccessible, conflicting or unsuccessful
- **THEN** the skill identifies the originating run, attempt and evidence problem and sends no dispatch
- **AND** a successful unrelated run for the same tag cannot replace the original evidence

#### Scenario: Lose evidence after dispatch
- **GIVEN** a recovery dispatch passed its own checks
- **WHEN** the original attempt can no longer prove all required jobs and checks before upload
- **THEN** the workflow reports that attempt and the evidence problem and leaves the empty draft unchanged

#### Scenario: Lose evidence after report upload
- **GIVEN** the approved report is on the original draft
- **WHEN** the workflow reads the originating attempt again before publication and cannot verify its jobs or required steps
- **THEN** it reports the affected run, attempt and evidence and preserves the unpublished draft and report without further writes

### Requirement: Authorize and complete only remaining draft actions

The skill SHALL require separate fresh decisions for dispatch and the remaining actions on the exact draft. The recovery workflow SHALL disable npm writes and independently recheck the approved refs, existing npm version, registry integrity, downloaded archive, exact release identity, notes and attachments before each release write. A failed release step after draft creation SHALL permit authorized recovery when the originating package evidence and handoff remain verified.

#### Scenario: Authorize only the remaining draft actions
- **GIVEN** the matching attempt ended with a recoverable draft after npm publication
- **WHEN** the maintainer resumes
- **THEN** the skill explains the draft ID, report state and remaining actions in the maintainer's language
- **AND** it ends each ordinary chat decision turn after offering explicit text choices
- **AND** changed draft or report evidence invalidates both decisions
- **AND** an active run is monitored, and a refused dispatch requires two fresh decisions

#### Scenario: Upload or reuse the verified report
- **GIVEN** the recovery dispatch names the authorized draft and report state
- **WHEN** the workflow checks the live release, refs and approved npm bytes before each write
- **THEN** it uploads exactly one missing report or verifies the single completed report by downloaded SHA-256
- **AND** a missing or substituted draft, incomplete or unexpected asset, or mismatched npm or GitHub evidence blocks writes
- **AND** recovery never creates a replacement release or republishes to npm

#### Scenario: Verify completion after a lost response
- **GIVEN** publication of the approved draft may already have succeeded
- **WHEN** the skill verifies the same published ID, tag, title, notes and downloaded report against the handoff
- **THEN** successful installed BMAD 7 package checks allow isolated installation verification
- **AND** a late failure report does not restart publication
- **AND** local edits are preserved

#### Scenario: Recover after restoring the original evidence
- **GIVEN** the originating checks are verifiable again after an interrupted recovery
- **WHEN** the maintainer separately authorizes the remaining effects and a fresh dispatch
- **THEN** the workflow reuses any verified report and publishes the original draft once without writing to npm
- **AND** spent decisions cannot authorize the retry
- **AND** repeated resume verifies the approved publication for isolated installation while preserving the candidate and local edits
