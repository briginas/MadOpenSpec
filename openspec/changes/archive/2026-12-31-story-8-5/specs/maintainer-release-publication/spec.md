# Spec Delta

## MODIFIED Requirements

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
