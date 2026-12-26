# Story 4.5 qualification evidence

## Decision

On 2026-12-26 the maintainer confirmed agreement with the Dashboard consumer and approved a local trial. Approval covers the exact private tarball and reader digests below, the recorded local build provenance including ad hoc signing, and all measured limits in this report. Use only the tested Mac, OS build, architecture, Node runtime and local APFS. The only approved project pin is `0.7.1` with connection schema 3, registry schema 1 when present, Method 7.2.1 repository storage and local OpenSpec 2.1.1 with the built-in spec-driven layout.

The regular package still excludes inspection. Other hosts, project pins and rebuilt packages remain outside this approval. Repeat qualification and review before changing the approved combination. The trial does not publish a release or deploy Dashboard.

### Local activation

The approved archive was installed offline with lifecycle scripts disabled under `~/Library/Application Support/MadOpenSpec/inspection/41cb6cd3e11dcfea/` outside the inspected projects. The archive and reader hashes, strict signature verification, reader mode and single link passed. All 4,206 installed tree entries compared against the qualification installation matched, including file contents, modes and link targets. The comparison excluded npm's installation-specific hidden lockfile.

The local `pins.json` supplies the physical Node executable, entry and working directory to the packaged `launch.js` as described in the [client guide](../../../docs/usage.md#external-inspection). Keep these pins on this Mac. Withdraw the configuration to end the trial. The local approval applies only to this installation and leaves the packaged qualification instructions intact.

Before and after activating the pins, the launcher and decoder verified the active fixture's `1.2 → 1.1` chain and the workspace copy's 15 stories, 14 closures and ready 4.5. Both returned complete with exit 0. Missing and unlisted (`0.7.2`) project pins returned `VERSION_MISMATCH`, exit 1 and no rows. Configuration bytes were unchanged and stderr was empty. The launcher rejected an overlapping working directory. An offline Ubuntu replay with the installation mounted read-only confirmed `UNSUPPORTED_PLATFORM`, exit 1 and no rows.

## Candidate

The local build used the working tree based on `83796e3ceebed725dc2f662da200deafb82b9ea0`, including uncommitted inspection work. The commit alone cannot reproduce the candidate. The Mac ran macOS 27.2.1 (26B131), Darwin 27.2.0, arm64, local APFS, Xcode 27.2 (27B52), Node 26.3.0 and npm 11.16.0. The ordinary BMAD reference used Python 3.11.15 and PyYAML 6.0.5.

| Artifact | SHA-256 |
| --- | --- |
| Private 0.7.1 tarball | `41cb6cd3e11dcfeab9205bd6fe0dbabf875879c7741dbe5bd62bbea2de886014` |
| Installed arm64 reader | `48e90785cb6521190352d86e822104eb58cd5703f560538121e522d48204b10d` |
| Reader source | `ae0b807d6edfb138b9431de001175df502b5b086cd899c084044c093ab341fb2` |
| Repository package lock | `f61da6514482e4a4fac35c8ffa903bd2474de1e1f13efb9487a3a7212ae7044e` |

The [candidate builder](../../../scripts/inspection/build.ts) used the system Clang and local ad hoc signing. Strict codesign verification, digest and mode 0755 matched after installation. No publisher identity was established. The consumer must trust the runtime, installation tree and launcher separately. Requalify changed artifacts.

## Installed checks

- The [Mac harness](../../../scripts/inspection/qualify.ts) installed the archive offline outside the projects with lifecycle scripts disabled. All 57 CLI runs passed with empty stderr and matching fixture manifests. The slowest measured harness invocation took 846 ms. All ten [reference reports](../../../test/fixtures/inspection/examples.json) matched, including the four availability and exit combinations. Bad syntax exited 2 before access.
- The active fixture reported 3 total, 1 complete and 2 remaining. Story 1.2 reported `blocked` with `1.2 → 1.1`. Replacing the fixture at the same path with verified closure removed the blocker and yielded `ready`. Both reports were complete with exit 0.
- The same tarball digest installed in Ubuntu 24.04.5 LTS arm64 under Docker Desktop with Node 22.20.0. The packaged decoder accepted all ten examples. The [documented launch](../../../docs/usage.md#external-inspection) returned `unavailable`, `UNSUPPORTED_PLATFORM`, exit 1, empty stderr and no rows. The host check precedes reader launch. Version and ordinary schema 1 status on an empty directory worked. Ubuntu was tested for refusal only.
- On trusted native and migrated copies pinned to 0.7.1, the baseline and installed ordinary status and targeted checks matched, including exits, raw machine values and unchanged manifests. Inspection matched ticket sources, titles, states, declarations, progress, links, blocker details and closure expectations. Targeted checks for 1.2 returned blocked with exit 1 on the native copy and ready with exit 0 on the migrated copy. The migrated receipt retained Russian communication and English documents. Discovery and workflow version refusal stayed intact.
- Only schema 3 connections, schema 1 registries when present, Method 7.2.1 repository storage and local OpenSpec 2.1.1 built-in spec-driven layout were candidates. Missing and unlisted pins yielded `VERSION_MISMATCH`. Active legacy evidence and pending migration were refused. No other pin was qualified.

## Safety and resource checks

The [procedure](../../../scripts/inspection/README.md) covered project startup sentinels, alternate initiatives, root replacement, parent and leaf substitution at both passes, moved directories during enumeration, case aliases, hard and symbolic links, traversal, FIFO, socket and malformed records. A separate disposable HFS+ mount under the APFS fixture returned `UNSAFE_PATH` with no sentinel output and was ejected. No repair or fallback was observed.

Xcode Instruments File Activity targeted the installed Node entry and separate reader replays. The analysis compared file paths, BSD kdebug arguments, syscall names and timestamps, including failed opens.

| Case | Node spawns | Distinct installed JavaScript paths | Native file and directory lookups |
| --- | --- | --- | --- |
| Complete report with a blocker | 1 | 241 | 42 files and 12 directories |
| Checklist replaced by an external symlink | 1 | 98 | 42 files and 12 directories, both checklist lookups refused with errno 62 |
| Cancelled CLI and separately interrupted reader stream | 1 | 181 | 4 files and 1 directory before interruption |

The Node traces contained no target opens or JavaScript outside the installed tree. The reader used read-only lookups, spawned no child and wrote only to descriptor 1. Read/write opens matched the tracing device. No external sentinel access or attempted project write appeared in the recorded cases. The traces sample these cases only. Rechecks detect observed drift without guaranteeing atomicity.

Separate live runs paused the verified child before CLI cancellation, reader termination and deadline expiry. All returned unavailable with exit 1, empty stderr, no surviving child and unchanged manifests. The first two returned `READER_UNAVAILABLE` and the timeout returned `LIMIT_EXCEEDED`. Invalid frame length and sequence were rejected by the installed session in isolation.

| Shared limit per inspection | Evidence |
| --- | --- |
| 1 MiB per file, 16 MiB aggregate | Eight maximum-sized inputs read twice passed. Additional registry evidence exceeded the budget. A fresh retry passed. |
| 1,024 reader requests, 4,096 entries, depth 32, 100,000 parsed nodes | A selected workspace copy used 494 requests and 460 listing entries. The installed collector replay counted 1,786 parsed nodes. |
| 100,000 graph operations | The replay used 208 operations. An installed dense 85-story fixture exhausted the budget and returned no rows. |
| 4 MiB UTF-8 output including newline, five seconds | The workspace report took 13,689 bytes with 15 stories, 14 confirmed closures and no issues. Tests covered multibyte output, final newline, late results and a stalled child. |

Measurements describe these fixtures only. Reassess the limits with representative workloads before extending the trial.

## Regression checks

Type checking, ordinary build, 219 tests, 11 smoke tests and strict validation of nine OpenSpec items passed. There is no separate lint script. The default build excludes the candidate. To withdraw a trial, remove its trusted launcher configuration and preserve all project files.
