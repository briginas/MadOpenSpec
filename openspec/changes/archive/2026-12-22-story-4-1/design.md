# Design

## Context

The [proposal](proposal.md) covers the consumer need. The current executable imports the workflow CLI at startup. Its project loaders can discover tickets, run Python and invoke OpenSpec. A flag parsed inside ordinary status would share that startup path. The [approved architecture](../../../_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md) places the trust boundary before Node starts.

## Goals / Non-Goals

Prove that the installed candidate can verify an empty selection or stable absence under concurrent edits. Treat all project names, bytes and version claims as untrusted. Trust the caller, OS, installation and local mount namespace. Exclude adversary-controlled mounts, virtual devices and privileged attackers. Authority lasts for one acquired directory in one invocation. A path cannot establish continuity with a previously opened directory.

No ticket enumeration beyond classifying the selected index, link resolution, closure, graph evaluation or persistent snapshots belong in 4.1. Inspection supplies information only. Approval and targeted dependency checks stay separate.

## Decisions

### Establish trust before dispatch (R28, R36)

Use a qualification launcher outside the target to model the caller contract. Verify absolute paths to the pinned Node runtime and installed entry, trusted working directory, private pipes and a minimal environment. Exclude shell evaluation, startup hooks, loader variables, search paths, caches and telemetry. Refuse an unsafe launch before starting Node. A failed launch is a transport failure, so the caller cannot expect a CLI report.

Build the candidate separately through the packaging scripts. Select inspection before loading the ordinary CLI module graph. Validate arguments before any project access. Keep the existing workflow route and its dependencies unchanged for other commands. Supply the helper from a trusted Mac build with its digest and executable mode bound to the candidate. Verify these before launch. A project setting cannot enable inspection or choose its executable.

### Use a single native process (R28–R31)

A separate process allows cancellation and isolates helper crashes. Keep JSON, TOML and YAML interpretation in trusted TypeScript. Send the root once, then bounded, length-delimited requests over private pipes for reads or listings by authorized role and relative components. Return typed errors, identities and bounded bytes or names. Check frame size before allocation and reject unknown, malformed, mismatched or incomplete replies. Close descriptors and reap the child on completion, failure, timeout or cancellation.

Follow the architecture's reader policy as a candidate for Mac qualification.

1. Acquire the absolute physical directory with `O_NOFOLLOW_ANY`. Pin its descriptor, volume and identity. Reject linked roots. Test real-directory replacement before acquisition separately from replacement after acquisition.
2. Reject traversal, absolute child paths, empty components, separators in IDs, NUL and noncanonical encodings. Map a saved OpenSpec root of `.` to the pinned handle. Restrict reads to live guards, saved configuration, compatibility evidence, registry metadata and the selected index. Ignore arbitrary references and redirects.
3. Start each lookup at the pinned root with one `openat` using `O_RESOLVE_BENEATH` and `O_NOFOLLOW_ANY`. Require `O_DIRECTORY` for directories and `O_UNIQUE` for files. Use read-only, close-on-exec, nonblocking and no-controlling-terminal flags as applicable. Never resume from a moved descendant or reopen a checked string.
4. Verify type, volume, identity, exact spelling and single-link regular files before consuming bytes. Reject case and normalization aliases, special files and volume crossings. Enumerate only through checked directory descriptors. Recheck identity and link count after reads. If testing cannot demonstrate the required protections, mark that configuration unsupported and stop.

### Verify selection from bytes (R27, R29–R32)

Mirror live guards in `src/upgrade-guard.ts` and configuration policy in `src/project.ts` using only the confined session. Check pending recovery, live BMAD 6 and conflicting setup evidence first. Preserve the existing recovery guidance. Ignore historical migration records. A missing config requires repeated absence checks, including registry and conflicting evidence, before any connection-specific pin checks. An access error never establishes absence.

For connected fixtures, test 0.7.1 as a candidate with config schema 3, registry schema 1 when present, Method 7.2.1 repository storage and the built-in local OpenSpec 2.1.1 spec-driven layout. Validate saved paths, receipts, manifests, store settings and overrides independently. Keep the inspection list separate from ordinary version checks. Reject duplicate keys, unsafe numeric IDs, YAML aliases and custom tags. Verify the selected index structure before classifying it as empty. A populated index cannot pass as empty. Keep the candidate restricted to the supported fixtures until 4.2 adds row interpretation.

Record descriptor identities, bytes or digests, membership and confirmed absence in memory. Repeat the observations through the same reader and check root binding without reading a replacement. Drift invalidates the affected evidence. In this story loss of the guards, session, selection or empty-index proof leaves no current rows.

### Publish a single bounded result (R27, R31, R32)

Use the [inspection contract](specs/workflow-status/spec.md) and the architecture's input and row types. Keep four reference payloads with expected exits. The partial example includes a scoped identity, a localized diagnostic and explicit unknowns. It tests the wire contract only in 4.1.

| Observation | Result | Exit |
| --- | --- | --- |
| Invalid arguments | Usage error before access | 2 |
| Fatal session or selection error, or damage without reliable rows | `unavailable` with no rows | 1 |
| Stable absence without conflict | `not-connected` | 0 |
| Verified empty index without diagnostics | `complete` | 0 |
| Local damage with surviving identities in the reference example | `partial` | 1 |

Apply the [agreed initial budgets](qualification.md#agreed-initial-budgets) once per project inspection. Establish one monotonic five-second deadline at command dispatch. Pass the deadline to the parser watchdog and reader and check it again after serialization. Charge all verification reads to the original budget. Reserve space to emit a controlled failure even when report output exceeds the budget. Buffer the response before emission. Map errors to stable codes and safe English messages. Keep raw helper errors, stack traces and external paths out of both streams. Never retry through status or use an earlier result.

## Risks / Trade-offs

- Platform flags may be absent or ineffective → require observed confinement with deterministic substitutions at open, enumeration and final verification. Header checks alone cannot qualify a Mac.
- Repeated reads cannot prove atomicity → report observed drift as `SOURCE_CHANGED` and enforce confinement independently on every access.
- Unchanged file hashes can hide attempted writes → audit attempted operations and compare content, types, names, link targets, modes and modification times. Discount only harness edits. Access times depend on host policy.
- Large or adversarial inputs may exhaust resources → measure and test file and aggregate bytes, listings, depth, parser expansion, graph work, output and elapsed time. Stop with `LIMIT_EXCEEDED` on exhaustion. Exercise future graph limits with synthetic budget tests.

## Migration Plan

Install the isolated candidate outside disposable roots. Record the tarball digest, helper provenance, tested host and fixture results. Keep normal builds disabled for inspection until the final Mac and Ubuntu checks and maintainer approval in 4.5. Discard a failed candidate without changing any project records. No migration or publication is required.

## Open Questions

- Which macOS releases, processors and local filesystems pass the reader tests? The maintainer records observed support and the signing and verification procedure before claiming compatibility.
- Before enabling inspection in story 4.5, revalidate the initial limits against populated initiatives, graph complexity, serialized response size and elapsed time with Dashboard.
- Which pins pass qualification? Start with 0.7.1 in isolated fixtures and require evidence before admitting any pin.
