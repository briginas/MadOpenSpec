# Proposal

## Why

A failed or interrupted release can leave a remote tag, npm version or GitHub Release behind. A maintainer needs to recover from observed evidence and verify the exact published package on disposable projects.

## What Changes

Publish the approved tag and verify the installed release

## Capabilities

### New Capabilities

- `maintainer-release-publication`: Authorize the release trigger, reconcile partial publication and verify the installed release.

### Modified Capabilities

None.

## Impact

This change implements Story 8.4. Record refinements here.

## Sources

- [Story 8.4](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-publish-the-approved-tag-and-verify-the-installed-release.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-publish-the-approved-tag-and-verify-the-installed-release.md`
- [Source](../../../_bmad-output/initiative-madopenspec/release-automation.md)
  - Project path `_bmad-output/initiative-madopenspec/release-automation.md`
- [Source](../../specs/cli-distribution/spec.md)
  - Project path `openspec/specs/cli-distribution/spec.md`
- [Source](../../specs/project-integration/spec.md)
  - Project path `openspec/specs/project-integration/spec.md`
- [Source](../../specs/maintainer-release-approval/spec.md)
  - Project path `openspec/specs/maintainer-release-approval/spec.md`
