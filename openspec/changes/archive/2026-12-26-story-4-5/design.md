# Design

## Context

The [inspection candidate](../../../scripts/inspection/README.md) already verifies the saved selection, ticket sources, declarations, links and closure. In `tickets.ts`, the collector uses provisional identities to choose reads, rechecks observations and rebuilds the rows. It leaves readiness unknown. The [4.4 qualification results](../archive/2026-12-25-story-4-4/qualification.md) cover one Mac and an earlier package.

## Goals / Non-Goals

Compute readiness from the same verified data that supplies the report. Explain each failure without making a second project read outside the reader session. Keep ordinary workflow commands, the targeted implementation check and human approval independent. Do not add a persistent graph, client application, fallback reader or migration.

## Decisions

### Preserve evidence before evaluating the graph

Use the final projection in `scripts/inspection/tickets.ts` after source verification and closure calculation. Extend `declarations.ts` to retain internal evidence for each verified edge, target lookup, gate and diagnostic. A public null list alone cannot distinguish a proven missing target from an unreadable index. Keep independently proven edges when another reference fails. Never follow a disputed edge. Preserve known empty arrays.

Build story nodes by ID and epic nodes by slug within the saved selection. Epic nodes depend on their indexed members and their own declared prerequisites, including when there are no members. Resolve inherited requirements for each story. Require verified membership and epic status before treating a gate as satisfied. A missing folder, duplicate identity or damaged index cannot prove an empty completed epic. Keep the public declaration lists unexpanded.

Use the existing workflow policies and pinned Method resolver as references on trusted copies only. Calling the ordinary resolver during inspection would introduce project execution and additional filesystem access.

### Compute structural errors and shortest paths separately

Find cycles over verified edges with a bounded iterative traversal. Retain a closed witness for each cyclic component, including cycles through gates. Distinguish self-reference, provable absence and uncertainty. Use controlled English diagnostics with safe paths, IDs and chains. Preserve original source issues and append graph diagnostics after workflow calculation.

For each selected story, traverse breadth first with a visited set and predecessor map. Use stable numeric story order and stable slug order to break equal-length ties. Materialize a chain only for a reported finding. Depth-first discovery can select a longer path. Never count the starting story as its own blocker. Continue past closed and open nodes alike. Inspect all branches before choosing the strongest result.

| Strongest reachable evidence | Result |
| --- | --- |
| Proven missing target, self-reference or cycle | `invalid` |
| Uncertain required evidence, disputed declarations or an interrupted selected operation | `unknown` |
| Verified open prerequisite or unfinished required epic | `blocked` |
| Consistent selected evidence and all requirements satisfied | `ready` |

Read closure separately from workflow and diagnostic severity. A verified pending archive is open and blocks dependents even though `BMAD_UPDATE_PENDING` makes the overall report partial. An unverifiable archive cannot prove that blocker. A graph issue cannot erase task counts. A known blocker alone permits a complete report.

### Rebuild once per refresh

Derive all results from the rechecked in-memory observations. Propagate source issues to every affected consumer along verified paths, including completed intermediates. If a changed source removes an identity or edge, invalidate the dependent lookup using its source provenance. Do not reconstruct a missing target from stale rows. Deduplicate scoped issues without dropping distinct chains. Keep independent branches usable.

Finish the existing selection and guard checks before emitting rows. Session loss or a failed selection check discards the whole result. Local damage permits partial results only with surviving story identities. A retry starts a new session with fresh budgets. Rechecking detects observed drift but cannot promise an atomic snapshot.

### Qualify one package

Keep early isolated dispatch and the native reader in the candidate. Verify its digest, mode, signature, build origin and host restrictions. Run installed checks with private streams and an external trusted launcher. Use the same tarball digest for macOS and Ubuntu. Refuse an unsupported host before invoking the helper. Compare with ordinary workflows only on separate trusted copies.

Start with project pin `0.7.1`, connection schema 3, registry schema 1 when present, Method 7.2.1 repository storage and local OpenSpec 2.1.1 with the built-in spec-driven layout. Record exact parity results before admitting any combination. A successful build or an ad hoc signature alone cannot establish support.

## Risks / Trade-offs

- Large graphs can exhaust memory before serialization. Charge edge visits, queue work and chain construction against the shared 100,000-operation allowance. Bound accumulated output during construction and check final UTF-8 bytes including the newline. Retain the five-second deadline, 4 MiB output and existing reader and parser limits. Refuse over-budget results without truncation.
- A changed registry affects all ownership conclusions. A replaced marker affects only its consumers. Exercise both cases with controlled changes and a stable retry.
- Launch failures and malformed output can look like an empty initiative. Exercise a strict client decoder against the packaged examples and preserve earlier data only as visibly stale for that project.

## Migration Plan

Keep the normal build disabled for inspection until the installed evidence passes and the maintainer approves the exact matrix after consumer review. Record the decision with the tested digests. Enable only approved configurations using the verified artifact. Requalify any changed package before use. If evidence is incomplete or a check fails, keep inspection disabled and record the gap. Roll back by withdrawing the candidate or restoring a qualified package. No project data changes or publication are required.

## Open Questions

Which Mac configurations, build provenance, measured limits and project pins pass the installed checks? The maintainer reviews the results with the consumer before enablement. Approval to implement this plan does not settle those decisions.
