# Proposal

## Why

Maintainers need a repeatable way to choose the next stable release and hand off a verified source commit without taking unrelated local work into the release.

## What Changes

- Add a repository-only skill for version selection and exact release diff approval.
- Automate version edits and verify the source commit without taking unrelated local work into it.
- Enforce package exclusions and check the independent inspection pin before packaging.

## Capabilities

### New Capabilities

- `maintainer-release-preparation`: Prepare a stable release version and verify its local source commit for qualification.

### Modified Capabilities

None.

## Impact

The maintainer can hand a verified local source commit to qualification. The existing managed skills, project connection and publication procedure retain their current entry points.

## Sources

- [Story 8.1](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/tickets.toml`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-choose-and-prepare-a-stable-release-version.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-release-automation/tickets/story-choose-and-prepare-a-stable-release-version.md`
- [Source](../../../_bmad-output/initiative-madopenspec/release-automation.md)
  - Project path `_bmad-output/initiative-madopenspec/release-automation.md`
- [Verify the packaged upgrade route](../../specs/cli-distribution/spec.md)
  - Project path `openspec/specs/cli-distribution/spec.md`
- [Qualify inspection pins independently of workflow versions](../../specs/project-integration/spec.md)
  - Project path `openspec/specs/project-integration/spec.md`
- [Select the next workflow step in chat](../../specs/agent-workflow/spec.md)
  - Project path `openspec/specs/agent-workflow/spec.md`
