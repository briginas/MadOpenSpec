# maintainer-release-approval Specification

## Purpose

Approve the exact qualified package and prepare a verified local release tag.

## Requirements

### Requirement: Record explicit review and exact candidate approval

The skill SHALL recheck qualification and obtain consumer review before offering explicit maintainer approval of the source, archive, provenance, report, limits and supported configuration. It SHALL localize choices while preserving exact identifiers, use text choices in ordinary chat without request_user_input_async and end the turn pending an explicit reply. Silence, ambiguity, refusal and resume MUST leave pending decisions unauthorized.

#### Scenario: Review and approve
- **WHEN** the consumer confirms review of the reverified candidate and the maintainer separately approves it
- **THEN** the approval records the exact source, version, archive SRI, reader SHA-256, independent project pin, report SHA-256, confirmed results, maintainer and time after the build

#### Scenario: Missing confirmation
- **WHEN** qualification is incomplete, review is unconfirmed or approval is refused
- **THEN** no approval record or tag is created

### Requirement: Isolate and share the approved candidate

The scripts SHALL isolate the candidate commit from the source history and preserve local edits. The candidate root MUST contain only the approved archive, provenance, report and approval. The skill SHALL require privacy review of those four files before offering the candidate push and separate explicit authorization for each source and candidate push naming the exact remote, destination branch and commit.

#### Scenario: Push only the approved branch
- **WHEN** one exact push is authorized
- **THEN** only its named commit and destination branch are pushed
- **AND** the candidate destination is release-candidates/vX.Y.Z
- **AND** candidate approval alone does not push a ref

### Requirement: Prepare a verified local release tag

The skill SHALL obtain separate authorization for the local annotated tag on the approved source. The scripts SHALL verify the tag object and its Candidate-Commit and Archive-Integrity values against the approved and shared candidate. The verified tag SHALL remain local pending release authorization.

#### Scenario: Verify the tag handoff
- **WHEN** both approved branches are verified and the maintainer separately authorizes the tag
- **THEN** the stable local tag targets the approved source and its annotation identifies the exact candidate commit and archive integrity

### Requirement: Reconcile approval and release refs on resume

The scripts SHALL reconcile the reviewed source, evidence, candidate files, approval, tag object and actual remote refs before continuing. They SHALL skip verified completed actions, report the last verified step and stop on conflicting or unavailable state. Changed source, archive or report MUST invalidate the affected approval and require fresh qualification before new approval.

#### Scenario: Recover after an interrupted push
- **WHEN** the push succeeded but its response was lost
- **THEN** resume reads the remote and skips the matching push without inferring authority for the next action

#### Scenario: Reject drift
- **WHEN** a reviewed file or ref changes, or a required ref cannot be verified
- **THEN** no conflicting ref is overwritten and the affected write is blocked
