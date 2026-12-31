# Spec Delta

## ADDED Requirements

### Requirement: Authorize one unattended release

An explicit invocation of the repository release skill SHALL authorize preparation, validation, publication and completion for one version. The skill MUST NOT ask for additional decisions or manufacture review evidence.

#### Scenario: Release in ordinary chat
- **WHEN** the maintainer invokes $mad-openspec-release with or without a target
- **THEN** the skill proceeds through all four stages without asking for input
- **AND** after validation it commits release edits and pushes the source and matching version tag
- **AND** it creates no separate candidate commit, candidate branch, privacy review or approval record

#### Scenario: Stop without asking
- **WHEN** a stage cannot complete
- **THEN** the skill stops and reports the failed stage and cause without asking a question or starting another version

## REMOVED Requirements

### Requirement: Record explicit review and exact candidate approval

**Reason**: Separate decisions and candidate records are obsolete under the single-invocation contract.

**Migration**: Use the invocation for one release. Leave earlier tags, candidate branches and approval records intact.

### Requirement: Isolate and share the approved candidate

**Reason**: Separate decisions and candidate records are obsolete under the single-invocation contract.

**Migration**: Use the invocation for one release. Leave earlier tags, candidate branches and approval records intact.

### Requirement: Prepare a verified local release tag

**Reason**: Separate decisions and candidate records are obsolete under the single-invocation contract.

**Migration**: Use the invocation for one release. Leave earlier tags, candidate branches and approval records intact.

### Requirement: Reconcile approval and release refs on resume

**Reason**: Separate decisions and candidate records are obsolete under the single-invocation contract.

**Migration**: Use the invocation for one release. Leave earlier tags, candidate branches and approval records intact.
