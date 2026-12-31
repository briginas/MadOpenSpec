# maintainer-release-publication Specification

## Purpose

Authorize the release trigger, reconcile partial publication and verify the installed release.

## Requirements

### Requirement: Authorize the exact publication trigger

The release skill SHALL require separate explicit decisions for the publication effects and the exact trigger, bound to the same attempt. Before sending a tag push or dispatch, it MUST recheck the approved source, archive, report, candidate ref, tag and live evidence bound to both decisions. It SHALL retain the authorized intent and execute the trigger at most once per attempt.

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

#### Scenario: Decide on publication effects and the exact attempt
- **GIVEN** reconciliation offers a tag push or recovery dispatch
- **WHEN** the maintainer is asked to authorize the offered action
- **THEN** the skill presents one decision at a time with explicit text choices in the maintainer's language and ends the turn for a reply in ordinary chat without invoking a choice tool
- **AND** silence, ambiguity, a resume request, either decision alone or decisions from different attempts authorize no trigger
- **AND** each decision for a retry is fresh and identifies the same current offer

#### Scenario: Spend an authorized attempt once
- **GIVEN** two invocations share an attempt directory and submit both decisions for the same current offer
- **WHEN** both try to execute the trigger
- **THEN** only one invocation can record the intent and reach the remote write
- **AND** replaying the pair cannot authorize a later attempt

### Requirement: Reconcile Actions and remote writes

The skill SHALL reconcile saved attempts with the approved candidate, Git refs, Release workflow, runs, npm and GitHub Release before retrying. It SHALL retain each verified no-write refusal against its attempt. It MUST withhold retries while the outcome is unresolved or a matching run is active. Each new dispatch SHALL have a unique request ID. A retry SHALL require fresh permission for the trigger and its publication effects.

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

#### Scenario: Retry a tag push refused before a ref update
- **GIVEN** the exact single-ref Git push was conclusively refused and recorded
- **WHEN** resume confirms the expected tag is absent on origin and reconciles the approved handoff, Actions, npm and GitHub Release
- **THEN** the skill presents a distinct attempt for the same origin, ref and tag object, identifies the refusal and lists the remaining publication effects
- **AND** the retry identity remains stable across resumes while its basis and evidence are unchanged
- **AND** fresh decisions send the exact tag once

#### Scenario: Retry a dispatch refused before run creation
- **GIVEN** GitHub returned a verified dispatch validation refusal without creating a run and the refusal was recorded
- **WHEN** resume verifies the failed run and its attempt, workflow revision on main and remaining publication evidence
- **THEN** the skill offers a new attempt with a different request ID for the same approved candidate and failed run
- **AND** the retry identity remains stable across resumes while its basis and evidence are unchanged
- **AND** an authorized retry is correlated to its own run and excludes npm publication when the approved archive is already present

#### Scenario: Wait for evidence of an unresolved trigger
- **GIVEN** a timeout, generic failure, interrupted intent, legacy intent or accepted dispatch awaiting visibility establishes no refusal
- **WHEN** repeated resume still cannot find the write or establish its outcome
- **THEN** the skill reports the last verified step and missing evidence without offering another trigger
- **AND** a matching late remote tag skips another push and a correlated late run is followed through its jobs
- **AND** duplicate, conflicting or unrecognized matching evidence stops further triggers

#### Scenario: Invalidate stale retry decisions
- **GIVEN** the offer was made against verified refs, approval, Actions and publication evidence
- **WHEN** the report, a ref, workflow revision, matching run state or registry evidence changes before execution
- **THEN** the skill withholds the trigger unless both decisions identify the current offer
- **AND** mismatched npm integrity or downloaded bytes block writes
- **AND** the original archive, approval, annotated tag and unrelated local work are preserved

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
