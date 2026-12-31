---
type: epic
title: Unattended releases
parent: initiative-madopenspec
covers: [R23, R48, R51, R63, R64, R65, R66, R67, R68, R69, R70, R71, R72, R73, R74, R75]
okrs: []
invariants: [C1, C2, C3]
sources: [_bmad-output/initiative-madopenspec/initiative-madopenspec.md]
companions: []
after: []
refined: true
status: done
risk: high
---

# Unattended releases

## Description

The repository release skill replaces the approval sequence from epic 8. A single invocation covers version preparation, validation, publication and completion.

## Outcome

A maintainer receives the published version or the failed stage and cause with zero follow-up questions.

## Requirements

- R23: MadOpenSpec shall ship English public documentation, examples and workflow instructions while keeping agent prompts responsive to the user's language.
- R48: The npm package shall exclude the repository's maintainer release skill and its local orchestration scripts.
- R51: The release scripts shall preserve unrelated user changes throughout preparation and recovery.
- R63: WHEN a maintainer invokes the release skill, the skill shall run preparation, validation, publication and completion without requesting further decisions.
- R64: WHEN no version is supplied, the skill shall choose the SemVer increment from committed changes since the last reachable stable tag.
- R65: WHEN given patch, minor, major or an explicit stable version, the skill shall use the requested target.
- R66: The skill shall prepare matching version references and an English changelog entry for the release.
- R67: IF the target is invalid, ambiguous or already published, THEN preparation shall stop before changing release files.
- R68: The release process shall limit validation to one package build and one unit test run.
- R69: IF either validation fails, THEN the skill shall stop before committing release edits.
- R70: WHEN validation succeeds, the skill shall push the release commit and its version tag without a separate candidate.
- R71: WHEN the release tag reaches the repository, GitHub Actions shall publish the built package to npm.
- R72: WHEN npm publication succeeds, GitHub Actions shall create the corresponding GitHub Release.
- R73: The skill shall limit final verification to the presence of the target npm version and the published GitHub Release for its tag.
- R74: IF a stage fails, THEN the skill shall report the failed stage and cause without asking for input.
- R75: The release process shall preserve packaged CLI functionality, including the native inspection reader.

## Constraints

- C1 — Keep the existing CLI upgrade paths and inspection runtime safeguards.
- C2 — Preserve local work and stop on conflicting writes.
- C3 — Avoid repeating completed publication writes after a partial failure.

## Story Coverage Matrix

| Story | Outcome | Requirements | Constraints |
| --- | --- | --- | --- |
| 9.1 | One invocation delivers the built package through GitHub Actions and reports both public records | R23, R48, R51, R63–R75 | C1–C3 |

## Done when

- Rehearse automatic and explicit version selection with unrelated edits. Observe consistent version references and English notes.
- Count one package build and one unit run across the skill and Actions. Fail each before a release commit or push.
- Follow the same archive through simulated npm publication and GitHub Release creation without a candidate branch, audit, approval or installation.
- Confirm that a draft or missing public version prevents a success report. Count zero questions on success and failure.

## Boundaries

Keep the four distributed skills, project updates and inspection behavior unchanged. Exclude live releases and active installations from development rehearsals. See the parent acceptance table for the exact limits on release checks.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Unattended release acceptance
- baseline — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Outcome

## Notes

- Source conflict: The accepted release specifications and the workflow from epic 8 still require separate decisions and a qualified candidate.
- Decision: 2026-12-31 — The maintainer approved the replacement in R63–R75. One story changes the skill and its publication workflow together after 8.8, the final step of the existing release chain. Preserve historical releases and their evidence.
- Decision: 2026-12-31 — The maintainer approved closure after all four completion criteria passed. The [isolated rehearsal](../../../../openspec/changes/archive/2026-12-31-story-9-1/verification.md) confirmed one package build, one unit test run and zero follow-up questions. It preserved unrelated edits and exercised recovery without repeating npm publication. GitHub and npm were simulated.
