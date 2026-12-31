# Spec Delta

## ADDED Requirements

### Requirement: Recover the exact approved GitHub Release draft

The release skill and workflow SHALL each classify release state using complete draft-visible evidence. They MUST verify any draft against its originating authorized attempt and approved candidate. Creation SHALL leave verifiable evidence of the origin on the draft even when the response is lost.

#### Scenario: Discover the original draft across pages
- **GIVEN** GitHub has no published release for the approved tag and the originating job lost the draft creation response
- **WHEN** the skill or workflow reconciles complete draft-visible releases
- **THEN** it recognizes only the uniquely verified draft ID, repository, originating run and attempt, tag object, source, candidate, stable title and tagged notes
- **AND** a hidden, ambiguous, substituted or unverified draft blocks writes
- **AND** a verified absence permits only the independently authorized normal creation path

### Requirement: Authorize and complete only remaining draft actions

The skill SHALL require separate fresh decisions for dispatch and the remaining actions on the exact draft. The recovery workflow SHALL disable npm writes and independently recheck the approved refs, existing npm version, registry integrity, downloaded archive, exact release identity, notes and attachments before each release write.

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
