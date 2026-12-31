# Story 9.1 verification

## Scope and reproducibility

Run `node --test test/integration/release.test.ts` separately from the unit suite on a Mac with the project prerequisites, clang, codesign and a populated npm dependency cache. The test uses disposable repositories, a file-only Git transport, loopback HTTP services and a stand-in npm publisher. It reads the Release workflow and executes its shell commands locally. The fixture permits its own bare origin in the copy of the maintainer script. It simulates Actions job scheduling and artifact transfer. No release credentials, public writes or active CLI installation are required.

The rehearsal exercises the commands specified by the skill. It checks the skill text and feeds fixed English notes on standard input. It cannot certify model judgment for arbitrary histories, live GitHub token permissions, hosted runner behavior, npm trusted publisher configuration or registry latency.

## Failure cases

- Invalid and older targets, competing stable tags, occupied refs, published versions, empty ranges, overlapping edits and existing drafts stop preparation. The selection tests cover fixes, features, breaking changes and each override.
- Compiler failure, failed units, changes inside the snapshot, a changed source commit and a concurrent edit to the changelog stop before any release commit or remote write.
- Failed draft upload leaves the pushed source and draft without a tag. Substituting either the draft asset or the transferred artifact prevents npm publication.
- npm failure leaves the release unpublished. On a subsequent attempt the absence of matching registry evidence cannot authorize a second npm write.
- After npm succeeds, an interrupted GitHub publication leaves the same draft available. Replaying the workflow twice produces one npm write, one asset deletion and one public release in total. The second replay only reads existing state.
- Observation tests reject mismatched or ambiguous runs, bound startup and completion, and reject absent or incorrect records, drafts and prereleases. Final reads use only public version metadata and the GitHub release by tag.

## Successful rehearsal

The macOS arm64 rehearsal used Darwin 27.2.0, Node.js 26.3.0, npm 11.16.0 and Python 3.11.15 with PyYAML 6.0.5. The fixture started at 0.9.0 and exercised a patch to 0.9.1. These versions apply only to the fixture.

| Observation | Count |
| --- | ---: |
| Package build including the CLI and signed native reader | 1 |
| Unit suite on the prepared snapshot | 1 |
| Follow-up confirmations | 0 |
| Source commit and branch push | 1 each |
| Draft creation, upload and annotated tag push | 1 each |
| Archive transfer to Actions | 1 |
| Simulated npm publication | 1 |
| Asset deletion and public GitHub Release | 1 each |
| Final public reads | 2 |

The staged and unstaged diffs and untracked file survived unchanged. Only the expected release files changed in the commit. The npm stand-in received the uploaded bytes. The release body matched the version-specific changelog. After the command exited, the development test unpacked the archive, checked the launcher, decoder, examples, signed reader and digest, and confirmed the absence of maintainer tooling. With dependencies linked from the development installation, the packaged inspector returned `not-connected` with exit 0 for an empty disposable directory.

## Development checks

The build, TypeScript check, 257 unit tests, 11 smoke tests and 11 release integration tests passed. Strict validation passed for the change and all 12 main specifications. The project has no separate lint script. The rehearsal did not run a two-host inspection audit or test live publication.
