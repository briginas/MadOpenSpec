# Design

## Context

The [proposal](proposal.md) covers a connected BMAD 6.12.4 backlog and one BMAD 7.2.1 repository initiative. The [BMAD migration procedure](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmod-method/migration-1.toml) includes decisions about document placement, planning records and backups. MadOpenSpec can verify its results once the ticket tree exists. A normal `connect` rejects a source change, and every existing marker still names the original backlog.

## Goals / Non-Goals

Preserve the ability to identify, resume and verify each linked change. Keep the current CLI pin, local OpenSpec 2.1.1 root and schema. Leave BMAD installation, document moves, backups of BMAD content and Git operations to the operator and BMAD. Exclude external trackers, cross-repository writes, renumbering, fresh-project defaults and release rehearsal.

## Decisions

### Coordinate two independent tools

Use the following proposed interface. Support `--json` alongside text, with mappings, affected paths, diagnostics and the next safe action. Use the existing exit codes for success, operational failure and invalid arguments.

| Command | Result |
| --- | --- |
| `mad-openspec migrate --begin --dry-run` | Show original IDs, exact sprint keys, expected ticket IDs, affected files and blockers. Mark target paths that depend on BMAD choices as pending. |
| `mad-openspec migrate --begin` | Recheck and save a verified baseline under the project lock. Give the owner the BMAD handoff instructions. |
| `mad-openspec migrate --finish --initiative <path> --dry-run` | Check the converted project and show actual ticket paths, comparisons and proposed MadOpenSpec writes. |
| `mad-openspec migrate --finish --initiative <path>` | Repeat verification under lock, publish and verify the result. Resume an interrupted publication for the same target. |
| `mad-openspec migrate --abort` | After the operator restores BMAD 6, verify the original files and restore pending MadOpenSpec state. |

Previews use local reads only. A preview never creates a lock, journal, backup, plan or cache. Keep migration separate from setup and update because the owner must review the BMAD plan between the two CLI steps. Calling BMAD conversion inside the CLI would bypass that decision. Preserve ordinary connection ownership checks.

### Record a verifiable starting point

Use the current adapters and strict graph parser. Check the CLI pin, tool versions, project boundaries, configured backlog, sprint entries, registered story files and every link. Allow unlinked stories and verified active or closed links. Surface incomplete create or close operations with their existing recovery instructions. A known blocker is valid project data. An invalid or unknown graph cannot supply a baseline.

Atomically save a versioned, project-local migration journal under `.mad-openspec/`. Keep exact original integration files including absence, source paths and SHA-256 digests, story IDs, sprint keys, BMAD states, links, artifact hashes, task counts, declared edges and per-story check results. Exclude transient recovery data from commits. Revalidate snapshots before saving. An identical retry must preserve the baseline. Protect each mutation with the shared lock. Release it during the external BMAD step.

While pending, reject competing workflow writes under lock and diagnose the migration before loading a potentially missing old runtime. Status and checks must fail closed even if they race the switch. Include journal state in read snapshots. Keep migration recovery accessible across both layouts and reject damaged journals or escaping paths.

### Verify the entire conversion before publishing

Check the installed BMAD 7.2.1 runtime, selected initiative and repository store through the existing ticket reader. Match the retained `archive-v6` backlog and sprint file against the original digests. Verify registered build records against the BMAD backup when conversion folded them into plans. For each original ID, require exactly one matching `v6_key` in the scoped epic indexes and the same epic and entry numbers in the ticket interface. Reject duplicate claims, mismatched paths or keys and unresolved status conflicts. Titles can change.

Compare statuses using the pinned migration rules. For example, `review` becomes `in-review`, `done` requires a done plan and a backlog entry may have no plan. Require evidence for each conversion and report unsupported values. Compare direct edges and inherited gates before evaluating all original stories against the candidate registry in memory. Compare readiness, blocker IDs and chains using the existing evaluator. Comparing ready counts alone misses dropped edges. The baseline serves only this comparison. Normal checks always read current sources.

### Separate original evidence from current ownership

Build a schema 3 connection and retain registry schema 1 with validated optional BMAD 6 provenance for migrated links. Store the original source, exact key, registered file and source digests there. Set live source, status key and optional leaf from the verified BMAD 7 ticket. Bind provenance to the mapped ID and key. For migrated links verify both original marker ownership and current scoped ownership. Never accept an arbitrary alternate marker path. Ordinary links retain existing checks.

Rewriting an archived marker would invalidate its receipt. Keep all markers, hashes, active artifacts, archive paths and receipts unchanged. Verify closed receipts with completed task counts and the existing allowance for later main spec revisions. Recheck active task progress and use the same change through approval, dependency checks and close. A new input cannot regenerate it. Close writes only to the current plan. Preserve setup settings and reconcile an existing setup receipt with the verified target installation, reporting incompatible profiles or customization conflicts before publishing.

### Make publication restartable

Atomic rename protects one file at a time. Save the verified target identity, source hashes and original and intended contents of each managed file in the journal before the first replacement. Recheck paths, registry, ticket snapshots and change evidence at write boundaries. Replace the registry, any affected setup record and finally the connection. Skip files already at the target. Stop on any third version and retain recovery evidence. Verify the resulting project through the same status, link and dependency checks before clearing the pending state. Record completion so an immediate repeat for the same target is a read-only success. Never replay a completed migration over later work.

## Risks / Trade-offs

- The CLI lock cannot exclude external edits. Snapshot checks and conflict diagnostics protect newer content. Keep the BMAD backup until the final comparisons pass.
- A crash can leave a stale lock. Use the existing PID verification procedure before removing one. A pending journal still requires recovery after the lock is released.
- A ticket can retain its number in another initiative. Require a canonical local path and verify the converted tracking sources, ticket scope and exact key together.

## Migration Plan

1. Use a disposable project for development. Keep this repository on the separately installed 0.4.0 CLI and BMAD 6.12.4 through story 1.6.
2. In a target project, update the MadOpenSpec pin separately if needed. Preview and begin. Follow BMAD’s backup and approval procedure, preserving local skills, settings and original records for recovery. Keep OpenSpec changes and archives outside document rewrites.
3. Preview the actual target, resolve discrepancies and explicitly finish. Compare links, archive receipts, progress, statuses and targeted checks before resuming work.
4. If BMAD stops, use its backup to restore the original runtime, skills and documents, then abort after verification. If publication stops, retry finish against the unchanged target or restore BMAD 6 and abort. Recheck the restored connection against the baseline. Preserve conflicting files for inspection. Abort applies only to a pending migration.
