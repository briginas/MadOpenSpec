# Design

## Context

Story 1.1 isolated BMAD 6 behind a shared adapter. Its current export selects BMAD 6 globally and assumes one Markdown backlog and one YAML status file. A BMAD 7 initiative spans several indexes, epic files, optional story files and optional plans. The [7.2.1 ticket contract](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/docs/reference/ticket-tree.md) and [versioned reader](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmod-method/scripts/tickets.py) define how those records join. MadOpenSpec owns readiness and closure verification (AD-4).

## Goals / Non-Goals

Share one consistent view of a selected initiative across inspection commands. Keep version-specific discovery, identity and status interpretation inside the adapter. Preserve partial reports when evidence can be isolated. Exclude ticket mutations, new change creation for BMAD 7, setup, migration and external trackers. Keep this repository on its installed BMAD 6 toolchain.

## Decisions

### Select one initiative per connection

Select the adapter from the saved version or verified local installation on first use. Check the actual installed method, ticket interface and effective repository store before reading tickets. Keep the existing CLI pin, OpenSpec 2.1.1 root and schema checks. Do not retry failed BMAD 7 discovery as BMAD 6.

For a new connection, prefer an explicit project-relative `--initiative <path>`, then a valid configured active initiative, then a sole unambiguous local candidate. List candidates in stable order on ambiguity. Reject conflicting BMAD 6 flags, unsupported stores and paths that escape the real project root. Retain the saved source on subsequent calls. Revalidate under the existing write lock before atomically saving configuration. A version-specific configuration branch records the relative initiative and installation evidence without inventing a sprint file.

Keep `N.M` as the user-facing selector within one initiative. Compare the canonical project-relative initiative, epic ID and entry ID before accepting any link. Use the actual epic index as source and retain optional file paths as evidence. Titles and plan names can change. A number alone cannot prove ownership. Keep registry schema 1 for BMAD 6. For BMAD 7, verify the existing link's source and status key against the selected index and scoped identity, then verify the marker. Reject any conflicting or unprovable association. Leave registry creation and plan writes to story 1.3. Guard unsupported write commands before mutation.

### Read tickets through the pinned interface

Use the installed `_bmad/method/scripts/tickets.py` with the explicit project root and selected directory. Run only read commands, using an available compatible Python runtime with bytecode writes disabled. Validate exit status and JSON shape. Use `status` for the tree and `find` for source and plan paths where needed, caching resolutions within the invocation. This preserves BMAD's joins when file names collide. A candidate plan path returned by `find` does not prove a plan exists. Check membership, file presence and ownership, including the plan's ticket reference. Report missing runtime dependencies and malformed responses without installing anything.

Use one tracked read per invocation. Capture the effective configuration, version evidence, ticket directory membership and source bytes before querying the interface. Check physical paths before traversal and validate returned paths. Recheck membership, absent files, content and registry evidence before returning. Report `SOURCE_CHANGED` on drift. Preserve the extraction source path and SHA-256 for the initiative index and expose the other contributing paths and hashes for BMAD 7. Avoid a persistent cache or lock during inspection.

### Keep status and readiness separate

Add scoped identity and source details to BMAD 7 JSON rows, including the index, optional leaf, existing plan and raw plan status. Preserve schema 1 fields and expose ticket availability separately from BMAD 6 sprint input. Use the same rows for text and JSON. Show the selected initiative in text. Keep the distinction between an absent plan and an unreadable one.

| Ticket evidence | Workflow interpretation for an unlinked ticket |
| --- | --- |
| Bare entry or leaf without a plan | Show planned or backlog respectively, both unstarted |
| Draft or ready for development | Unstarted |
| In progress, blocked, in review or built | In progress, retain the exact plan status |
| Done | Complete if the evidence agrees |
| Dropped | Display the disposition, exclude from completion and flag for attention |
| Missing required evidence or inconsistent status | Diagnose the source and withhold readiness |

For linked tickets, apply the existing phase and task rules. Before connection, show available evidence and leave readiness unconfirmed. Keep BMAD 6 reports unchanged.

### Evaluate the reachable graph

Normalize sibling references to the owning epic, cross-epic references to their scoped ticket IDs, and whole-epic references to distinct epic nodes. Include inherited `gated_by` edges. Use the resolved pins for actual edges. A parent declaration alone cannot identify the intended member. Report unpinned or inconsistent declarations, dependency drift and unresolved sources. An authoritative empty array is known. Missing or malformed evidence cannot supply an empty array.

Traverse epic nodes through their members and inherited gates, retaining the epic's own completion check. Preserve direct story IDs in `dependsOn`, expose whole-epic gates separately and identify epic blockers by type and slug in chains. Reuse graph validation, deterministic traversal and receipt checks. Even a completed intermediate node can lead to unfinished work. A ready list from BMAD can accept review states. MadOpenSpec requires every reachable prerequisite to be done and linked closures to be verifiable, including complete task counts. Later main spec edits alone do not invalidate closure.

Return `blocked` for unfinished work, `invalid` for structural errors and `unknown` for unreliable evidence. Isolate errors to affected branches whenever the interface supplies independent evidence. If it rejects the entire tree, report the cause and withhold unverified results. Never reconstruct missing edges from prose or build order.

## Risks / Trade-offs

- Multiple interface calls add latency. Reuse each validated response within a command and test call counts on shared prerequisites.
- A newly created plan can change the answer during inspection. Exercise additions, removals and edits between snapshot and verification, including failed reads.
- A permissive test double could hide differences from 7.2.1. Compare fixtures against the tagged reader in an isolated project and keep regression tests offline.

## Migration Plan

Existing connections retain their original format. Test the new branch only in isolated projects with an existing BMAD 7 installation. To roll back a trial, restore the previous integration configuration or remove only the configuration created by that trial. Ticket data and existing links remain intact.
