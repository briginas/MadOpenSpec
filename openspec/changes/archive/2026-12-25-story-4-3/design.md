# Design

## Context

The [proposal](proposal.md) extends the isolated macOS candidate. Currently `selection.ts` treats registry parsing as a selection check, `tickets.ts` verifies sources before resolving declarations, and the reader cannot list changes. The version 1 report already reserves all necessary fields. Ordinary status can discover another initiative and start project tools, so it is safe only as a reference on trusted copies.

## Goals / Non-Goals

Bind progress to one indexed ticket and keep each conclusion traceable to current evidence. Preserve the existing reader boundary, report shape and budgets. Inspection never writes, repairs, resumes creation, grants approval or changes a project pin. Archive ownership is in scope. Receipt validation, positive closure decisions and graph traversal belong to later stories.

## Decisions

### Separate selection from registry integrity (C2, R35)

Keep the fatal checks for a lost connection with a registry, an explicitly unsupported registry version, invalid saved configuration, session failure or a changed selection. An unreadable or malformed registry in an otherwise supported selection cannot supply any ownership facts. Treat this as a shared evidence failure so identifiable rows survive. Use `INVALID_REGISTRY` for corrupt structure and preserve applicable reader diagnostics. Emit `partial` with exit 1 when rows survive, otherwise `unavailable` with exit 1. Preserve stable, empty, claim-free selection and disconnection behavior.

Use bounded, duplicate-key rejecting JSON decoding and schema 1 structural rules from `src/state.ts`. Check individual, structurally valid claims against ticket and marker evidence separately. A mismatch on one claim has a narrower scope than a corrupt registry. Report IDs found only in the registry at report level. Never construct a ticket from a claim.

### Collect only expected change evidence (C2, C3)

Bind the new native read roles to the validated OpenSpec root, including a nested root. List only `openspec/changes` and its `archive` directory. Match canonical active and dated archive names using the rules in `src/workflow-links.ts`. Construct relative paths from the verified root, canonical ticket ID and checked directory entries. Registry paths serve as comparison values. Following them directly would let a project choose arbitrary read targets.

Allow only link markers in matching locations and the active checklist and metadata needed to verify the built-in layout. Keep root binding, lookup checks, session limits and the worker deadline intact. Collect a candidate checklist only after preliminary ownership checks. Withhold its results until final verification. Preserve all recovery evidence even when a pending operation has no usable marker.

### Resolve ownership from independent facts (R34, R35)

Use the [ownership scenarios](specs/project-integration/spec.md) with the following checks.

1. Match the indexed epic and entry, source index, `<initiative>#N.M`, confirmed leaf path or confirmed absence, and `story-N-M`. Retain leaf uncertainty separately from a null wire value. A title change or plan-only failure cannot transfer ownership.
2. Require one location consistent with the phase and recorded archive path. Compare the schema 1 marker's story, change, source and input hash. Reject competing locations. Expose a verified archive path independently of any receipt verdict.
3. For migrated records also require a matching connection anchor over the canonical ownership fields, a unique matching indexed story `v6_key`, and the original source in the marker. Verify the stored original evidence without opening historical paths. Native entries in the same project use their current source.
4. Only a verified lack of registry entry, migration claim and matching names in both listings permits `unlinked`. Missing or disputed evidence yields `unknown`, null change fields and null counts. Use scoped diagnostics such as `CHANGE_CONFLICT` and `UNLINKED_CHANGE`. Never classify an unresolved link by raw BMAD status alone.

### Count tasks independently of graph evaluation (R34, C3)

Decode verified active Markdown as UTF-8 content. The ticket front matter parser would reject ordinary checklists. Use the installed OpenSpec 2.1.1 content counter in the bounded worker, following the parser used by `src/openspec.ts`. Avoid importing the process launcher or resolving modules through the inspected project. Check integer bounds and derive remaining tasks by subtraction.

Apply the [lifecycle scenarios](specs/workflow-status/spec.md) using the pure rules in `src/status-summary.ts` and `src/bmad7.ts` as parity references. Pass only lifecycle evidence to that decision. Attach declaration diagnostics separately. Preserve counts even when a plan is uncertain. Distinguish null counts for missing or unsafe evidence from zero counts with `EMPTY_TASKS`. Neither permits a checklist-based completion claim.

A verified creation in progress yields `attention` and `CREATE_INCOMPLETE`. A consistent active ticket stays open even with all tasks checked. A conflicting BMAD `done` yields `attention`, `INCONSISTENT_COMPLETION` and unknown closure. Keep unassessed closure and readiness unknown. An unlinked `done` workflow state is independent of the closure check in 4.4.

### Recheck before emitting rows (C2, R35)

Collect ticket and workflow observations before the final verification pass. Reuse the confined session and shared budgets. Recheck identities, digests, sorted membership, failures and absence. Recompute from surviving facts without combining observations from different versions. Keep the final guard and selection checks fatal.

| Changed evidence | Conclusions to discard |
| --- | --- |
| Registry, including late creation | All ownership results and derived progress |
| Listing | Every ownership result relying on the changed membership or directory identity |
| Ticket identity or marker | Affected link and derived progress |
| Checklist | Counts and lifecycle conclusions that used them |
| Plan alone | Status and conclusions requiring that status |

Attach `SOURCE_CHANGED` to the report and surviving affected rows. Preserve verified ticket identity, declarations and independent progress wherever possible.

## Risks / Trade-offs

- A wider native read policy increases exposure to path substitution. Repeat installed lookup, enumeration and verification tests for the new roles.
- Rechecks detect observed drift but cannot provide an atomic snapshot. Test same-byte replacements and new entries at deterministic barriers.
- Two passes consume the same request and byte budgets. Share listings per invocation and fail with `LIMIT_EXCEEDED` on exhaustion.
- Passive interpretation can drift from pinned tools. Compare with trusted reference copies and hand-checked damaged fixtures.

## Migration Plan

Build and exercise an isolated candidate following the [qualification guide](../../../scripts/inspection/README.md). Record the host, package and reader digests and observed results. Discard a failed candidate. No project migration, publication or change to the normal build is required.
