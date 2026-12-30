---
id: 4
type: story
title: "Publish the approved tag and verify the installed release"
parent: epic-release-automation
covers: [R19, R23, R26, R39, R40, R51, R54, R56, R58, R59, R60, R61, R62]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/release-automation.md, openspec/specs/cli-distribution/spec.md, openspec/specs/project-integration/spec.md, openspec/specs/agent-workflow/spec.md, openspec/changes/archive/2026-12-26-story-5-1/release-evidence.md]
after: [3]
refined: true
hitl: false
risk: high
---

# Publish the approved tag and verify the installed release

## Description

A maintainer can authorize publication and the push of the verified local tag, follow the matching Actions run and recover an interrupted release without duplicating writes. The published package updates isolated projects and passes inspection.

## Requirements

- **R23** — The skill shall explain in the user's language that pushing the named tag can publish to npm and create a GitHub Release.
- **R58** — In ordinary chat, the skill shall offer explicit text choices without calling `request_user_input_async`.
- **R39** — WHEN asking for permission, the skill shall end its turn.
- **R59** — The skill shall require explicit permission for both publication and the exact tag push before sending the tag.
- **R40** — IF either permission is absent, THEN the skill shall leave the tag local.
- **R54** — Before triggering Actions, the skill shall verify the approved source, archive, report, candidate ref and tag identity.
- **R59** — WHEN both permissions and current evidence match, the scripts shall push only the verified tag to the authorized remote.
- **R56** — WHEN resuming, the skill shall reconcile local records with remote refs, Actions attempts, npm and GitHub Release state.
- **R56** — IF evidence conflicts or remains unknown, THEN the skill shall stop before another release action.
- **R60** — The skill shall follow the matching run and attempt through CI, package checks, publication and release creation.
- **R19** — The skill shall require successful installed BMAD 7 checks on the approved archive before reporting package verification.
- **R60** — IF a job fails or remains pending, THEN the skill shall identify the run, affected job and next safe action.
- **R56** — WHILE a matching run is active, the skill shall monitor it without starting another run.
- **R59** — Before retrying through dispatch, the skill shall require explicit permission for the retry and any resulting publication.
- **R40** — IF either required permission remains pending, THEN the skill shall withhold dispatch.
- **R56** — The skill shall reuse the original approved tag and artifact on retry without rebuilding.
- **R61** — IF npm already reports the approved integrity, THEN recovery shall skip npm publication.
- **R61** — IF npm reports a different digest, THEN the skill shall block further release actions.
- **R61** — The skill shall compare registry integrity and downloaded package bytes with the approved archive.
- **R61** — The skill shall verify the GitHub Release tag, changelog text and attached report digest after confirming npm integrity.
- **R62** — The skill shall verify the exact published CLI and reader in an isolated installation.
- **R62** — The skill shall check preview, explicit update, repeat and inspection on native and migrated project copies.
- **R26** — IF a managed skill contains local edits, THEN the update shall stop before replacing files.
- **R51** — The skill shall preserve the active installation and live project during verification.
- **R56** — WHEN all release evidence matches, the skill shall report completion without repeating remote writes.

## Invariants & Boundaries

- C1 — Upgrade compatibility and independent inspection pin
- C2 — Local edits and exact approval scope
- C3 — Evidence checks on recovery
- Rehearse publication against simulated services. Use disposable installations for update and inspection. No production credentials, live publication or active-profile changes are required.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R23, R39, R40, R58, R59 | Verified local tag, then approval alone, push permission alone or publication permission alone | Explain the automatic Actions trigger and end the turn with localized text choices. No tag push without both permissions. | Review transcripts and remote write logs, including ambiguity and silence. |
| R54, R56, C2 | Tag object, approved report or candidate branch changes before the trigger | Stop before any push or dispatch. A matching version string alone cannot authorize publication. | Compare bound identities against simulated remote refs. |
| R19, R59, R60 | Authorized push with concurrent unrelated runs | Push only the approved tag. Follow the correct tag, source and attempt through CI and installed checks on the same bytes. Show the failing or pending job. Never report skipped publication as success. | Replay success, failed checks and an active attempt. |
| R56, R59, R60, C3 | 0.8.0 artifact handoff failure before npm | Identify the failed download. After explicit retry and publication permission, dispatch from main against the existing tag. CI checks the tagged source. | Compare tag object, artifact digest and build count across attempts. |
| R40, R56, R59 | Lost tag push response, then a failed run eligible for dispatch | Recover the run from the remote tag without another push. Silence, retry permission alone or publication permission alone leaves dispatch blocked. | Replay the interruption and each partial decision separately. Count tag pushes and dispatches. |
| R56, R61 | Interrupted after npm success, missing GitHub Release, registry mismatch or unavailable service | Matching integrity permits authorized completion without republishing. Mismatch or uncertainty blocks further writes. | Replay each state, including a complete release. Count npm writes and GitHub creations. |
| R61 | Registry SRI, downloaded archive, tag, release notes and attached qualification report | Exact bytes, source tag, version-specific notes and report SHA-256 match. A missing or substituted item prevents a verified result. | Compare with approval, candidate and changelog independently of Actions status. |
| R26, R51, R62, C1 | Exact installed version and reader on native and migrated copies with and without setup receipts | Verify reader digest, signature and mode. Old pins fail inspection. Preview writes nothing. Update preserves settings, links, history and recovery evidence. Repeat writes nothing. Edited skills block all writes. | Compare fixtures and the untouched live environment. Include original and locally modified 0.6.0 skills. |
| R56, R62, C3 | Updated copies and a second resume after publication | Read-only inspection matches trusted status and targeted checks. A failed installation check leaves publication recorded and verification pending. | Compare manifests, identities, blockers, progress and closure. Retry verification with zero remote writes. |

Verify: Simulate the 0.8.0 handoff failure, an active run and interruption after npm succeeds. Verify permission before each trigger, reject a digest mismatch and compare the completed release and report with approval. Check preview, update, repeat and inspection on native and migrated copies.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Requirements and Constraints
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Approve and hand off · R57–R60
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Resume and verify · R56, R60–R62
- specification — openspec/specs/cli-distribution/spec.md, Tagged CLI releases
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version
- specification — openspec/specs/project-integration/spec.md, Qualify inspection pins independently of workflow versions
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat
- evidence — openspec/changes/archive/2026-12-26-story-5-1/release-evidence.md, Approval and publication

## Notes

- Risk is high because retrying after partial publication can duplicate external changes or misreport a failed release.
- Additional check — Replay a delayed failure notification from the first attempt after a successful retry. Confirm that verification of the completed release prevents another dispatch.
