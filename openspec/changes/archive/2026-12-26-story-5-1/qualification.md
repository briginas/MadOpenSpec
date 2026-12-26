# MadOpenSpec 0.8.0 release candidate qualification

## Artifact identity

| Item | Value |
| --- | --- |
| Clean Git source | `38e48a090a5e961774f99e9849b7b3d13e0df20b` |
| npm archive | `mad-openspec-0.8.0.tgz`, 136,611 bytes |
| Archive SHA-512 SRI | `sha512-jvA9RnHtiRGEbCJRo6Jqj32l4430yUhepvXTJUi/duxMiWXP3LfyonVHpLWY9AziudXQJ1w0v6D0a/0Aa9p6Dw==` |
| Archive SHA-256 | `bc2dc94b951ebb486bd6747d5a3318e7de474f6e3647fe5c33c118f14c5c29d1` |
| Reader SHA-256 | `48e90785cb6521190352d86e822104eb58cd5703f560538121e522d48204b10d` |
| Reader source SHA-256 | `ae0b807d6edfb138b9431de001175df502b5b086cd899c084044c093ab341fb2` |
| Package lock SHA-256 | `a3c797d08ab4e0e5c9ffb0a4b21629a20ce4dd44ef3dbec28c6c11a12c943d4e` |
| Packaging | npm 11.16.0, 2026-12-26 07:05:04 UTC |
| Native toolchain | Xcode 27.2 (27B52), Apple clang 21.0.0 (clang-2100.4.1.1) |

The archive includes one arm64 reader, a launcher, a decoder and ten reference
reports. The installed reader is a regular single-link file with mode 0755.
Its ad hoc signature passed `codesign --verify --strict`. The signature
does not authenticate a publisher. The caller provisions the verified
installation, Node binary and external working directory from trusted
configuration.

## Deployment and project compatibility

- Inspection was qualified on the tested Apple silicon Mac with macOS 27.2.1
  (26B131), Darwin 27.2.0, Node 26.3.0 and local APFS. The CLI checks
  architecture, kernel, Node version, reader digest and mode before use.
- Inspection requires a project explicitly pinned to MadOpenSpec 0.8.0, a
  schema 3 connection, schema 1 registry when present, BMAD Method 7.2.1 in
  repository storage and local OpenSpec 2.1.1 with the built-in spec-driven
  layout. Missing and 0.7.1 pins return `VERSION_MISMATCH`. Pending migration
  continues to block inspection. Native and migrated projects were updated
  from 0.7.1 on separate trusted copies. Preview was read-only, repeat returned
  no changes and historical evidence was retained.
- The identical archive installed on Ubuntu 24.04.5 LTS arm64 under Docker
  Desktop with Node 22.20.0. The installed launcher returned `unavailable`
  and `UNSUPPORTED_PLATFORM` before reader launch, with exit 1, empty stderr
  and no rows. Ordinary help, version and the packaged examples worked.
  The portable source build also passed on Ubuntu.
- On both hosts, installed-package checks passed for BMAD 7.2.1 planning and
  full profiles, idempotent setup, BMAD 6 read-only refusal and story closure.
  The published inspection scope is the qualified Mac and project pin above.
  The separately approved 0.7.1 trial retains its original scope.

## Inspection evidence

The installed Mac harness passed 60 CLI invocations with a maximum elapsed
time of 379 ms. It checked the packaged reference reports, all four
availability states, active progress and dependency chains, archived
closure, pending writes, unsafe paths and the preservation of independent
fields on source drift. Trusted ordinary status and targeted checks agreed
with inspection on updated native and migrated copies. Fixture manifests
were compared across inspection.

The documented launcher and decoder also returned a complete result on an
updated copy of the release repository. The 16 reported IDs matched trusted
status. The report confirmed 15 closures and the still-open, dependency-ready
story 5.1. The 825-entry manifest, including content digests, modes, link
information and modification times, matched before and after the call.

Xcode Instruments File Activity recorded the installed Node entry and separate
native reader replays for a complete result and a refused checklist symlink.
The review compared traced paths, syscall names, arguments and results,
including failed opens. In both cases Node spawned one reader and loaded
JavaScript from the installed consumer tree. The reader spawned no process,
wrote only to its output descriptor and used descriptor-relative read-only
lookups on the project. Both attempts to open the substituted checklist
were refused. The recordings showed no project write or outside sentinel
access. A distinct-device HFS+ mount under the fixture returned `UNSAFE_PATH`
without disclosing its sentinel. These traces cover the sampled invocations.

Separate live checks stopped the verified child during inspection, then
exercised CLI cancellation, reader termination and deadline expiry. All
returned unavailable with exit 1, empty stderr, no surviving child and
unchanged manifests. The first two returned `READER_UNAVAILABLE` and the
deadline case returned `LIMIT_EXCEEDED`.

## Resource limits

The limits cover acquisition, selection and verification together. A limit
failure returns `LIMIT_EXCEEDED` and no rows.

| Limit per invocation | Evidence |
| --- | --- |
| 1 MiB per file and 16 MiB aggregate | The harness checked both boundaries. The updated workspace replay charged 1,016,362 bytes. |
| 1,024 reader requests and 4,096 listing entries | The workspace replay used 538 protocol messages, including root acquisition and release, and charged 502 entries. |
| Depth 32 and 100,000 parsed nodes | The harness rejected oversized parser inputs. The workspace replay charged 1,975 nodes. |
| 100,000 graph operations | The workspace replay charged 247 operations. The dense graph fixture exhausted the budget and returned no rows. |
| 4 MiB UTF-8 output including newline and five seconds elapsed | The workspace report used 14,792 bytes. Output accounting and the stalled-child deadline were exercised. |

The observed timings and usage are for these fixtures. Verification rechecks
observations before reporting and can detect observed changes during a read.

## Build and release checks

Type checking, the portable build, 224 tests, 11 smoke tests and strict
validation of nine OpenSpec items passed. Release gate tests exercised
missing approval, modified archive bytes, a mismatched tag or source, a
failed package gate and a mismatched registry digest without publication.
The GitHub workflow is to install the approved archive by digest, transfer
the checked artifact by ID, publish that archive and compare npm integrity
before creating the GitHub Release. This qualification record describes
local and isolated-container verification. The tag and public release
follow the maintainer's recorded approval after consumer review.
