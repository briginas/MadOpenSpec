---
id: 5
type: story
title: "Retry a rejected tag push or Actions dispatch"
parent: epic-release-automation
covers: [R23, R39, R40, R51, R54, R56, R58, R59, R60, R61]
invariants: [C2, C3]
context: [_bmad-output/initiative-madopenspec/release-automation.md, openspec/specs/maintainer-release-publication/spec.md, openspec/specs/maintainer-release-approval/spec.md, openspec/changes/archive/2026-12-31-story-8-4/verification.md]
after: [4]
refined: true
hitl: false
risk: high
---

# Retry a rejected tag push or Actions dispatch

## Description

After a confirmed rejection, a maintainer can authorize one new attempt for the same approved candidate. Each attempt identifies the exact trigger and remaining publication effects so recovery can follow accepted work without repeating it.

## Requirements

- **R56** — Before sending a trigger, the skill shall retain the authorized attempt identity across sessions.
- **R56** — The skill shall retain a confirmed refusal without a write against the exact attempt across sessions.
- **R56** — IF evidence does not establish refusal before the write, THEN the skill shall withhold a rejection verdict.
- **R56** — WHEN resuming, the skill shall reconcile each saved attempt with the approved candidate, Git refs, Actions, npm and GitHub Release.
- **R54** — IF approval, source, archive, report or ref evidence conflicts, THEN the skill shall block the trigger.
- **R56** — IF the outcome remains unknown, THEN the skill shall withhold another trigger.
- **R56** — IF the outcome remains unknown, THEN the skill shall report the last verified step and missing evidence.
- **R56** — WHEN the matching remote tag appears, the skill shall skip the tag push.
- **R60** — WHEN a matching run appears, the skill shall identify the run, attempt and affected job.
- **R60** — WHILE the matching run is queued or active, the skill shall monitor it without dispatching.
- **R56** — WHEN reconciliation confirms rejection without a write and all prerequisites hold, the skill shall offer a distinct retry for the same approved candidate.
- **R59** — The skill shall keep the retry identity stable while the offer and evidence remain unchanged.
- **R23** — The skill shall explain the rejection and remaining publication effects in the maintainer's language.
- **R58** — In ordinary chat, the skill shall present explicit text choices without calling `request_user_input_async`.
- **R39** — WHEN requesting a decision, the skill shall end its turn.
- **R59** — The skill shall request fresh authorization for the remaining publication effects separately from permission for the exact retry.
- **R40** — IF either decision is missing, ambiguous or stale, THEN the skill shall withhold the trigger.
- **R54** — Before triggering, the skill shall recheck the evidence bound to both decisions.
- **R59** — WHEN both decisions match the current offer, the skill shall permit only one execution of that trigger.
- **R60** — The skill shall correlate each new dispatch with a unique request ID.
- **R61** — IF npm holds the approved archive, THEN the skill shall exclude npm publication from the retry.
- **R61** — IF registry integrity or downloaded bytes differ from approval, THEN the skill shall block further writes.
- **R51** — The skill shall preserve unrelated user changes during recovery.

## Invariants & Boundaries

- C2 — Local edits and exact approval scope
- C3 — Evidence checks on recovery
- Keep the original archive, approval and annotated tag. A failed job after an accepted trigger follows the existing dispatch procedure. Story 8.6 owns draft discovery and completion.

## Verification

Run the publication entry point in the regular test suite against a disposable Git origin and simulated services. Restart between attempts. Count trigger calls separately from accepted writes.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R56, R59, C3 | Git rejects the exact tag before updating the ref. Remove the cause and resume twice. | The refusal survives restart. Both resumes show the same new offer. Fresh decisions send the exact tag once. | Compare attempt identities, origin URL, ref, tag object and push log. |
| R56, R59, R60 | An accepted run fails. A recovery dispatch receives a validation refusal (HTTP 422) with confirmed non-creation. | Retry targets the failed run and attempt on the verified main revision. A fresh request ID identifies exactly one resulting run. | Compare dispatch inputs, prior refusal and run title. Repeat with another rejection. |
| R23, R39, R40, R58, R59 | For each trigger, try silence, resume, ambiguous replies, either decision alone, mixed attempts and replayed consent. | Localized text questions end the turn. No invalid pair triggers a call. A valid pair cannot be spent twice. | Compare transcripts with and without a choice tool and count calls. |
| R54, R56, C3 | Timeout, generic Git error, server error, interrupted save after intent, legacy intent without outcome, or accepted request awaiting visibility | No retry on empty lookups. Report the last verified step and unresolved evidence. | Repeat resume with unavailable or delayed observations. Confirm zero extra calls. |
| R56, R60 | Lost success response followed by the exact remote tag or a correlated run. Include queued, active and failed jobs. | No second push or dispatch. Follow only the matching run. A terminal job failure can prompt a separately authorized dispatch. | Replay unrelated, duplicate and conflicting run evidence. Verify monitoring or a stop. |
| R51, R54, R61, C2 | Change a ref, report, workflow revision or registry evidence between offer and execution. Restore matching npm bytes. | Stale offers fail. Matching bytes permit only a fresh dispatch with npm publication disabled. | Inspect requests, candidate digests and unrelated staged, unstaged and untracked files. Confirm zero rebuilds. |

Verify: Rehearse both rejections with a disposable origin and simulated Actions, npm and GitHub Releases. Restart the session and count writes through the publication entry point. Only two fresh decisions permit one retry with a new attempt identity. Replay stale decisions, timeouts, delayed success and an active run with zero extra triggers.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Done when and Notes
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Approve and hand off · R57–R60
- specification — openspec/specs/maintainer-release-publication/spec.md, Authorize the exact publication trigger and Reconcile Actions and remote writes
- specification — openspec/specs/maintainer-release-approval/spec.md, Reconcile approval and release refs on resume
- evidence — openspec/changes/archive/2026-12-31-story-8-4/verification.md, Story 8.4 verification

## Notes

- Risk is high because stale consent can trigger another publication.
- Additional check — Submit the same authorized retry from two sessions sharing one attempt directory. At most one trigger reaches the simulated service.
