---
id: 3
type: story
title: "Approve a candidate and prepare its annotated tag"
parent: epic-release-automation
covers: [R23, R39, R40, R51, R53, R54, R56, R57, R58, R59]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/release-automation.md, openspec/specs/cli-distribution/spec.md, openspec/specs/agent-workflow/spec.md, scripts/inspection/README.md, _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md]
after: [2]
refined: true
hitl: false
risk: high
---

# Approve a candidate and prepare its annotated tag

## Description

After consumer review, a maintainer can approve the exact qualified candidate, authorize each source and candidate push and separately authorize creation of a verified local tag. The tag remains local pending publication permission.

## Requirements

- **R54** — The skill shall recheck qualification evidence before offering the candidate for approval.
- **R57** — IF consumer review remains unconfirmed, THEN the skill shall withhold the maintainer approval request.
- **R57** — WHEN consumer review is confirmed, the skill shall present the source, archive, provenance, report, limits and supported configuration for explicit approval.
- **R23** — The skill shall localize decisions while preserving the exact version, digests and Git references.
- **R58** — In ordinary chat, the skill shall present text alternatives without calling `request_user_input_async`.
- **R39** — WHEN asking for any decision, the skill shall end its turn.
- **R40** — IF the reply is ambiguous or unrelated, THEN the skill shall leave the requested action pending.
- **R53** — WHEN the maintainer approves, the skill shall record the confirmed review and qualification results against the exact candidate identity.
- **R57** — The skill shall record the maintainer and approval time after the build and before tag creation.
- **R51** — The scripts shall isolate the candidate commit from the source history and local user edits.
- **R53** — The candidate commit shall contain only the approved archive, provenance, qualification report and approval record at its root.
- **R54** — IF the four files have not passed privacy review, THEN the skill shall withhold the candidate push.
- **R59** — Before each source or candidate push, the skill shall require explicit permission for the specific remote, ref and commit.
- **R59** — WHEN authorized, the scripts shall push only the named commit to the agreed branch.
- **R59** — The skill shall require separate authorization to create the local annotated tag on the approved source.
- **R59** — The tag annotation shall identify the exact candidate commit and archive integrity.
- **R59** — The scripts shall verify the local tag object against the approved source and candidate before offering publication.
- **R59** — The skill shall leave the verified tag local pending explicit release authorization.
- **R56** — WHEN resuming, the skill shall reconcile source, candidate files, approval, tag object and actual remote refs before continuing.
- **R56** — IF an existing ref conflicts or cannot be verified, THEN the skill shall stop without overwriting it.
- **R54** — IF the approved source, archive or report changes, THEN the skill shall invalidate the affected approval.
- **R56** — The skill shall skip confirmed completed operations without inferring permission for pending actions.

## Invariants & Boundaries

- C1 — Upgrade compatibility and independent inspection pin
- C2 — Local edits and exact approval scope
- C3 — Evidence checks on recovery
- Use disposable remotes and scripted decisions. Publishing the tag and triggering Actions belong to story 8.4.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R54, R57 | Incomplete qualification, missing consumer review, or refusal by the maintainer | No approval record or tag. A passing check cannot stand in for either review. | Inspect transcript, files and refs after each refusal. |
| R23, R39, R40, R58, R59 | Localized chat with and without a choice tool | Text choices end the turn. Candidate approval alone triggers no push or tag. Ambiguity, silence and resume leave each permission pending. | Compare turns and attempted Git operations. |
| R53, R57, C1 | Confirmed review followed by approval | Record version, source, SRI, reader SHA-256, project pin, exact report SHA-256, maintainer, timestamp and confirmed consumer, Mac and Ubuntu results. | Compare approval with provenance and report bytes. Verify build, approval and tag chronology. |
| R51, R53, R54, C2 | Candidate repository and a source tree containing unrelated edits | Only the tarball, `provenance.json`, `qualification.md` and `approval.json` appear in the candidate commit. Unreviewed private data blocks sharing. | Inspect both histories, candidate tree, source index and working files. |
| R59 | Separate permissions for source push, candidate push and local tag | Only named refs change. The candidate branch `release-candidates/vX.Y.Z` points to the exact candidate. Local `vX.Y.Z` targets the source with matching `Candidate-Commit` and `Archive-Integrity`. | Verify the existing release checks accept the handoff in isolation. Confirm the remote tag is absent. |
| R54, R56, C3 | Interrupt after each action. Change the report, branch tip, source or tag independently. | Skip matching completed steps. Report the last verified step and stop on mismatches. Requalify changed source or bytes and obtain approval again. | Resume against matching, divergent and unavailable remotes. Compare write counts and tag objects. |

Verify: Use disposable remotes and scripted chat. Withhold consumer review and confirm approval remains unavailable. Verify the four approved files, source and candidate refs, and tag contents. Interrupt between operations. Missing permission, changed evidence or conflicting refs must stop the affected write. Verify no tag push occurred.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Requirements and Constraints
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Approve and hand off · R57–R60
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Resume and verify · R56, R60–R62
- specification — openspec/specs/cli-distribution/spec.md, Tagged CLI releases
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat
- procedure — scripts/inspection/README.md, Handoff to GitHub Actions
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1, AD-7 and AD-10

## Notes

- Risk is high because a stale approval or unintended push can expose an unapproved artifact.
- Additional check — Simulate a lost response after the candidate push succeeds. Confirm recovery reads the remote commit before attempting another push.
