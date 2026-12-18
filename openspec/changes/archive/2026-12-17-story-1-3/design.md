# Design

## Context

Story 1.2 provides a scoped reader and dependency checks. The CLI currently refuses BMAD 7 creation and closure. Those writers assume a single Markdown backlog and a sprint file. The [proposal](proposal.md) extends them to one connected BMAD 7.2.1 repository initiative while retaining the current OpenSpec 2.1.1 archive protocol.

## Goals / Non-Goals

Support tickets with an existing plan, a story file alone or an index entry alone when the evidence is sufficient. Preserve manual work and make retries safe. Keep all implementation tasks in OpenSpec. Exclude installation, migration, changes to dependency policy, external trackers and cross-repository writes.

## Decisions

### Resolve identity before deciding whether to reuse a change

Under the project write lock, load the saved connection and resolve the selected ticket with the existing snapshot and versioned reader. Use the owning epic's `tickets.toml` for `story.source` and the registry source. Keep schema 1 and its `N.M` key, `story-N-M` change ID and canonical input hash. Use the reader's `<initiative>#N.M` status key. Check these values and the marker before reuse. Titles and plan names can change and cannot establish ownership.

For BMAD 7, derive the optional leaf from the entry and include it as a source reference when present. Keep the BMAD 6 `--story-file` completion option separate and reject it for BMAD 7. Validate cited requirements in their actual source documents, including ticket-specific identifiers. The agent checks semantic coverage and resolves missing criteria with the user. A ticket's epic alone cannot establish its scope.

Share input validation, rendering and the creating-to-active transition. Check scoped ownership even on the fast path for identical input. Preserve verified files, reject conflicts and refuse to reopen completed work. Validate references and ticket evidence before writes. The snapshot includes the registry, so account for the CLI's own phase transitions while continuing to detect external changes.

### Keep approval and readiness independent

Update the distributed skills to use the selected initiative, index, optional leaf and current plan. Preparation can proceed with blocked dependencies. Apply requires approval of the current outcome and a fresh successful targeted check on every start or resume. The BMAD ready list can include review states. Use MadOpenSpec's existing prerequisite policy and the exact linked change ID. Leave the ticket tree untouched until close.

### Separate plan updates from archive ownership

Keep preflight, archive verification, receipts and registry transitions in the shared close workflow. Add version-specific identity, pending-state and completion operations. Resolve and validate the plan destination before archive, including its physical parent, ownership and absence or existing bytes. Check again before writing. Reject ambiguous, unsafe or unparseable targets. Keep the selected ticket snapshot across archive so edits during archive surface as conflicts.

The [ticket contract](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/docs/reference/ticket-tree.md) allows a plan containing only frontmatter. Use the pinned reader's resolved path, including the candidate for a missing plan. Create the minimal plan exclusively with the entry's local `ticket` and `status: done` after persisting the receipt. Verify the format with the pinned reader. For an existing plan, replace only the status scalar, retaining comments, block metadata, body, encoding and line endings. The [7.2.1 mark command](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmod-method/scripts/tickets.py#L2932-L2968) also clears block fields, so using it directly on existing plans could lose data. Stage the replacement in the same directory and recheck the original before rename. Read back the ticket through the adapter before persisting closure.

### Recover according to durable evidence

| Phase | Safe action |
| --- | --- |
| `active` | Verify ownership, artifacts, all tasks and strict validation. Record the existing archive intent before invoking OpenSpec. |
| `archiving` or `recovery-required` after an interruption | Stop for investigation. An archive directory alone cannot prove synchronization. |
| `archived` | Recheck the archive path, marker, hashes, main specs, task counts and current ticket identity. Complete only a pending write. If the plan already says `done`, verify it and finish the registry update. |
| `closed` | Verify the archive and ticket without writing. Allow subsequent changes to main specs. |

## Risks / Trade-offs

- A concurrent editor can bypass the project lock. Recheck paths, membership and bytes at write boundaries and report conflicts. After a confirmed archive, retain the receipt so a retry can preserve the latest valid plan.
- A fixture can miss differences in plan naming or parsing. Test against the tagged reader in an isolated project as well as deterministic offline fixtures.
- A second writer implementation could diverge from BMAD 6 recovery. Exercise both branches through the shared close workflow and count archive and plan writes in failure tests.

## Migration Plan

Existing projects keep their configuration and links. Exercise the development CLI in disposable projects only. If a trial fails, preserve pending receipts for recovery and discard the isolated project after inspection. This repository stays on the separately installed 0.4.0 CLI and BMAD 6.12.4.
