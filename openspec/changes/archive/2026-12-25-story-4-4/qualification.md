# Story 4.4 qualification evidence

## Installed candidate

The [qualification harness](../../../scripts/inspection/README.md) installed the private 0.7.1 candidate offline in a separate consumer directory. The host ran macOS 27.2.1 (26B131), Darwin 27.2.0, arm64, local APFS, Node 26.3.0 and npm 11.16.0. The installed reader matched the pinned digest, had mode 0755 and passed strict verification of its ad hoc signature.

| Artifact | SHA-256 |
| --- | --- |
| Candidate tarball | `8e01a77be245121d99c683e56bf2de0f885ceb53d400e96bfce1e31a121b809d` |
| Native reader | `48e90785cb6521190352d86e822104eb58cd5703f560538121e522d48204b10d` |

## Report checks

- All 51 installed inspection runs matched the expected exits and JSON outcomes. Stderr was empty and before/after manifests matched. The longest observed run took 519 ms. All eight [reference examples](../../../test/fixtures/inspection/examples.json) matched.
- Native and migrated closures survived later main spec edits. A legacy closed archive without deltas verified. The same exception was refused for pending completion. Verified pending archives before and after the plan write remained open with attention, completed counts, a partial report and exit 1.
- A changed pending main spec invalidated closure. A conflicting original marker invalidated ownership. Incorrect task counts yielded null tasks and unknown closure. The harness also replaced archive directories, nested listings, ancillary files, checklists, deltas and pending main files on each pass. No external sentinel content appeared. Manifests matched after accounting for the harness substitutions.
- A separate isolated copy of the saved selection, tickets and OpenSpec tree returned 15 stories, 13 confirmed closures and no issues in 261 ms, with exit 0 and empty stderr. Replaying the installed collector with request counting produced the identical report in 472 protocol requests including acquisition and release. Tests also exercised the 1,024-request boundary and exhaustion.

## File Activity

Xcode Instruments recorded the installed Node entry and separate native reader replays for a pending archive and the same scenario with an external symlink replacing its delta. The audit used FsSyscall paths, BSD kdebug arguments, syscall names and the ordered reader requests.

- Each Node trace showed one spawn, no target project paths and 240 distinct JavaScript paths within the consumer installation.
- The pending replay used 70 requests with 48 read-only file and 20 directory lookups. The archived delta and current main file each opened successfully twice.
- The substituted replay used 68 requests with 46 read-only file and 20 directory lookups. Both delta attempts returned errno 62. The collector issued no request for the corresponding main file. The external sentinel path was absent from both traces.
- The reader wrote only to descriptor 1 and spawned no processes. The read/write open in each trace matched the tracing device at the same timestamp. No attempted project writes, execution of target code or recovery operations were observed.

These observations apply to the tested host and scenarios. Rechecks detect observed changes without guaranteeing an atomic snapshot. Readiness evaluation and public enablement remain outside story 4.4.

## Regression checks

Type checking, build, 206 main tests, 11 smoke tests and strict validation of all nine OpenSpec items passed. There is no separate lint script. Trusted reference copies preserved ordinary status, discovery and version refusal. The normal build continued to reject inspection.
