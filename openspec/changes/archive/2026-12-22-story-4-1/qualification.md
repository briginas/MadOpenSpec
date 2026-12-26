# Story 4.1 qualification evidence

## Scope

The isolated 0.7.1 candidate was tested on macOS 27.2.1 (26B131), Darwin
27.2.0, arm64, local APFS, Node 26.3.0 and npm 11.16.0. Other configurations
remain unqualified. The normal distribution still rejects the inspection
command. Enabling inspection requires story 4.5.

| Artifact | SHA-256 |
| --- | --- |
| Original audited tarball | `27d01e2a86999ddfa7e96c8798bcf7847a91b60ea64fc76fa465137ebff464ce` |
| Candidate with shared deadline | `d1efa069004aa3f1e62aad62eb4c7aa8316e158e5bd22a6c6f3d6ac5e917e9a0` |
| Installed reader in both builds | `08f91e65e84aeab1a1193b1649a45ea6872188453a882e7052703677a4ee7bb3` |

The maintainer selected local ad hoc signing, strict codesign verification,
digest comparison and mode 0755 for the trial only. Each rebuild requires
fresh evidence. See [the qualification procedure](../../../scripts/inspection/README.md).

## Original qualification results

- The isolated installation passed 28 CLI fixture runs. The observed median
  was 112 ms and the maximum was 311 ms across this mix of success and failure
  cases. These synthetic fixtures do not establish Dashboard performance.
- Empty and disconnected results matched the reference objects with exit 0.
  Malformed configuration matched the unavailable example with exit 1.
  Invalid syntax exited 2. A populated index failed closed. Partial remains
  a reference payload for story 4.2.
- Missing, altered and non-executable readers failed. A simulated host
  mismatch returned unsupported. Denied root access, a surviving registry,
  live legacy evidence, pending migration, unknown pins and incompatible
  metadata produced diagnostics without current rows.
- Root, parent and leaf substitutions before lookup and recheck, aliases,
  hard links, FIFO, socket and dangling links failed without returning the
  sentinel. Moving a bound directory at either listing checkpoint returned
  SOURCE_CHANGED. Replacing a physical directory before acquisition selected
  the new object. A disposable HFS+ volume mounted beneath the APFS fixture
  returned UNSAFE_PATH and was ejected.
- Xcode Instruments File Activity targeted Node and the installed reader in
  separate recordings for complete, disconnected, unsafe and malformed inputs.
  Native requests were replayed, including an interrupted stream. The Node
  traces each showed one spawn, JavaScript from the installed dependencies and
  no fixture opens. The reader traces showed no spawn and writes only to stdout.
  The successful replay included 28 confined file opens and four directory
  lookups with read-only flags. The only observed read/write open was the
  tracing device. No project write attempt or external sentinel read was seen.
  These observations cover the recorded fixtures and cannot prove atomicity.
- Separate live tests paused the verified helper before cancellation or crash.
  Both ended with READER_UNAVAILABLE, exit 1, empty stderr, no surviving child
  and unchanged manifests. The normal and candidate CLIs agreed on discovery,
  schema 1 status and version refusal on trusted copies.
- Type checking and the normal build passed. All 177 tests and 11 smoke tests
  passed. The project defines no separate lint command.

## Agreed initial budgets

Dashboard accepted the initial limits for story 4.1. Each project inspection
starts with a fresh budget. First reads and verification reads share the same
counters and deadline. Exceeding any budget yields a single `unavailable`
response with `LIMIT_EXCEEDED`, exit 1 and no current rows. No fallback, retry
or truncated success is allowed.

| Resource | Limit |
| --- | --- |
| File size | 1 MiB |
| Cumulative reads including verification | 16 MiB |
| Directory entries | 4,096 |
| Depth | 32 |
| Parsed nodes | 100,000 |
| Graph operations | 100,000 |
| UTF-8 output including the final newline | 4 MiB |
| Hard deadline from inspection dispatch | 5 seconds |

## Verification after the deadline change

The updated candidate passed 31 installed CLI fixture runs on the same host.
The median was 144 ms and the maximum was 365 ms in that set. Eight 1 MiB
inputs read twice reached exactly 16 MiB and passed. Adding the 32-byte
registry pushed the verification pass over budget. Removing it and starting
a fresh inspection succeeded. The directory, substitution, cancellation,
protocol and trusted workflow comparisons also passed. The native reader
digest was unchanged. The system traces above refer to the original build.

A separate run paused the installed reader during an inspection. The deadline
terminated the reader and returned `LIMIT_EXCEEDED`. Total wall time from
launching Node to process exit was 5.077 seconds, including startup and cleanup.
The five-second cutoff governs inspection work and eligibility to emit success.
A deterministic clock test rejects success at the cutoff and verifies that the
next invocation receives a new budget. The output test counts encoded bytes.
Graph work is covered by a synthetic counter in this story.

Type checking, the normal build, all 179 tests, all 11 smoke tests and strict
validation of all nine OpenSpec items passed for the updated source.

## Required before enablement in story 4.5

Revalidate populated initiatives, graph complexity, serialized response size
and elapsed time on representative Dashboard workspaces. Include verification
reads in the measurements. Repeat exhaustion and safety tests on the final
installed package. Keep inspection disabled until qualification and maintainer
approval are complete.
