# Proposal

## Why

An interrupted Release job can leave its draft or report upload behind after npm accepts the approved archive. A retry needs to identify the original draft and finish only the freshly authorized effects.

## What Changes

Discover the exact draft left by a checked Release attempt, bind fresh consent to its remaining effects, and complete publication on that release ID.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `maintainer-release-publication`: Add the draft discovery, authorization and completion contract.

## Impact

The repository-local maintainer skill and release workflow share release evidence and keep the existing npm and installed package checks.

## Sources

- [Story 8.6](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-complete-the-approved-github-release-draft-after-interruption.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-complete-the-approved-github-release-draft-after-interruption.md`
- [Source](../../../_bmad-output/initiative-madopenspec/release-automation.md)
  - Project path `_bmad-output/initiative-madopenspec/release-automation.md`
- [Source](../../specs/cli-distribution/spec.md)
  - Project path `openspec/specs/cli-distribution/spec.md`
- [Source](../archive/2026-12-31-story-8-4/verification.md)
  - Project path `openspec/changes/archive/2026-12-31-story-8-4/verification.md`
