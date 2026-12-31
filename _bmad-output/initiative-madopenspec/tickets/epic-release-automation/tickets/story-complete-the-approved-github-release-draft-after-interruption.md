---
id: 6
type: story
title: "Complete the approved GitHub Release draft after interruption"
parent: epic-release-automation
covers: [R19, R23, R39, R40, R51, R54, R56, R58, R59, R60, R61]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/release-automation.md, openspec/specs/maintainer-release-publication/spec.md, openspec/specs/cli-distribution/spec.md, openspec/changes/archive/2026-12-31-story-8-4/verification.md]
after: [5]
refined: true
hitl: false
risk: high
---

# Complete the approved GitHub Release draft after interruption

## Description

Using the attempt tracking from story 8.5, a maintainer can separately authorize a new dispatch and the remaining actions on the same verified draft after npm succeeds. The workflow completes only the missing steps and verifies the published release without republishing the package.

## Requirements

- **R56** — On resume, the skill shall distinguish an absent release, a recoverable draft, a verified publication and unresolved evidence.
- **R56** — Before creating or completing a release, the workflow shall independently repeat the release classification.
- **R54** — IF draft access or result coverage is uncertain, THEN the skill shall withhold recovery dispatch.
- **R54** — IF draft access or result coverage is uncertain, THEN the workflow shall block release writes.
- **R56** — WHEN creating a draft, the workflow shall establish verifiable evidence of its originating attempt and candidate that survives loss of the creation response.
- **R56** — The skill shall require evidence linking one draft ID to the authorized workflow attempt and approved candidate.
- **R54** — IF draft ownership or attachment state cannot be verified, THEN the skill shall withhold recovery dispatch.
- **R54** — IF ownership is ambiguous or the release identity differs, THEN the workflow shall block release writes.
- **R60** — WHILE the matching run is active, the skill shall monitor it without dispatching.
- **R23** — The skill shall explain the draft ID, report state and remaining actions in the maintainer's language.
- **R58** — In ordinary chat, the skill shall offer text choices without calling `request_user_input_async`.
- **R39** — WHEN asking for permission, the skill shall end its turn.
- **R59** — The skill shall request fresh permission for the remaining actions on the exact draft separately from permission to dispatch.
- **R40** — IF either authorization is absent, ambiguous or stale, THEN the skill shall withhold dispatch.
- **R59** — The skill shall restrict the recovery dispatch to the authorized draft ID and remaining effects.
- **R56** — IF the authorized draft disappears, THEN the workflow shall block creation of a replacement release.
- **R61** — The workflow shall disable npm publication during draft recovery.
- **R61** — Before each release write, the workflow shall verify the npm version, registry integrity and downloaded bytes against approval.
- **R61** — IF the approved npm version, integrity or downloaded archive cannot be verified, THEN the workflow shall stop before release writes.
- **R54** — Before each release write, the workflow shall recheck the approved refs, draft identity, notes and attachments against the authorized action.
- **R61** — WHEN an authorized upload remains pending on the verified draft, the workflow shall upload the approved `qualification.md` once.
- **R61** — WHEN the draft contains one completed report, the workflow shall verify its downloaded SHA-256 without uploading again.
- **R54** — IF any attachment is incomplete, duplicated, unexpected or mismatched, THEN the workflow shall leave the draft unchanged.
- **R61** — WHEN the authorized draft passes all checks, the workflow shall publish that same release ID.
- **R56** — IF live evidence confirms publication, THEN the skill shall skip further publication writes.
- **R19** — The skill shall require successful installed BMAD 7 package checks before accepting the release.
- **R61** — The skill shall verify the published release ID, tag, title, notes and downloaded report against the approved handoff.
- **R51** — The skill shall preserve local user edits throughout recovery.

## Invariants & Boundaries

- C1 — Existing upgrade and inspection baseline
- C2 — Local edits and exact approval scope
- C3 — Evidence checks on recovery
- Story 8.5 supplies attempt tracking and consent checks. The skill identifies the remaining effects. Only the authorized workflow writes to GitHub Releases. Exclude draft deletion, asset replacement, new qualification and changes to installed verification.

## Verification

Run the skill and actual release workflow steps against simulated GitHub and npm endpoints with a disposable origin. Restart after each interruption. Inspect requests and remote state independently.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R54, R56, C3 | Published lookup returns 404. The authorized draft appears on a later page. Repeat with hidden drafts, incomplete pagination or two candidates. | Select only the unique proven draft. Uncertain discovery prevents creation and completion. | Check both observers and count all writes. A tag lookup alone never establishes absence. |
| R54, R56, C2 | Run the normal creation step. Drop the response after the service creates the draft. Restart without injecting ownership evidence. | Recover the original ID using evidence from creation. Removing that evidence or substituting a draft blocks recovery. A matching tag or author alone is insufficient. | Compare repository, run, attempt, annotated tag object, source, candidate commit, stable release flag, title equal to tag and tagged changelog text. Vary each independently. |
| R23, R39, R40, R58, R59, R60 | Active run, then a failed release step. Reject the first recovery dispatch. Change the draft ID or report state after consent. | Monitor active work. Only two fresh decisions for the current attempt and effects permit dispatch. Changed targets block the original action. | Inspect localized turns, request IDs and dispatch inputs. Repeat the change after dispatch and before each write. |
| R54, R61 | Stop immediately after creation, then after a successful upload with a lost response. | Missing report permits one authorized upload. An existing complete report with matching downloaded bytes needs only publication. | Compare the release ID, asset ID, downloaded digest and write log after each restart. |
| R54, R61, C3 | Empty `starter` asset, duplicate report, unexpected attachment, substituted bytes or failed download | No publication, deletion, replacement or second release. | Verify unchanged attachments and zero recovery writes to the release. |
| R61, C2 | Approved npm version disappears, registry fails, integrity changes or downloaded archive differs. Repeat between report upload and publication. | Recovery stops before the next write. An uploaded report remains on the unpublished draft. | Verify npm publication is disabled in the dispatch and workflow. Count registry writes even on a missing version. |
| R19, R51, R56, R60, R61, C1 | Publication succeeds but its response is lost. Resume again after a delayed failure notification. | The same published release advances to isolated installation checks only with verified package evidence. Missing checks block completion. | Compare run and job evidence, release metadata, downloaded report, registry bytes and unchanged user files. Repeat resume with zero extra writes. |
| R56, R61 | No release or draft with complete visibility, then a verified release on the next run | The existing creation path remains available under its own authorization. An authorized draft that disappears never falls back to creation. | Compare creation counts for normal and draft recovery paths. |

Verify: Interrupt simulated publication after draft creation, report upload and final publication. Resume through the skill and workflow, checking one release ID, one report upload, one GitHub publication, one npm write and zero rebuilds across the full journey. Repeat with foreign, incomplete or changed evidence and confirm no further writes.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Done when and Notes
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Resume and verify · R56, R60–R62
- specification — openspec/specs/maintainer-release-publication/spec.md, Reconcile Actions and remote writes and Verify the published artifacts and isolated installation
- specification — openspec/specs/cli-distribution/spec.md, Tagged CLI releases
- evidence — openspec/changes/archive/2026-12-31-story-8-4/verification.md, Story 8.4 verification
- manual — https://cli.github.com/manual/gh_release_create, Immutable Releases
- API — https://docs.github.com/en/rest/releases/releases, List releases and Get a release by tag name
- API — https://docs.github.com/en/rest/releases/assets, Upload a release asset

## Notes

- Risk is high because finishing an unrelated draft can expose unapproved content.
- Additional check — Replace the draft with another ID carrying identical metadata after report verification. Confirm the workflow never publishes the replacement.
