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
refined: true
status: done
risk: high
---

# Maintainer release automation

## Description

The repository-local `$mad-openspec-release` skill guides a maintainer from the changes since the last stable tag through verification of the published package. Scripts prepare the version, run repeatable checks and record evidence. The skill explains the results, asks for decisions and coordinates recovery.

## Outcome

A maintainer can stop with one qualified archive, resume in a later session and verify that npm delivered the approved bytes and GitHub published the approved report.

## Requirements

- R19: The release pipeline shall verify the packaged BMAD 7 workflow without installing or exercising BMAD 6.
- R23: MadOpenSpec shall ship English public documentation, examples and workflow instructions while keeping agent prompts responsive to the user's language.
- R26: WHEN upgrading a supported BMAD 7 project from 0.6.0, MadOpenSpec shall refresh unmodified managed skills without overwriting local edits.
- R39: WHEN Codex asks for a decision, Codex shall end its turn to await the next user message.
- R40: IF the user has not explicitly chosen an action, THEN Codex shall keep that action pending.
- R48: The npm package shall exclude the repository's maintainer release skill and its local orchestration scripts.
- R49: WHEN preparing a release, the skill shall summarize changes since the previous stable tag to support the maintainer's version choice.
- R50: The release scripts shall check the chosen stable version against package metadata, upgrade paths, inspection configuration, tests and English release documentation.
- R51: The release scripts shall preserve unrelated user changes throughout preparation and recovery.
- R52: The release scripts shall qualify one archive from a clean source commit on both macOS and Ubuntu.
- R53: The qualification report shall identify the tested source, archive, reader, environments, results and missing evidence.
- R54: IF required evidence is missing, inconsistent or failed, THEN the release skill shall block approval and publication.
- R55: WHEN a candidate passes qualification, the skill shall offer a stopping point before approval or remote changes.
- R56: WHEN resuming, the skill shall reconcile saved evidence with the current source, artifact and remote state before proposing the next unfinished action.
- R57: The release skill shall require consumer review before requesting maintainer approval of the exact source, archive and qualification report.
- R58: In ordinary chat, the release skill shall request explicit choices in plain text without calling `request_user_input_async`.
- R59: The release skill shall require explicit permission for tag creation, each push and publication before triggering the corresponding action.
- R60: WHEN publication starts, the skill shall track the matching GitHub Actions run through CI, package verification, npm publication and GitHub Release creation.
- R61: The release skill shall verify the published npm integrity and GitHub Release against the approved candidate.
- R62: The release skill shall verify explicit project update and inspection with the published CLI on isolated project copies.

## Constraints

- C1 — Keep supported upgrade sources explicit and qualify the inspection pin independently for each release.
- C2 — Preserve user edits and bind approval to the exact source, archive and qualification report after consumer review.
- C3 — Recheck local and remote evidence before resuming. Stop on uncertainty and preserve the original candidate for investigation.

## Story Coverage Matrix

| Story | Observable result | Requirements | Constraints |
| --- | --- | --- | --- |
| 8.1 | A release commit containing only the reviewed version edits | R23, R26, R39, R40, R48–R51, R58 | C1–C3 |
| 8.2 | A locally saved archive and report that survive a fresh session | R19, R39, R40, R48, R50–R56, R58 | C1–C3 |
| 8.3 | A reviewed candidate commit and verified local tag awaiting permission to push | R23, R39, R40, R51, R53, R54, R56–R59 | C1–C3 |
| 8.4 | A verified release and repeatable project update after success or recovery | R19, R23, R26, R39, R40, R51, R54, R56, R58–R62 | C1–C3 |
| 8.5 | A fresh decision after a rejected trigger without duplicating an accepted one | R23, R39, R40, R51, R54, R56, R58–R61 | C2, C3 |
| 8.6 | Completion of the same approved GitHub Release draft after npm succeeds | R19, R23, R39, R40, R51, R54, R56, R58–R61 | C1–C3 |
| 8.7 | Draft recovery stops before the next write if the originating attempt loses its package evidence | R19, R54, R56, R59–R61 | C2, C3 |
| 8.8 | A verified publication stays recorded until complete installation results support completion | R19, R26, R51, R56, R61, R62 | C1–C3 |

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
- Decision: 2026-12-30 — The maintainer requested story planning. Use the approved initiative requirements verbatim and the release verification companion for acceptance cases.
- Decision: 2026-12-30 — The maintainer declined a separate epic architecture review. Use the existing architecture and release contracts when planning the stories.
- Decision: 2026-12-30 — The maintainer approved four stories in order. Story 8.1 supplies the source commit for 8.2. Story 8.3 uses the qualified archive and report from 8.2. Story 8.4 needs the verified local tag from 8.3 because pushing it can trigger publication.
- Decision: 2026-12-30 — Story 8.1 depends on the upgrade and inspection baseline from story 5.2 and the ordinary chat decision rules from story 6.1. Both prerequisites are complete.
- Decision: 2026-12-30 — In story 8.1 the skill may commit only the exact version edits the maintainer explicitly approved. Selecting a version grants no commit permission.
- Decision: 2026-12-30 — The maintainer approved the acceptance criteria and verification cases for stories 8.1 through 8.4. Implementation requires a separate decision.
- Risk is high because pushing a version tag can publish to npm. Rehearse missing consent and stale approval with simulated remotes and verify that neither case sends the tag.
- Decision: 2026-12-31 — The maintainer requested planning for the two publication recovery failures found during epic review. Keep the four completed stories and their archives intact.
- Source conflict: R56, R59, R60 — The [previous rehearsal](../../../../openspec/changes/archive/2026-12-31-story-8-4/verification.md) recovered lost responses after accepted writes. Review reproduced indefinite waiting after a rejected tag push and a rejected dispatch that created no run.
- Source conflict: R56, R61 — The workflow treats a missing published release as permission to create one during recovery. [GitHub CLI](https://cli.github.com/manual/gh_release_create) can leave a draft between requests. [Lookup by tag](https://docs.github.com/en/rest/releases/releases#get-a-release-by-tag-name) only covers published releases.
- Decision: 2026-12-31 — The maintainer approved stories 8.5 and 8.6 in order to restore R56, R59, R60 and R61 without changing the requirements. Story 8.5 extends the publication checks from 8.4. Story 8.6 uses the attempt tracking from 8.5 to bind fresh decisions to the remaining draft actions. Detailed acceptance criteria and implementation require separate approval.
- Decision: 2026-12-31 — The maintainer approved the acceptance criteria and verification cases for stories 8.5 and 8.6. Implementation requires a separate decision.
- Source conflict: R19, R54, R56, R60 — The [draft recovery design](../../../../openspec/changes/archive/2026-12-31-story-8-6/design.md) ties the draft to the originating attempt and its package checks. During closure review, removing the original installed-package step after dispatch still allowed the workflow to upload the report and publish the draft.
- Source conflict: R56, R62 — The [installation rehearsal](../../../../openspec/changes/archive/2026-12-31-story-8-4/verification.md) covered four project variants. During closure review, resume reported completion with only the archive check or a single null value in the saved results.
- Decision: 2026-12-31 — The maintainer requested two follow-up stories for these findings. Keep the existing requirements, stories 8.1–8.6 and their archives intact.
- Decision: 2026-12-31 — The maintainer approved the order, acceptance criteria and verification cases for stories 8.7 and 8.8. Story 8.7 extends draft recovery from 8.6 by checking the originating attempt before each write. Story 8.8 uses the verified publication from 8.7 to check installation evidence on resume. Implementation requires a separate decision.
- Decision: 2026-12-31 — The maintainer approved epic closure after review of all six completion criteria. BMAD confirmed requirement and constraint coverage. The [qualification rehearsal](../../../../openspec/changes/archive/2026-12-31-story-8-2/verification.md) exercised the same archive on macOS and Ubuntu, with synthetic confirmation for the audit completion path. The [final recovery rehearsal](../../../../openspec/changes/archive/2026-12-31-story-8-8/verification.md) verified installation on four isolated project copies and preserved the verified publication through retries. The closure review passed 19 release tests, 54 update and inspection tests, type checking and strict validation of 12 OpenSpec specifications.

### Recovery checks

These checks apply the [publication requirements](../../../../openspec/specs/maintainer-release-publication/spec.md) to gaps in story 8.4. Use the same candidate throughout each rehearsal. Keep the public CLI, qualification process, installed checks and report format unchanged.

- **8.5 — Trigger decisions.** Simulate a Git refusal before a ref update and a dispatch validation rejection (HTTP 422 with no run). Retain the outcome for each attempt across sessions. After fixing the cause, recheck approval, refs, runs, npm and releases. Retry the same trigger only after a proven refusal with no write. Give each new dispatch a distinct request ID. An accepted run that later fails keeps the existing recovery path.
- **8.5–8.6 — Consent.** Describe the remaining publication effects in the maintainer's language. Ask separately for those effects and the exact trigger in ordinary chat. End each turn for a reply. Bind both decisions to the same attempt and recheck the offer before acting. Replay each missing, stale or ambiguous decision and verify zero writes. With both fresh decisions, allow one trigger. When npm already holds the approved bytes, exclude npm publication from the offer and the dispatch.
- **8.5 — Uncertain outcomes.** A timeout, generic error, old intent without an outcome or empty lookup cannot establish rejection. On repeated resume, report the last verified step and withhold new triggers. Follow a late matching tag or correlated run after a lost response. Monitor queued or running work. Stop on conflicting evidence. Exercise the full publication path with simulated services in the regular test suite.
- **8.6 — Draft identity.** The skill and workflow must agree on absence, a recoverable draft, a verified publication or a conflict. Check access to drafts and all result pages. Require one release ID with trusted evidence linking creation to the authorized workflow attempt and approved candidate, even if the create response was lost. Verify repository, annotated tag, source, candidate commit, stable release title and tagged notes. A matching tag or author alone cannot prove ownership.
- **8.6 — Remaining effects.** Bind the dispatch to that draft ID and the remaining actions. Recheck before each write. Stop if the npm version disappears or its integrity or downloaded bytes differ. Upload a missing `qualification.md` once. Reuse a single completed upload after checking its downloaded SHA-256. Block incomplete, duplicate, unexpected or mismatched assets, changed identity, insufficient access and ambiguous ownership without deleting or replacing anything.
- **8.6 — Completion.** Interrupt the actual workflow steps against simulated endpoints after creation, upload and publication. Verify the same published ID, notes, report and successful package checks before installed verification. Retry after a lost success response with zero duplicate writes. Rehearse an absent release and an already verified one. Combine a refused recovery dispatch with draft completion to check that old consent cannot authorize changed effects.
- **8.7 — Originating attempt.** Remove its package evidence after dispatch and again between upload and publication. Expect no further writes in either case. Restore evidence and use fresh authorization to complete the same draft once. Retain the verified publication for the installation rehearsal.
- **8.8 — Saved installation results.** Resume from the publication verified in 8.7. Damage the saved installation results while keeping the publication, version and reader digest unchanged. Require all installation checks before completion. Repeat only isolated verification after recovery and confirm zero remote writes.
