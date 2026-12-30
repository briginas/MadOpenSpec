---
id: 2
type: story
title: "Qualify one archive and resume from a local candidate"
parent: epic-release-automation
covers: [R19, R39, R40, R48, R50, R51, R52, R53, R54, R55, R56, R58]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/release-automation.md, openspec/specs/cli-distribution/spec.md, openspec/specs/project-integration/spec.md, scripts/inspection/README.md, openspec/changes/archive/2026-12-30-story-5-2/qualification.md]
after: [1]
refined: true
hitl: true
risk: high
---

# Qualify one archive and resume from a local candidate

## Description

A maintainer can qualify one archive from a clean checkout of the reviewed release commit on macOS and Ubuntu, review syscall evidence and save the candidate before approval. A fresh session can verify the same archive and report for consumer review.

## Requirements

- **R50** — The scripts shall verify the reviewed commit, package version, independent inspection pin and previous public baseline before building.
- **R51** — The scripts shall isolate development checks, build outputs and test projects from the maintainer's working copy.
- **R52** — The scripts shall run the source checks in reproducible environments with isolated Python and PyYAML provisioned by `uv`.
- **R52** — WHEN source checks pass, the Mac builder shall produce one archive from a clean checkout of the reviewed commit.
- **R52** — The scripts shall verify the original archive digest before each platform installation.
- **R52** — IF a platform receives different bytes, THEN the scripts shall stop before installation.
- **R48** — The installed package checks shall reject any maintainer release tooling in the candidate.
- **R19** — The installed checks shall verify both BMAD 7 profiles, repeat setup, ticket closure and read-only legacy refusal without installing BMAD 6.
- **R52** — The Mac checks shall verify the installed reader, report parity, confinement, cancellation and resource limits.
- **R52** — The Ubuntu checks shall verify inspection refusal before any reader or fallback starts.
- **R53** — The report shall bind the tested source, version, inspection pin, archive, lockfile and reader to their provenance.
- **R53** — The report shall record platform configurations, tool versions, measured limits, check results and evidence gaps.
- **R53** — The maintainer shall review attributable syscall evidence for the installed CLI and reader before confirming audit coverage.
- **R54** — IF required evidence is incomplete, inconsistent or failed, THEN the skill shall withhold qualification.
- **R54** — WHEN qualification stops, the skill shall identify the missing checks or failed evidence.
- **R55** — WHEN qualification succeeds, the skill shall offer a local stop before approval or remote changes.
- **R58** — In ordinary chat, the skill shall offer explicit text choices without calling `request_user_input_async`.
- **R39** — WHEN asking whether to stop or continue, the skill shall end its turn.
- **R40** — IF the maintainer has not chosen to continue, THEN the skill shall leave consumer review pending.
- **R55** — The skill shall retain the source, artifact paths, digests, results and pending decisions across sessions.
- **R56** — WHEN invoked with `resume`, the skill shall verify saved evidence against the current source, files and relevant remote state.
- **R56** — IF verification fails, THEN the skill shall stop before reusing the candidate.
- **R56** — WHEN verification succeeds, the skill shall report the next unfinished action without rebuilding the archive.

## Invariants & Boundaries

- C1 — Upgrade compatibility and independent inspection pin
- C2 — Local edits and exact approval scope
- C3 — Evidence checks on recovery
- Keep the archive and report local. Qualification grants no approval or authority to push.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R50, R51, R52 | Reviewed commit, dirty working copy and isolated checkout | Record the checkout identity, Node, npm, OS, compiler and Python environment. Clean install, type check, build, unit, smoke, strict OpenSpec and whitespace checks pass before packing. Preserve user files. | Compare manifests and check logs. Repeat with failed checks or a temporary source snapshot. |
| R19, R48, R52, C1 | Identical tarball installed on the qualified Mac and Ubuntu | Both profiles, repeat setup, ticket journey and legacy refusal pass. No local tooling ships. Ubuntu returns `unavailable` with `UNSUPPORTED_PLATFORM`, exit 1 and no rows without starting a reader or fallback. | Compare digests, package inventory and process trace. Substitute bytes before the second installation and verify it never starts. |
| R52, R53 | Mac reader and updated native and migrated fixtures | Confirm reader SHA-256, mode 0755 and signature. Exercise all four outcomes, stale pins, substitutions, volume crossing, cancellation and limits. Compare identities, blockers, progress and closure with trusted results. | Run installed checks and compare fixture manifests. |
| R53, R54, C2 | CLI and reader traces for successful and refused opens | Review code origins, launches, attempted writes and failed lookups. Report sampling limits. Missing attributable events block qualification even when automated tests pass. | Maintainer compares traces and ordered reader replies with the audit procedure. |
| R53, R54 | 0.8.1 rehearsal and release records with matching bytes | Distinguish the temporary source from the reviewed commit. Record archive SHA-512 SRI and SHA-256, reader source, binary and lockfile hashes. Require fresh provenance and complete audit evidence. | Compare both records and remove one required observation. |
| R39, R40, R55, R58 | Complete report, then silence or a stop choice | End with a text decision. Preserve local evidence with no approval, tag or remote write. | Review transcript and compare refs. |
| R51, R54, R56, C3 | Fresh session, then separate changes to source, archive, report or remote evidence | Matching evidence permits consumer review without rebuilding. Drift or uncertainty blocks advancement. Changed source or bytes require new qualification. | Run `$mad-openspec-release resume` against each saved attempt and count builds. |

Verify: Compare the source, digests and installed results on both hosts. Rehearse the incomplete 0.8.1 audit, then supply complete evidence and stop locally. Resume without rebuilding and confirm that changed evidence blocks approval.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Requirements and Constraints
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Qualify one candidate · R52–R55
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Resume and verify · R56, R60–R62
- specification — openspec/specs/cli-distribution/spec.md, Verify the packaged upgrade route
- specification — openspec/specs/cli-distribution/spec.md, Gate inspection enablement on the installed package
- specification — openspec/specs/project-integration/spec.md, Qualify inspection pins independently of workflow versions
- procedure — scripts/inspection/README.md, Additional checks on a Mac
- evidence — openspec/changes/archive/2026-12-30-story-5-2/qualification.md, Source checks and audit scope

## Notes

- Risk is high because identical archive digests can mask an unreviewed source or a missing audit.
- Additional check — Substitute a report from another run with the same version and archive digest. Confirm the maintainer sees the source discrepancy before review.
