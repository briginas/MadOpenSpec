# MadOpenSpec 0.8.1 local candidate qualification

## Artifact identity

| Item | Value |
| --- | --- |
| Disposable source snapshot | `fbee8f2786a1b851a6e3e95c01a135f4f2e5545a` |
| Archive | `mad-openspec-0.8.1.tgz`, 144,921 bytes |
| Archive SHA-512 SRI | `sha512-UcVln4ob0eE1DP3zJvn4LXFmuVArjdCi/sZjnYVCUcM/lw5SioObaByyVFnm8zsZUPBSZPxeSeyOlSq4+bs1iA==` |
| Archive SHA-256 | `53329b79d20847ce6dd1a1d2970d7240d1e2864780f74a8e078c44f6d4e9afac` |
| Reader SHA-256 | `48e90785cb6521190352d86e822104eb58cd5703f560538121e522d48204b10d` |
| Reader source SHA-256 | `ae0b807d6edfb138b9431de001175df502b5b086cd899c084044c093ab341fb2` |
| Package lock SHA-256 | `5195ea36f2ee88c7254f1ce7d02b53c2ad95157271a067b99e519182ab58d78a` |
| Build | 2026-12-30 14:10:08 UTC, npm 11.16.0 |
| Toolchain | Xcode 27.2 (27B52), Apple clang 21.0.0 (clang-2100.4.1.1) |

The archive used a clean Git snapshot with the working source and the story 6.1
implementation. The installed reader verified as a single-link file with mode
0755 and an ad hoc signature under `codesign --verify --strict`. Both installed
test environments verified the archive identity.

## macOS

On arm64 macOS 27.2.1 (26B131), Darwin 27.2.0, Node.js 26.3.0 and local APFS,
the installed harness completed 61 inspection invocations. Its maximum elapsed
time was 350 ms against the five-second invocation deadline. The harness
exercised the four availability outcomes, packaged examples, stale and missing
pins, source changes, unsafe paths, link and archive evidence, and file,
aggregate byte, directory entry, depth and parsed node limits. Unit tests also
covered output bounds and timeout behavior.

An installed 0.8.0 CLI supplied the trusted baseline for the native and migrated
fixtures. Inspection refused both before update. Preview left their manifests
unchanged. Apply wrote the listed files and preserved ticket history and project
settings. Repeat reported zero writes. Inspection after update matched trusted
status and targeted checks. The native fixture retained its blocker and the
migrated fixture reported ready.

On an isolated copy of the connected MadOpenSpec project, update wrote only its
connection pin and setup receipt. The installed inspector reported 18 stories
and 17 closures, matching ordinary status. All 856 fixture entries in the
comparison retained their paths, file contents, modes and modification times
through inspection.

The installed package checks passed for both BMAD 7.2.1 profiles, repeated setup,
BMAD 6 read-only refusal and story closure. A distinct-device mount in a
disposable fixture returned `UNSAFE_PATH` with no rows. A paused reader exercised
CLI SIGTERM, reader termination and deadline expiry. The results were
`READER_UNAVAILABLE`, `READER_UNAVAILABLE` and `LIMIT_EXCEEDED` respectively, each
with exit 1, empty stderr and no surviving reader.

## Ubuntu

The same archive passed installed package checks on Ubuntu 24.04.5 LTS arm64
under Docker Desktop with Node.js 22.20.0, npm 10.9.3, Python 3.12.3, PyYAML 6.0.1
and uv 0.11.13. Both BMAD 7.2.1 profiles, repeated setup, legacy refusal and
closure passed. Inspection returned `unavailable` with `UNSUPPORTED_PLATFORM`,
exit 1, empty stderr and no rows. An executable-process trace verified that the
command refused inspection before it launched a reader.

## Source checks and audit scope

Type checking, the portable build, 240 unit tests, 11 smoke tests, strict
validation of all nine OpenSpec items and whitespace checks passed. A clean
snapshot with package version 0.8.2 and inspection pin 0.8.1 was rejected before
building or packing.

Xcode Instruments File Activity captured a complete installed CLI invocation.
The exported trace and instrumented reader replay did not provide enough
attributable reader events for a full independent syscall review. The evidence
above covers the automated harness, fixture comparisons and targeted checks.
Full syscall review and approval of the exact source and archive remain part
of public enablement review.
