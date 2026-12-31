---
id: 1
type: story
title: "Release MadOpenSpec in one invocation"
parent: epic-unattended-release
covers: [R23, R48, R51, R63, R64, R65, R66, R67, R68, R69, R70, R71, R72, R73, R74, R75]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/initiative-madopenspec.md, openspec/specs/maintainer-release-preparation/spec.md, openspec/specs/maintainer-release-qualification/spec.md, openspec/specs/maintainer-release-approval/spec.md, openspec/specs/maintainer-release-publication/spec.md, openspec/specs/cli-distribution/spec.md, openspec/specs/project-integration/spec.md]
after: ['8.8']
refined: true
hitl: false
risk: high
---

# Release MadOpenSpec in one invocation

## Description

A maintainer starts one release with an optional version and gets a result without answering questions. The release preserves local edits and retains the packaged inspector.

## Requirements

- **R63** — The release skill shall complete all four stages without requesting confirmation.
- **R64** — The skill shall choose patch for fixes, minor for compatible features or major for breaking changes since the latest reachable stable tag.
- **R65** — WHEN the maintainer specifies an increment or stable version, the skill shall honor that selection.
- **R67** — IF the baseline or target is ambiguous, invalid, occupied or published, THEN the skill shall stop before editing.
- **R51** — The skill shall preserve unrelated staged, unstaged and untracked work.
- **R51** — IF local edits overlap the release, THEN the skill shall stop without overwriting them.
- **R66** — The skill shall align package metadata, version references and release notes with the selected version.
- **R23** — The skill shall write release notes in English.
- **R68** — The release shall run only one package build and one unit suite for validation.
- **R75** — The package shall include the inspection launcher and native reader.
- **R48** — The package shall exclude repository release tools.
- **R69** — IF the build or unit suite fails, THEN the skill shall halt before committing.
- **R70** — The skill shall commit only the prepared release edits.
- **R70** — The skill shall push the source and version tag without a separate candidate.
- **R71** — WHEN the version tag arrives, GitHub Actions shall publish the built archive once to npm.
- **R72** — WHEN npm publication succeeds, GitHub Actions shall publish the GitHub Release for that tag.
- **R73** — The skill shall check only the target npm version and the corresponding public GitHub Release at completion.
- **R74** — IF any stage fails, THEN the skill shall identify the failed stage and cause without prompting.

## Invariants & Boundaries

- C1 — Existing CLI, upgrade and inspection behavior
- C2 — Local edit protection and conflicting writes
- C3 — No duplicate publication
- Keep the four distributed skills unchanged. Omit release audits, approval records, two-host qualification, consumer review and installed project checks.

## Verification

| Case | Input | Expected result | Method |
| --- | --- | --- | --- |
| R23, R64–R67 | Fix, feature or breaking change, then each override | Correct stable version, consistent references and English changelog | Compare edits with the committed range |
| R51, R67, C2 | Conflicting tag, published target, ambiguous baseline, invalid target or overlapping edit | No edits or release writes | Compare worktree, index, refs and service calls |
| R48, R68, R69, R75, C1 | Successful run and failures in either validation step | One build and unit run on success, inspector included, release tools excluded, no commit on failure | Count commands and inspect the rehearsal archive |
| R51, R63, R70–R72, C2, C3 | Successful run with unrelated local work | Only release edits committed, one tag, one npm publication, one matching GitHub Release, no separate candidate | Compare the Git diff, local work, archive and simulated remote events |
| R63, R73, R74 | Both records present, either missing, wrong version, draft or failed stage | Only two matching public records allow success. Failure names the stage and cause. Zero questions on every path. | Compare transcripts and service requests |

Verify: Run the parent acceptance cases in disposable repositories with simulated services. Count validation commands across both local execution and Actions.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-unattended-release/epic-unattended-release.md, Requirements
- verification — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Unattended release acceptance

## Notes

- Risk is high because pushing a version tag can publish a public npm package. Interrupt the rehearsal after npm success and confirm that no duplicate publication occurs.
