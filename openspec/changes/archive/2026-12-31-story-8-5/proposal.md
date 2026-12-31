# Proposal

## Why

A definitive refusal before a tag update or run creation leaves the existing publication handoff waiting for evidence that cannot arrive. The maintainer needs a separately authorized retry of the same approved candidate while accepted and unresolved requests remain protected from duplication.

## What Changes

- Record the intent and outcome of each tag push or Actions dispatch. A confirmed refusal with no write makes a distinct retry available after reconciliation.
- Bind separate authorization for the remaining publication effects and the exact trigger to the current attempt. Consume the pair through one exclusive intent record.
- Keep observing unresolved outcomes and queued or running work. Follow a late matching tag or run through the existing publication flow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `maintainer-release-publication` covers refusal evidence, attempt-specific permission and reconciliation before retry.

## Impact

The repository-local publication script, its Git and GitHub response handling, the maintainer procedure and the regular release tests are affected. Verification uses a disposable origin and simulated Actions, npm and GitHub Releases. GitHub Release draft recovery is scoped to Story 8.6.

## Sources

- [Story 8.5](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml`
- [R23](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R39](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R40](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R51](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R54](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R56](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R58](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R59](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R60](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R61](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md`
- [Source](../../../_bmad-output/initiative-madopenspec/release-automation.md)
  - Project path `_bmad-output/initiative-madopenspec/release-automation.md`
- [Source](../../specs/maintainer-release-approval/spec.md)
  - Project path `openspec/specs/maintainer-release-approval/spec.md`
- [Source](../archive/2026-12-31-story-8-4/verification.md)
  - Project path `openspec/changes/archive/2026-12-31-story-8-4/verification.md`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-retry-a-rejected-tag-push-or-actions-dispatch.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-retry-a-rejected-tag-push-or-actions-dispatch.md`
