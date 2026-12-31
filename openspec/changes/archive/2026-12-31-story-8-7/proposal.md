# Proposal

## Why

A recovery run could upload the report and publish a draft after the originating attempt lost its package evidence. Each write needs current proof from the attempt that created the draft.

## What Changes

Require successful CI, package, installed BMAD 7 and archive checks from the draft creator before dispatch, upload and publication. Report the affected attempt and missing evidence.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `maintainer-release-publication`: Update existing requirements.

## Impact

The repository-local release skill and Release workflow share an evidence check. The public CLI, approval format and npm package remain unchanged.

## Sources

- [Story 8.7](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-recheck-the-originating-run-before-each-draft-recovery-write.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-recheck-the-originating-run-before-each-draft-recovery-write.md`
- [Source](../../../_bmad-output/initiative-madopenspec/release-automation.md)
  - Project path `_bmad-output/initiative-madopenspec/release-automation.md`
- [Source](../../specs/maintainer-release-publication/spec.md)
  - Project path `openspec/specs/maintainer-release-publication/spec.md`
- [Source](../archive/2026-12-31-story-8-6/design.md)
  - Project path `openspec/changes/archive/2026-12-31-story-8-6/design.md`
