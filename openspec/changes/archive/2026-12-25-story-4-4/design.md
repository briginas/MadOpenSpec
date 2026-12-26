# Design

## Context

The [inspection candidate](../../../scripts/inspection/README.md) already verifies ticket identity, link ownership and active progress. Its reader permits archived markers but cannot enumerate the archive contents. The existing [close implementation](../../../src/close.ts) uses filesystem access and can write project state. Use its receipt checks as a parity reference on trusted copies. Keep the inspection process isolated.

## Goals / Non-Goals

Derive the [closure verdict](specs/workflow-status/spec.md) from evidence collected in one read-only session. Keep the raw plan, ownership, task counts, workflow state and closure independently verifiable. Leave dependency traversal, blocker propagation and public enablement to 4.5. Never run project tools, lock the project, write a plan, repair a receipt or retry an archive.

## Decisions

### Collect only evidence for a candidate owner (C2)

Extend `scripts/inspection/workflow.ts` after the initial ownership check. For `closed` and `archived`, require a single matching dated directory and no active copy. Reuse the marker observation. A migrated ticket also needs the saved ownership anchor, unique legacy key and original marker source. A valid current ticket alone cannot detect a substituted original marker.

Bind new roles in `reader.c` to the saved OpenSpec root, including nested roots. Enumerate the matched archive recursively through checked directory descriptors. Compare the observed tree against the receipt, including ancillary files. Use validated listing components to construct requests. Reject unsafe types, aliases and unaccounted entries. A receipt can claim a path but cannot grant read access. Derive pending main spec paths solely from validated archived delta paths. Never open migration sources.

Extend `evidence.ts` to retain raw byte digests, membership and identity for recheck. Parse only the marker, checklist and relevant deltas. Reuse observations within a pass, including shared pending main specs. A file hash alone would miss same-byte replacement.

### Verify receipts in memory (R34, R35)

Use pure comparisons with the following rules from `verifyReceipt`, `verifyArchiveFiles` and `archiveSynced`. Calling the ordinary close path would bypass the confined reader.

1. Match the change ID, archive path and dated basename. Require confirmed synchronization or an explicit unchanged result with all four operation totals equal to zero.
2. Compare the complete relative file set and SHA-256 digests with `deltaHashes`. Hash the original bytes. Count the same archived `tasks.md` bytes in the bounded worker with the pinned OpenSpec parser. Require a positive total, all tasks checked, and exactly matching receipt counts with zero remaining.
3. Derive the exact main spec key set from canonical `specs/<capability>/spec.md` paths. Check the nonempty map and hash format. Allow a null hash only for a removal-only delta, ignoring fenced examples. For a legacy closed archive without deltas, require a nonempty canonical map with valid hashes and all other proofs. Never extend this exception to pending writes.
4. For `archived`, compare each required main spec with its recorded digest or expected absence. For `closed`, verify the historical mapping without reading today's main files. Subsequent changes can legitimately edit them.

### Keep progress separate from the closure verdict (R34, C3)

| Verified evidence | Closure | Workflow and progress |
| --- | --- | --- |
| Unlinked, unambiguous `done` | `closed` | `done`, null tasks |
| Unlinked unfinished ticket | `open` | Existing raw-state mapping, null tasks |
| Consistent active work | `open` | Keep existing progress, including `tasks-complete` |
| Active with `done` | `unknown` | `attention`, `INCONSISTENT_COMPLETION`, verified active counts |
| Verified closed archive and `done` | `closed` | `done`, verified counts |
| Verified pending archive before or after the plan write | `open` | `attention`, `BMAD_UPDATE_PENDING`, verified counts |
| Verified `archiving` or `recovery-required` with unresolved outcome | `unknown` | `attention`, `RECOVERY_REQUIRED`, null tasks |
| Disputed ownership | `unknown` | Withhold link details and counts, preserve ticket facts |

Keep the existing `creating` diagnostic. A conflicting or unreadable plan cannot confirm closure. Keep verified counts if a plan alone fails. Withhold counts if their ownership, archive or checklist proof fails. Use `INVALID_TASK_RECEIPT` for mismatched counts, the applicable source code for read failures and a scoped recovery diagnostic for an unverifiable archive. Preserve existing registry-wide invalidation for structural corruption. A bad receipt inside a valid link affects that story only.

### Recheck all observations before reporting (C2, R35)

Use the same session for final verification, including negative observations. Recompute from surviving sources. Registry drift affects all ownership claims. A replaced marker invalidates that link. Archive content or membership drift invalidates the affected archive proof. A pending main spec change affects every pending consumer of that path. Retain unrelated closures and any progress with independent proof.

Emit `SOURCE_CHANGED` on affected surviving rows and in the report. With surviving identities a local failure or pending write yields `partial` and exit 1. Fatal selection, session and resource failures still yield `unavailable` with no rows. Rechecking detects observed drift and cannot guarantee an atomic snapshot.

## Risks / Trade-offs

- **Request exhaustion.** The 13 existing receipts cover 112 files. Two passes need 224 file reads before directory listings, tickets and guards. Raise the private 256-request ceiling to a bounded 1,024 requests including acquisition and release. Enforce it consistently in the client and reader. Measure a populated copy and test exhaustion with `LIMIT_EXCEEDED`. Retain the five-second deadline and all byte, entry, depth, parser and output budgets.
- **Broader read access.** Test path substitution at lookup, enumeration and recheck in an installed candidate. Audit attempted reads and writes as well as final manifests.
- **Policy drift.** Compare native, migrated and historical receipts with trusted reference fixtures. Use hand-checked expectations for damaged evidence. Run adversarial projects only through inspection.

## Migration Plan

Build and qualify the isolated candidate on a trusted Mac. Record the environment, artifact digests, request counts and observed report outcomes. Discard a failed candidate. No project migration, publication or change to the default build is required.
