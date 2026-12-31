# Proposal

## Why

A later session needs evidence that the reviewed source produced the exact installed archive on both hosts and that the maintainer verified attributable audit coverage.

## What Changes

- Build one candidate archive from the reviewed commit after isolated source checks.
- Verify the original archive bytes and collect installed qualification evidence on macOS and Ubuntu.
- Require attributable audit evidence and explicit maintainer confirmation before saving the local report.
- Reconcile the saved candidate on resume and report the next pending action.

## Capabilities

### New Capabilities

- `maintainer-release-qualification`: Qualify a single reviewed archive and retain a verifiable local candidate before consumer review.

### Modified Capabilities

None.

## Impact

This change implements Story 8.2 in the repository release skill, its local scripts and the installed inspection harnesses.

## Sources

- [Story 8.2](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-qualify-one-archive-and-resume-from-a-local-candidate.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-qualify-one-archive-and-resume-from-a-local-candidate.md`
- [Source](../../../_bmad-output/initiative-madopenspec/release-automation.md)
  - Project path `_bmad-output/initiative-madopenspec/release-automation.md`
- [Source](../../specs/cli-distribution/spec.md)
  - Project path `openspec/specs/cli-distribution/spec.md`
- [Source](../../specs/project-integration/spec.md)
  - Project path `openspec/specs/project-integration/spec.md`
- [Source](../../../scripts/inspection/README.md)
  - Project path `scripts/inspection/README.md`
- [Source](../archive/2026-12-30-story-5-2/qualification.md)
  - Project path `openspec/changes/archive/2026-12-30-story-5-2/qualification.md`
