---
id: 8
type: story
title: "Require complete installation evidence on resume"
parent: epic-release-automation
covers: [R19, R26, R51, R56, R61, R62]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/release-automation.md, openspec/specs/maintainer-release-publication/spec.md, openspec/changes/archive/2026-12-31-story-8-4/verification.md]
after: [7]
refined: true
hitl: false
risk: high
---

# Require complete installation evidence on resume

## Description

A maintainer can resume from the verified publication in story 8.7 and confirm all isolated installation results. Incomplete evidence leaves installation verification pending without repeating publication.

## Requirements

- **R61** — WHEN resuming, the skill shall verify the published artifacts against the approved candidate before accepting installation evidence.
- **R56** — The skill shall match the installation record to the verified publication, CLI version and approved reader digest.
- **R19** — The skill shall require successful archive integrity, installed CLI, BMAD 7 profile and signed reader checks.
- **R62** — The skill shall require results for native and migrated projects, each with and without a setup receipt.
- **R62** — Before update, each project check shall verify inspection refusal for the old pin.
- **R26** — IF a managed skill has local edits, THEN the update check shall verify refusal before any project write.
- **R62** — Each project check shall verify that the update preview leaves the project unchanged.
- **R62** — Each project check shall verify that explicit update applies exactly the previewed changes.
- **R62** — Each project check shall verify that repeating the update writes nothing.
- **R62** — Each project check shall compare installed inspection results with trusted status and targeted checks.
- **R56** — IF results are missing, malformed, incomplete, duplicated, unknown or inconsistent, THEN the skill shall withhold completion.
- **R56** — WHEN verification remains pending, the skill shall identify the missing or invalid evidence.
- **R56** — The skill shall preserve the verified publication while installation verification remains pending.
- **R62** — WHEN the publication matches, the skill shall support repeating isolated verification without repeating remote writes.
- **R51** — The verification process shall preserve local user edits and the active installation.
- **R56** — WHEN all saved results match, the skill shall report completion without reinstalling the package.

## Invariants & Boundaries

- C1 — Existing upgrade and inspection baseline
- C2 — Exact approval scope and preserved local work
- C3 — Evidence checks on recovery
- Use the same published archive on disposable projects. Preserve conflicting evidence for investigation. Keep publication permissions and the public CLI unchanged.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R19, R56, R62, C3 | Keep valid identifiers. Substitute `[null]`, an empty list, the archive check alone, a duplicate replacing a result or an unknown result. Omit each required check in turn. | No case reports completion. The skill identifies the gap and retains verified publication. | Restart after each substitution. Compare the saved publication and diagnostics. |
| R56, R61, C2 | Supply complete results for a different publication, version or reader. Separately change the remote report or npm bytes. | Conflicting evidence stops reuse. No conflicting record is silently overwritten. | Compare evidence and remote write logs across repeated resumes. |
| R19, R51, R62, C1 | Repeat isolated verification after a failed check and separately after a damaged record. | Only complete results permit completion. The active installation and user edits remain intact. | Compare snapshots of the active installation and local work. Verify the archive, CLI, both profiles and signed reader. |
| R26, R62, C1 | Exercise all four variants with original and edited 0.6.0 skills. | Inspection refuses the old pin. Local edits block preview and update without writes. Clean upgrades preserve settings, links and history. | Compare project snapshots, preview, update, empty repeat, inspection, trusted status and targeted checks. |
| R56, R61, R62, C3 | Resume twice from the recovered publication in 8.7 with complete matching results. Repeat with a complete record from the existing verification procedure. | Completion survives restart without another installation, tag push, dispatch or publication. | Count installations and remote operations. Compare the release ID and report digest. |

Verify: Resume with missing, malformed, partial, duplicated and mismatched results. Check that none reports completion. Repeat isolated verification on the same approved archive, then resume with complete results. Count zero remote writes and no redundant installation.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Recovery checks
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Resume and verify · R56, R60–R62
- specification — openspec/specs/maintainer-release-publication/spec.md, Verify the published artifacts and isolated installation
- evidence — openspec/changes/archive/2026-12-31-story-8-4/verification.md, Story 8.4 verification

## Notes

- Risk is high because false completion can hide an unverified upgrade or inspection failure.
- Additional check — Interrupt the repeat verification before it saves its results. Resume in a fresh session and confirm that the interrupted attempt cannot establish completion.
