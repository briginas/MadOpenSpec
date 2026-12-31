# Story 8.2 verification

The rehearsals used disposable Git clones, standalone npm installations, an Ubuntu 24.04.5 LTS container and a simulated npm inventory and Git origin. The public 0.8.1 baseline archive used for the installed upgrade checks matched its recorded integrity. The connected development checkout and its installed CLI report 0.8.1.

## Source and archive

The first end-to-end attempt used reviewed source `535c43b65f7c452a4bcbd647d0d661834eaba8f5`. The refined implementation was exercised from reviewed source `51eb84ab36fe2c26386063a9d83c5798a9940cf5`. Both disposable release commits selected package version and independent inspection pin 0.8.2. Each completed build packed once.

| Evidence | Value |
| --- | --- |
| Archive SHA-256 | `c7db635249d06b8f5190da9e12ac8e3b024f772e529feb4ab3f362838201a05e` |
| Archive SHA-512 SRI | `sha512-30dfClGdZEHKQHlRqDBRvVaKU0Mss/taXaPJ/efErwVGRqDoxl3RFdYK0H84hJNsltPXqzJ1uun+Wz6FPG7b2w==` |
| Lockfile SHA-256 | `efa90ee0ae0ab440c6b7f9f05e52e37f3bbec4b024a885dec338ee5086a4496c` |
| Reader source SHA-256 | `ae0b807d6edfb138b9431de001175df502b5b086cd899c084044c093ab341fb2` |
| Reader binary SHA-256 | `48e90785cb6521190352d86e822104eb58cd5703f560538121e522d48204b10d` |
| Mac builder and installed inspection | macOS 27.2.1, Darwin 27.2.0, arm64, APFS, Node 26.3.0, npm 11.16.0 and Apple clang 21 |
| Ubuntu installed checks | Ubuntu 24.04.5 LTS arm64 under Docker Desktop, Node 22.20.0, npm 10.9.3 and strace 6.8 |
| Isolated Python | uv 0.11.13, CPython 3.12.13 and PyYAML 6.0.5 on both hosts |

The refined Mac source run passed clean install, TypeScript, build, 257 unit tests, strict OpenSpec validation, 11 smoke tests and Git whitespace checks. In a separate attempt, the guard detected a simulated publication after source checks, stopped packing and retained the source logs. An unrelated untracked file in the release checkout retained its contents.

The refined candidate passed the installed checks on both hosts. The Mac harness completed 61 invocations with a maximum of 341 ms. Ubuntu passed 254 source unit tests and skipped three Mac-native reader tests, which ran on the Mac. Ubuntu also passed all 11 smoke tests. Resume on the refined attempt identified its pending Mac audit as a qualification blocker.

## Acceptance

| Story requirements | Rehearsal |
| --- | --- |
| 1–6 · R50–R52 | Reviewed commit, public baseline, independent pin and lockfile matched before isolated checks and packing. The guarded pack stopped when the simulated registry changed. An altered copy of the archive on Ubuntu stopped before creating an installation or platform log directory. |
| 7–8 · R48, R19 | Both installed-package checks verified packaged assets and the four managed skills, planning and full BMAD 7.2.1 setup and repeat runs, ticket closure and read-only legacy refusal. The package check tests also cover rejection of qualification scripts in staged contents. |
| 9–10 · R52 | The Mac installed inspector verified the reader SHA-256, mode and signature. It exercised all four report outcomes, stale pins, substitutions, budgets, and parity of identifiers, progress, blockers and closure on native and migrated fixtures. The 61 cached-install harness invocations took at most 511 ms in the end-to-end rehearsal. A mounted HFS+ fixture was refused without disclosure. CLI termination, reader termination and deadline tests exited with code 1 and unchanged fixtures. Ubuntu returned `unavailable` and `UNSUPPORTED_PLATFORM`, exit 1 and no rows. The trace showed only the initial Node exec and thread creation. |
| 11–15 · R53, R54 | The attempt binds the reviewed commit, archive hashes, lockfile, reader hashes, pin, provenance and platform logs. A missing reader refusal trace blocked an otherwise passing rehearsal and identified the gap. A mismatched audit confirmation digest was also refused. |
| 16–20 · R39, R40, R55, R58 | The skill separates version, commit, evidence confirmation and the option to stop or begin consumer review. Its ordinary-chat instructions require explicit text choices and end the turn pending an answer. The simulated confirmation retained a local receipt with consumer review and candidate approval pending. The simulated refs and inventory stayed unchanged by qualification. |
| 21–23 · R56 | A fresh process resumed from the saved receipt and with the independently retained report digest. File hashes, log inventory and refs matched across both resumes. Removing the receipt reproduced interruption after confirmation and the same confirmed inputs restored it. Source, archive, report, origin head and registry drift each blocked reuse. |

## Audit and report replacement

File Activity in Xcode Instruments 27.2 (27B52) captured separate installed CLI samples for complete and partial inspection. Separate recordings attached to the installed reader while it awaited the protocol stream. The reader replays received the same ordered requests and produced byte-identical replies to the untraced captures. Each CLI sample showed one spawn. Its recorded JavaScript file paths were under the disposable installation. The sampled reader replay writes used fd 1. Each replay recorded 14 absent lookups. The refusal replay also recorded two `EACCES` opens of the unreadable task checklist with zero payload. Reader startup preceded attachment. The reader sampling covers the request sessions on these fixtures.

The actual observations were retained locally in the rehearsal attempt and the CLI reported `audit-ready`. Maintainer coverage confirmation for a real candidate was outside this story. The success and interrupted-save paths used an explicitly synthetic audit and confirmation in a separate attempt directory.

The archived 0.8.1 rehearsal used source `fbee8f2786a1b851a6e3e95c01a135f4f2e5545a` with incomplete reader evidence. The public 0.8.1 report at candidate commit `cd5defbd5eebb60ade173cee2be0a48f59f19ce4` identifies reviewed source `8a284f3b118505bb3d91fd9e5d831a41687dd8cd` and records separate CLI and reader observations. Both reports record the same archive digests. The 8.2 rehearsals reproduced matching bytes at distinct reviewed commits. Copying platform evidence across those attempts surfaced the source and attempt discrepancy. Unit and command rehearsals also substituted a report with the same version and archive digest. Verification refused it with either the original report digest or the substituted digest and receipt.
