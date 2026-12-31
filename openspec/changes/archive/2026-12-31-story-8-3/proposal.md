# Proposal

## Why

A saved qualification needs separately confirmed consumer review, exact maintainer approval, scoped Git permissions and recovery evidence before the release tag is ready for publication.

## What Changes

- Bind consumer review and maintainer approval to one reverified qualification.
- Prepare an isolated candidate commit, gate each branch push on its own decision and verify a separately authorized local annotated tag.
- Reconcile the original evidence and actual Git refs before resuming.

## Capabilities

### New Capabilities

- `maintainer-release-approval`: Approve the exact qualified package and prepare a verified local release tag.

### Modified Capabilities

None.

## Impact

The repository maintainer skill gains the approval and handoff procedure. It uses the existing package and GitHub Actions handoff formats. Publication remains in story 8.4.

## Sources

- [Story 8.3](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml`
- [Source](../../../_bmad-output/initiative-madopenspec/release-automation.md)
  - Project path `_bmad-output/initiative-madopenspec/release-automation.md`
- [Source](../../specs/cli-distribution/spec.md)
  - Project path `openspec/specs/cli-distribution/spec.md`
- [Source](../../specs/agent-workflow/spec.md)
  - Project path `openspec/specs/agent-workflow/spec.md`
- [Source](../../specs/maintainer-release-qualification/spec.md)
  - Project path `openspec/specs/maintainer-release-qualification/spec.md`
- [Source](../../../scripts/inspection/README.md)
  - Project path `scripts/inspection/README.md`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-approve-a-candidate-and-prepare-its-annotated-tag.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-approve-a-candidate-and-prepare-its-annotated-tag.md`
