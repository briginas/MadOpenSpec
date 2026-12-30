---
type: epic
title: Maintainer release automation
parent: initiative-madopenspec
covers: [R19, R23, R26, R39, R40, R48, R49, R50, R51, R52, R53, R54, R55, R56, R57, R58, R59, R60, R61, R62]
okrs: []
invariants: [C1, C2, C3]
sources: [_bmad-output/initiative-madopenspec/initiative-madopenspec.md]
companions: [_bmad-output/initiative-madopenspec/release-automation.md]
after: []
refined: false
risk: high
---

# Maintainer release automation

## Description

The repository-local `$mad-openspec-release` skill guides a maintainer from the changes since the last stable tag through verification of the published package. Scripts prepare the version, run repeatable checks and record evidence. The skill explains the results, asks for decisions and coordinates recovery.

## Outcome

A maintainer can stop with one qualified archive, resume in a later session and verify that npm delivered the approved bytes and GitHub published the approved report.

## Constraints

- C1 — Keep supported upgrade sources explicit and qualify the inspection pin independently for each release.
- C2 — Preserve user edits and bind approval to the exact source, archive and qualification report after consumer review.
- C3 — Recheck local and remote evidence before resuming. Stop on uncertainty and preserve the original candidate for investigation.

## Done when

- Exercise version discovery, `patch`, `minor`, `major` and an explicit stable version. Verify the proposed changes, package and lockfile, upgrade matrix, inspection pin, tests, English guides and changelog.
- Qualify one archive from a clean commit on macOS and Ubuntu. Stop before approval and remote writes. Confirm that a temporary snapshot or incomplete syscall audit cannot authorize release, even with matching archive bytes.
- Run `$mad-openspec-release resume` in a fresh session. Detect changed source, archive, report or remote references before acting. Show the next safe step without repeating completed writes.
- Review ordinary chat transcripts for separate candidate approval, tag creation, each push and publication. Verify that pushing the tag or retrying Actions requires permission for the resulting publication before the trigger.
- Rehearse a failed Actions handoff and a retry after npm succeeds. Track the matching run, reject mismatched npm integrity and verify the tag, release notes and report digest without republishing.
- Verify the public CLI on isolated native and migrated projects. Preview leaves files intact, explicit update preserves history, repeat reports zero writes and inspection agrees with trusted status. Local edits block replacement.

## Boundaries

Keep the skill in `.agents/skills/mad-openspec-release/` and outside the npm package and managed installations. Reuse the installed checks and handoff from epic 5 and the chat decision rules from epic 6. Preserve the four distributed skills, public CLI interface and inspection platform matrix.

Use disposable projects and simulated remote outcomes for release rehearsals. Acceptance requires no production publication, active-profile installation or live project update.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements and Constraints
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Release decisions and verification
- specification — openspec/specs/cli-distribution/spec.md, Tagged CLI releases and Gate inspection enablement on the installed package
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version and Qualify inspection pins independently of workflow versions
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat

## Notes

- Decision: 2026-12-30 — The maintainer approved the epic scope and deferred story planning. Approval covers planning only.
- Risk is high because pushing a version tag can publish to npm. Rehearse missing consent and stale approval with simulated remotes and verify that neither case sends the tag.
