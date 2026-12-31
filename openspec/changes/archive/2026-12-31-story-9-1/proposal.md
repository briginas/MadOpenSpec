# Proposal

## Why

The current release requires repeated human decisions, manual audit evidence and duplicate tests. Maintainers need a single invocation that publishes the complete CLI or reports the failed stage.

## What Changes

- **BREAKING** An explicit `$mad-openspec-release` invocation now authorizes one release through npm and GitHub. Select SemVer automatically unless the maintainer supplies an increment or stable version.
- Build the complete CLI once and run unit tests once before committing. Preserve unrelated edits.
- Replace candidate branches, audits, manual approvals and qualification reports with a direct handoff of the built package to the tag workflow.
- Check only the public npm version and the published GitHub Release. Report failures without asking for input.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `maintainer-release-preparation`: Choose a stable version automatically or honor an override. Prepare only release edits.
- `maintainer-release-qualification`: Limit validation to one package build and one unit suite before committing.
- `maintainer-release-approval`: Scope a single invocation to one release commit, tag and publication.
- `maintainer-release-publication`: Publish the built archive through Actions and confirm both public records.
- `cli-distribution`: Publish one built package and keep independent inspection and upgrade exercises outside the release.
- `project-integration`: Keep explicit inspection pins and runtime refusals independent of publication checks.

## Impact

Story 9.1 changes the repository skill, release scripts, packaging, GitHub Actions, tests and English documentation. The four distributed skills and CLI runtime behavior stay unchanged. Publication no longer certifies an independent inspection audit or an installed upgrade exercise. Rehearsals use disposable repositories and simulated services.

## Sources

- [Story 9.1](../../../_bmad-output/initiative-madopenspec/tickets/epic-unattended-release/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-unattended-release/tickets/tickets.toml`
- [R63](../../../_bmad-output/initiative-madopenspec/tickets/epic-unattended-release/epic-unattended-release.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-unattended-release/epic-unattended-release.md`
- [Source](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-unattended-release/tickets/story-release-madopenspec-in-one-invocation.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-unattended-release/tickets/story-release-madopenspec-in-one-invocation.md`
