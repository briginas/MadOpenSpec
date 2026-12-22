---
id: 1
type: story
title: "Inspect the saved connection safely on macOS"
parent: epic-safe-initiative-inspection
covers: [R27, R28, R29, R30, R31, R32, R36]
invariants: [C1, C2]
context: [_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, openspec/specs/project-integration/spec.md, openspec/specs/cli-distribution/spec.md, openspec/specs/workflow-status/spec.md]
after: []
refined: true
hitl: true
risk: high
---

# Inspect the saved connection safely on macOS

## Description

A trusted client can distinguish an absent connection, an empty selected index and a failed inspection using the packaged native reader. The maintainer verifies the Mac build and agrees initial resource limits with the Dashboard team.

## Requirements

- **R27** — WHEN invoked correctly, inspect shall emit one UTF-8 JSON object with kind `initiative-inspection` and schemaVersion 1.
- **R27** — WHEN a connection exists, inspect shall use only the saved local initiative.
- **R27** — IF a connected project falls outside the tested compatibility list, THEN inspect shall reject the selection before reporting tickets.
- **R28** — The trusted launcher shall start only the pinned runtime and installed package outside the project.
- **R28** — The CLI shall use the packaged native macOS reader without external Python or project tools.
- **R29** — The reader shall confine every lookup to the directory acquired at session start.
- **R29** — IF a path violates the reader policy, THEN the reader shall reject it before consuming its contents.
- **R30** — The inspection process shall preserve project contents, directory membership, links, modes and modification times on every outcome.
- **R31** — IF inspection fails, THEN the CLI shall report a controlled English diagnostic without discovery or ordinary status.
- **R31** — IF the reader fails or exceeds a resource limit, THEN inspect shall return `unavailable` without retrying through another reader.
- **R32** — WHEN the selected index is verified empty without diagnostics, inspect shall return `complete` with exit 0.
- **R32** — IF repeated checks confirm an absent connection without conflicting evidence, THEN inspect shall return `not-connected` with exit 0.
- **R32** — IF selection or session integrity fails, THEN inspect shall return `unavailable` with exit 1 and no current rows.
- **R32** — IF arguments are invalid, THEN the CLI shall exit 2 before inspecting the project.
- **R36** — Existing commands shall retain their version checks, output contracts and exit codes.

## Invariants & Boundaries

C1 — Compatibility, C2 — Integrity. Keep the candidate package isolated until the final qualification in 4.5.

## Verification

| Requirement | Input | Expected result | Check |
| --- | --- | --- | --- |
| R27, R32 | Four reference payloads | Required fields match the design. Complete and not-connected exit 0. Partial and unavailable exit 1. | Compare JSON and exit pairs. Exercise partial with real rows in 4.2. |
| R27, R32 | Empty index, absent config with discoverable tickets, absent config with registry | Respectively complete, not-connected and unavailable. No candidate substitution. | Inspect isolated roots. |
| R27, R32 | Candidate pin with external Method store, redirected OpenSpec schema or contradictory setup receipt | Each incompatible combination yields unavailable without rows or fallback. | Vary one field at a time against the candidate fixture defined in the design. |
| R31, R32 | Malformed config, unknown pin, live BMAD 6, pending migration, denied root, changing selection | Unavailable with the corresponding issue. Unlisted pins report VERSION_MISMATCH. Historical migration files alone cause no refusal. | Compare diagnostics and rows. |
| R28, R29, R30 | Project startup hooks, scripts and shims, link swaps at root, parent and leaf, aliases, special files | Only the trusted reader launches. No external content is consumed or disclosed. No project write is attempted. | Audit processes, module origins and file operations. Compare manifests excluding harness edits. |
| R29, R31 | Missing helper, unsupported Mac, invalid frame, crash, cancellation or exhausted budget | No weaker retry or truncated success. Cancellation terminates the reader. Handled session failures return unavailable. | Observe child lifetime and separate stdout from stderr. |
| R32, R36 | Relative root or missing required arguments, then ordinary status on a trusted copy | Syntax error before reads. Existing status still supports discovery and schema 1. | Compare exit codes and file access. |

Verify: Run the packaged command on empty, disconnected and unsafe fixtures. Compare the four JSON examples and audit process and file activity.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md, Requirements and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, AD-11, AD-12 and AD-14, Rollout and risks
- specification — openspec/specs/project-integration/spec.md, Guard an unfinished migration
- specification — openspec/specs/cli-distribution/spec.md, Public CLI installation
- specification — openspec/specs/workflow-status/spec.md, Document availability before connection

## Notes

- Risk is high because startup or path substitution can cross the trust boundary. Repeat the directory move test during enumeration and final verification.
- Open question: Which macOS releases, processors and local filesystems enforce all required protections? The maintainer records observed support and the signing and verification method before claiming compatibility.
- Open question: Which limits fit representative Dashboard workspaces? The maintainer and consumer measure file and aggregate bytes, listings, depth, parser expansion, graph work, output and elapsed time. Recheck in 4.5.
- Tie the packaged reader to its digest and executable mode. Run from a trusted directory with absolute paths and an allowlisted environment. Reject unsafe launch conditions before starting Node.
- Filesystem-managed access times depend on host policy. Audit attempted writes even when final contents match.
