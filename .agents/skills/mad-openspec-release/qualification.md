# Qualify a local release candidate

Run from the root of the MadOpenSpec repository. Use a Mac with local APFS and Xcode command-line tools, plus Ubuntu with a C compiler and `strace`. Both hosts need Node.js 22.20.0 or later, npm, Git and `uv`. The scripts provision Python 3.12.13 and PyYAML 6.0.5 in disposable directories and record the actual tools and configurations. Allow access to the configured release evidence endpoints, the public package registry and the Python toolchain sources. Use a throwaway checkout and simulated release endpoints for rehearsals.

## Build and check

Set the following shell variable on each host.

~~~sh
qualify=.agents/skills/mad-openspec-release/scripts/release-qualification.ts
~~~

On the Mac, use the review file and its approved ID from release preparation. Choose a new attempt directory outside the checkout.

~~~sh
node "$qualify" start <review-file> <review-id> <source-commit> <new-attempt-dir>
node "$qualify" platform mac <attempt-dir> <attempt-id>
~~~

The start command checks the source, Git and npm evidence, runs source checks in an isolated clone and packs once. Separately retain the returned attempt ID. On Ubuntu, use a checkout at the same full Git commit. Copy `attempt.json`, `provenance.json` and the tarball to a private directory outside the checkout. Use the original attempt ID from the Mac.

~~~sh
node "$qualify" platform ubuntu <attempt-dir> <attempt-id>
~~~

Bring back `ubuntu.json` and its referenced log directory with the refusal report and process trace. The Ubuntu command traces the actual installed inspection command and expects it to refuse inspection before any other executable or child process starts. The Mac command retains its installed harness and test fixtures for audit. Find the installed entry and reader under `installed` in `mac.json`. The inspection log identifies fixtures and measured inspection durations. Preserve the named log directories with the attempt.

A failed platform check reports its stage and log. Keep the failed logs and retry that platform on the original archive after resolving the failure. If source or archive bytes changed, start a new qualification. Never substitute release evidence from another attempt.

## Collect Mac audit evidence

Follow [Additional checks on a Mac](../../../scripts/inspection/README.md#additional-checks-on-a-mac) in the trusted checkout. Use only disposable fixtures and the installed executable paths in `mac.json`. Record process-specific CLI traces and separate native reader replays for a successful and a refused lookup. Preserve the raw trace exports and ordered reader replies. Inspect failed syscalls as well as successful calls, match them to the intended process and queries, and record the sample scope and limitations. Capture outcomes for crossing a mounted test volume boundary, terminating the CLI, terminating the reader and the inspection deadline. Verify unchanged fixture manifests where applicable.

Put regular nonempty evidence files in `audit-evidence/` inside the attempt directory. Export a file for each trace. Keep the attributed path, PID, result and observations with that file. Keep the ordered request and reply evidence with the reader replays. Write `audit.json` in the attempt directory with these fields.

| Field | Value |
| --- | --- |
| `schemaVersion` | `1` |
| `attempt`, `source`, `archiveSha256`, `macRecordSha256` | Original attempt ID, reviewed commit, archive SHA-256 and SHA-256 of `mac.json` |
| `findings` | Observations under `codeOrigins`, `processLaunches`, `writeAttempts`, `failedLookups`, `samplingLimits` and `orderedReplies`. Include the tracing tool and version with the sampling notes. |
| `traces` | Entries for `cli-success`, `cli-refusal`, `reader-success` and `reader-refusal`. Each has `file` (basename in `audit-evidence/`), `sha256`, `executable` (installed entry or reader), `pid` and `observation`. |
| `checks` | Entries for `volume-crossing`, `cli-termination`, `reader-termination` and `deadline`. Each has `file`, `sha256`, `outcome` and `observation`. |

Describe only observed results. Omit an unavailable observation or record its failed outcome. Resume identifies incomplete evidence. If sampling cannot establish the required behavior, leave coverage unconfirmed. Keep the raw evidence local. Review the report and its evidence for any private data before proposing any later sharing.

## Confirm and stop locally

Run from the original reviewed source branch with the original review file and release evidence endpoints available.

~~~sh
node "$qualify" resume <attempt-dir> <attempt-id>
~~~

The ready response returns the exact audit digest. Present the actual audit evidence and findings to the maintainer. Only after explicit confirmation for that digest, run:

~~~sh
node "$qualify" confirm <attempt-dir> <attempt-id> <audit-sha256> <maintainer>
~~~

Keep `local-candidate.json` with the attempt. Retain the returned report SHA-256 independently of the files in the attempt directory and save it with the attempt path and ID. Offer a local stop or consumer review and wait for an explicit choice. Qualification leaves the consumer review and candidate approval pending.

For a qualified candidate in a fresh session:

~~~sh
node "$qualify" resume <attempt-dir> <attempt-id> <report-sha256>
~~~

A successful resume verifies the current review, release refs and npm evidence, artifact and report digests, platform checks and audit confirmation. The saved receipt supplies the report digest when the optional argument is omitted. If a verified confirmation was saved before an interruption, repeat its exact confirm command to finish saving the report. Resume returns the next pending action without a build or remote write.
