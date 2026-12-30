# Proposal

## Why

The ordinary chat skills are ready for a patch candidate. The existing inspector and qualification fixtures select 0.8.0 explicitly, so changing only the package version would make a project updated to 0.8.1 fail inspection.

## What Changes

- Set the candidate package and lockfile to 0.8.1 and ship the four managed skills from story 6.1.
- Keep explicit updates available from 0.8.0 and each earlier supported source release.
- Select 0.8.1 as the candidate's explicit inspection pin. Check the package version against that pin before packing.
- Update the English guide and changelog. Verify one staged archive on isolated macOS and Ubuntu installations and record the results.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-integration`: Extend the explicit update route and specify compatibility checks for the 0.8.1 inspection pin.
- `cli-distribution`: Verify package alignment, installed qualification and the guide for the 0.8.1 candidate.

## Impact

Projects pinned to 0.8.0 must explicitly update before inspection with the 0.8.1 candidate. The same candidate rejects earlier inspection pins with `VERSION_MISMATCH`. Its publication and installation in any active profile are outside this work.

## Sources

- [Story 5.2](../../../_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/tickets/tickets.toml`
- [Pin and explicitly update the project CLI version](../../specs/project-integration/spec.md)
  - Project path `openspec/specs/project-integration/spec.md`
- [Qualify inspection pins independently of workflow versions](../../specs/project-integration/spec.md)
  - Project path `openspec/specs/project-integration/spec.md`
- [Gate inspection enablement on the installed package](../../specs/cli-distribution/spec.md)
  - Project path `openspec/specs/cli-distribution/spec.md`
- [Document and verify the external inspection client](../../specs/cli-distribution/spec.md)
  - Project path `openspec/specs/cli-distribution/spec.md`
- [Select the next workflow step in chat](../../specs/agent-workflow/spec.md)
  - Project path `openspec/specs/agent-workflow/spec.md`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/tickets/story-prepare-the-madopenspec-0-8-1-candidate.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-installable-inspection/tickets/story-prepare-the-madopenspec-0-8-1-candidate.md`
