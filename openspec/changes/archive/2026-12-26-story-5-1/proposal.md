# Proposal

## Why

The private 0.7.1 trial established the read-only inspection contract on one Mac. Maintainers need a public npm package that can explicitly update a connected project to 0.8.0 and inspect that project with the same version under a separately approved configuration.

## What Changes

- Package the native reader, trusted launch entry, decoder and examples for public MadOpenSpec 0.8.0.
- Verify and approve one installed candidate before tagging. Use GitHub Actions to publish the same archive to npm and check registry integrity before creating the GitHub Release.
- Support explicit update from 0.7.1 for native and migrated BMAD 7 projects. Verify the public CLI in the active profile against an updated disposable project.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cli-distribution`: Add the approved artifact handoff, public reader packaging and installed release checks.
- `project-integration`: Extend the update route and qualify the 0.8.0 inspection pin independently.

## Impact

The release touches package build and validation, the GitHub release workflow, version and inspection selection, and the published English guides. The existing report schema 1, ordinary workflow contract and private trial serve as regression baselines. Dashboard changes and in-place project updates are outside this story.

## Sources

- [Story 5.1](../../../_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/tickets/tickets.toml`
- [Story acceptance criteria](../../../_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/tickets/story-install-madopenspec-0-8-0-with-inspection.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/tickets/story-install-madopenspec-0-8-0-with-inspection.md`
- [Epic requirements R1, R19 and R27–R37](../../../_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/epic-installable-inspection.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/epic-installable-inspection.md`
- [Inspection architecture and rollout](../../../_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md)
  - Project path `_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md`
- [Private 0.7.1 qualification](../archive/2026-12-26-story-4-5/qualification.md)
  - Project path `openspec/changes/archive/2026-12-26-story-4-5/qualification.md`
- [Accepted distribution requirements](../../specs/cli-distribution/spec.md)
  - Project path `openspec/specs/cli-distribution/spec.md`
- [Accepted project integration requirements](../../specs/project-integration/spec.md)
  - Project path `openspec/specs/project-integration/spec.md`
