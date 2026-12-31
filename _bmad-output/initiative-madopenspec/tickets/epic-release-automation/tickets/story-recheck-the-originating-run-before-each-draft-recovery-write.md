---
id: 7
type: story
title: "Recheck the originating run before each draft recovery write"
parent: epic-release-automation
covers: [R19, R54, R56, R59, R60, R61]
invariants: [C2, C3]
context: [_bmad-output/initiative-madopenspec/release-automation.md, openspec/specs/maintainer-release-publication/spec.md, openspec/changes/archive/2026-12-31-story-8-6/design.md]
after: [6]
refined: true
hitl: false
risk: high
---

# Recheck the originating run before each draft recovery write

## Description

A maintainer can recover the draft from story 8.6 only while the original Actions attempt still proves the package checks passed. Successful recovery leaves the same verified publication ready for installation checks.

## Requirements

- **R60** — WHEN assessing a draft, the skill shall identify the Release run and attempt that created it.
- **R54** — IF the originating attempt lacks verified package evidence, THEN the skill shall withhold recovery dispatch.
- **R56** — Before each recovery write, the workflow shall independently verify the originating attempt against the approved draft and candidate.
- **R60** — Before each recovery write, the workflow shall require a successful CI job in the originating attempt.
- **R60** — Before each recovery write, the workflow shall require a successful package job in the originating attempt.
- **R19** — The workflow shall require successful installed BMAD 7 checks from that attempt.
- **R54** — The workflow shall require successful archive verification before handoff in that same attempt.
- **R54** — IF required package checks are unavailable, incomplete, conflicting or unsuccessful, THEN the workflow shall block the next write.
- **R60** — WHEN verification stops, the workflow shall identify the affected attempt and missing or conflicting evidence.
- **R59** — The skill shall require fresh permission for the remaining effects separately from permission for each retry dispatch.
- **R61** — The recovery workflow shall reuse the verified report on the original draft after an interrupted upload response.
- **R61** — The recovery workflow shall leave npm unchanged.
- **R56** — WHEN recovery succeeds, the skill shall verify the published release against the approved handoff before offering isolated installation.

## Invariants & Boundaries

- C2 — Exact approval scope and preserved local work
- C3 — Evidence checks on recovery
- Exercise the existing recovery path against simulated Actions, GitHub Releases and npm. Keep the approved archive, draft identity and current authorization rules.
- The original release step can fail after draft creation. Require successful package checks even when that release step failed.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R19, R54, R60, C3 | Hide the installed-package step before dispatch, then in a separate run immediately after dispatch. Keep the retry's own checks successful. | The skill withholds dispatch in the first case. The workflow stops before upload in the second. Both name the original attempt. | Compare the attempted dispatches, release writes and diagnostics. |
| R54, R60, C3 | Keep both package steps successful. Fail the originating CI or package job separately before each write. | Neither job failure permits the next write. A failed release step alone still permits authorized recovery. | Compare skill and workflow decisions with the simulated job results and write log. |
| R54, R56, C3 | Lose the original archive check after upload. Repeat with failed, skipped, duplicate, inaccessible or wrong-attempt job evidence. | The same draft remains unpublished with its original report. No further writes occur. | Change simulated responses between writes in the actual Release steps. Compare draft and asset IDs. |
| R56, R59, R61, C2 | Restore the original evidence. Replay spent decisions, then authorize the remaining effects and a fresh dispatch. | Only fresh decisions allow recovery. One verified report and one publication survive repeated resume. | Compare notes, tag, report digest, candidate, local edits and write counts. Confirm no npm writes during recovery. |

Verify: Remove the originating package check after dispatch and between report upload and publication. Confirm the next write stops. Restore the evidence and authorize recovery again. Verify one report and one publication on the original draft with no npm writes during recovery.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Recovery checks
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Resume and verify · R56, R60–R62
- specification — openspec/specs/maintainer-release-publication/spec.md, Recover the exact approved GitHub Release draft
- specification — openspec/specs/maintainer-release-publication/spec.md, Authorize and complete only remaining draft actions
- design — openspec/changes/archive/2026-12-31-story-8-6/design.md, Decisions

## Notes

- Risk is high because the workflow can publish a draft after it loses evidence of the original package checks.
- Additional check — Repeat with a draft created by an earlier authorized dispatch. A successful unrelated run for the same tag cannot supply the missing evidence.
