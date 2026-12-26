# Design

## Context

The [proposal](proposal.md) extends the isolated macOS candidate from story 4.1. Today `selection.ts` rejects populated indexes, `reader.c` ends the session on any failed read except absence, and `report.ts` builds empty rows from an initiative path. Ordinary status imports project tools and can discover another initiative. Using that path for inspection would violate the saved selection and execution boundaries.

## Goals / Non-Goals

Build the [ticket rows](specs/workflow-status/spec.md) and [prerequisite lists](specs/story-dependencies/spec.md) from verified data in one invocation. Keep evidence for each field so a later check can invalidate just the conclusions that used it. No workflow writes, cross-run cache, Python execution, discovery, approval or readiness decision belongs in inspection.

## Decisions

### Collect only selected evidence (C2, R27)

Keep the existing guards, configuration checks and empty-index path. For a populated index, bind collection to the saved initiative. Derive allowable paths from its validated name, indexed epic slugs and checked directory entries. Limit new reader roles to matching container metadata, epic ticket indexes, required directory listings and candidate Markdown leaves and plans. Reject path components before lookup. Ignore links in document bodies and never scan a second initiative. Parse TOML and delimited YAML front matter in the bounded worker with the existing strict key, scalar, depth and expansion checks.

Distinguish a refused or unreadable local source from a failed session in the private protocol. A local error carries no bytes and allows continued verification only while the root and confinement remain intact. Never resume a failed session. Preserve fatal handling for lost root binding, guard or selection failure, invalid frames, cancellation, deadline and resource exhaustion. Check the existing 256-request loop against both passes and return a controlled limit error before exhausting the protocol. Charge all observations and graph operations to the [shared budgets](../../../scripts/inspection/README.md#initial-budgets-accepted-by-dashboard).

### Build identities before matching files (R27, R33)

Use the initiative path, numeric epic ID, matching slug and positive entry ID as a compound key. Validate safe integers before formatting IDs as strings. Group conflicting IDs and slugs before emitting rows. Skip ambiguous identities and keep independent entries. Derive membership from these keys and sort numerically by both ID components. A confirmed missing epic folder leaves an indexed epic with a null status and empty membership. A denied listing cannot establish absence.

Match a leaf by its metadata within the epic. Resolve a plan's `ticket` by local entry ID or matching leaf stem. A filename alone cannot prove ownership. Keep a verified index title when no leaf title supersedes it. Preserve raw valid plan values and paths independently. Only a verified absence permits `planned` or `backlog`. If a candidate cannot be read and its target cannot be narrowed, withhold plan conclusions for all plausible owners in that epic. Preserve their indexed identities and other independent evidence. Avoid guessing a target from the filename or suppressing a separate epic.

### Compare resolved declarations (R34, R35)

Build scoped lookup tables for sibling IDs, filenames and stems, cross-epic N.M references and whole-epic slugs. Follow pinned Method 7.2.1 resolution on trusted fixtures, including the distinction between an integer sibling ID and a quoted string. Resolve the entry and leaf separately and compare canonical targets independent of spelling and order. Report duplicates within one declaration separately from equivalent declarations across two sources.

Merge the enclosing epic's structured gates with direct targets, retaining each target once. Partition story IDs into `dependsOn` and epic slugs into `epicGates`. The top-level epic ordering metadata and narrative mentions supply no edges. Keep `[]` for verified absence. A conflict, unsupported form or uncertain source yields a scoped issue and null for each list it could affect. Keep a separately provable list. Defer traversal, blocker chains and closure checks.

### Recheck before deriving the report (C2, R32, R35)

Record identity, content digest, sorted listing membership, stable absence or local failure for each observation. Track which fields and resolved references consume each observation. Recheck through the same pinned reader, including listings that prove no additional plan exists. A changed identity counts even with identical bytes. On drift, discard dependent facts and attach `SOURCE_CHANGED` to affected consumers. Rebuild membership from surviving identities. No second read may silently replace the first result.

| Verified evidence | Availability | Exit |
| --- | --- | --- |
| Stable selection without issues, including a valid empty index | `complete` | 0 |
| Stable absence under the existing disconnection rules | `not-connected` | 0 |
| Local diagnostics with at least one reliable story identity | `partial` | 1 |
| Fatal failure or damage with no reliable story identity | `unavailable`, no rows | 1 |

Return one bounded object with controlled English issues at report and affected row level. Use safe relative paths and story IDs when verified. The candidate must leave unassessed link, lifecycle, closure and readiness states `unknown`, change evidence and counts null, and blockers empty. The illustrative partial fixture from 4.1 shows `ready` and `unlinked`. Align the live fixture with the evidence available in 4.2. Neither a known empty list nor a valid plan establishes those conclusions.

## Risks / Trade-offs

- A damaged source can obscure several possible owners. Track the smallest provable scope and test unaffected rows in another epic.
- Passive parsing can diverge from Method. Compare trusted copies with the pinned resolver and use hand-checked expectations for damaged fixtures. Never run project tools on adversarial inputs.
- Rechecks detect observed changes without guaranteeing atomicity. Exercise deterministic substitutions on both passes and audit the installed reader after changing its permissions or protocol.

## Migration Plan

Build and install an isolated candidate outside disposable roots. Record the rebuilt helper and tarball digests, host, tests and limits. Discard a failed candidate without altering project records. Normal builds remain unchanged until the separate enablement decision in 4.5.
