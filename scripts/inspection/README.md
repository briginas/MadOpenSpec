# Independent inspection tests

The portable development build uses `bin/` and `src/`. On a development Mac,
the release builder adds the inspection entry and native reader to a staged npm
package. Run ordinary workflow commands only on trusted reference copies.

The launcher models a trusted caller. Pin the physical Node executable, verified
installation including its entire dependency tree, and working directory outside
all project roots. Supply these values from trusted configuration. Select an
absolute physical project path on a trusted local volume. Verify separation at
provisioning time, including filesystem aliases and mount relationships. The
launcher checks path syntax and overlap without resolving the project.
It starts the pinned runtime directly with private output pipes, no inherited
startup settings, no global module search and no add-ons. Caller validation
failures, missing output and transport errors invalidate the refresh.

## Build and exercise an archive

On a trusted Mac with Xcode, use the repository's Python environment for
ordinary workflow tests. Run these commands from the repository root with the
project dependencies installed and the npm dependency cache populated.

```sh
npm run typecheck
npm test
npm run test:smoke
node scripts/inspection/build.ts
```

The builder needs clang and codesign from the Xcode command line tools.
It reports the tarball and reader digest. These exercises run independently
of publication. Pass the absolute tarball path and the absolute entry of a
separate npm 1.0.0 installation to `node scripts/inspection/qualify.ts`.
The harness installs
offline with lifecycle scripts disabled, in a new private directory under
`/private/tmp`. It prints the directory for inspection. Use only a disposable
installation because the harness tests missing and corrupted reader files.

The package carries an ad hoc signed helper. The harness runs
`codesign --verify --strict`. At launch the CLI checks the pinned kernel,
architecture and Node runtime, a regular single-link file, mode 0755 and the recorded
SHA-256 digest. The caller must trust the package and its pins independently.
The signature does not establish a publisher identity.

The release archive dispatches `inspect --root <absolute-project-directory> --json`.
A stable selected index returns `complete` (exit 0) even when empty. Confirmed
disconnection returns `not-connected` (exit 0). The harness compares all four outcomes in the
[reference responses](../../test/fixtures/inspection/examples.json), including
a real `partial` (exit 1) from a denied plan and `unavailable` (exit 1) after
loss of the index. It also checks matching IDs in another initiative.

The candidate reports indexed tickets, raw plan states and declared prerequisites.
It retains independent fields on local damage. A null list is uncertain and
`[]` means verified absence. The candidate checks registry links against the indexed ticket, exact
location and marker. Migrated links also require the original source, pinned
ownership hash and unique legacy key. Only confirmed absence of an entry,
matching active or archived name and migration claim yields `unlinked`.
A corrupt registry leaves all links unknown. A disputed marker affects its
own row. The candidate never repairs a record or resumes creation.

A verified active link supplies counts from the installed OpenSpec 2.1.1
content parser. The active example shows one of three tasks complete.
Missing or unsafe checklists yield null. A parsed empty list yields three
zeros and `EMPTY_TASKS`. Replaced evidence yields `SOURCE_CHANGED`.
A consistent active ticket stays open even when all tasks are checked.
Dependency errors preserve progress. Inspection checks every reachable story
and inherited gate after verification. A cycle, self-reference or proven
missing target makes the branch invalid. Uncertain evidence takes precedence
over known blockers. Only verified completion satisfies a prerequisite.
A pending archive blocks dependents even when its plan says done.

The last two examples show 1.2 waiting on active 1.1 with counts 3/1/2,
then becoming ready after verified closure. Both reports are complete with
exit 0. Each blocker has a shortest chain. A source change invalidates
dependent conclusions through completed intermediates. Retry from a fresh
selection after repair. See the [client guide](../../docs/usage.md#external-inspection).
The command cannot grant approval.

### Story closure

Examples six through eight show a confirmed closure, a pending registry write
and a damaged task receipt. Use the story's `closure` field independently
of its raw BMAD status and workflow state.

- `closed` requires an unambiguous `done` plan. For a linked ticket it also
  requires an exclusive closed archive, matching marker, exact receipt and
  file hashes, verified synchronization and a nonempty completed checklist.
  Later main spec edits are allowed. Only historical closed archives can
  qualify without archived deltas. Unlinked stories have null counts.
- `open` includes unfinished tickets and verified archives awaiting a plan
  or registry update. Pending writes require current main spec hashes or
  confirmed removal. Expect `attention`, `BMAD_UPDATE_PENDING`, verified
  counts, a partial report and exit 1, even after the plan reached `done`.
- `unknown` means evidence is uncertain or contradictory. An unresolved
  archive operation yields `RECOVERY_REQUIRED`. A task count mismatch
  yields `INVALID_TASK_RECEIPT` and null tasks. A changed source yields
  `SOURCE_CHANGED` for affected consumers. Keep independent status and
  counts. Never infer readiness or repeat an archive from this report.

The first OpenSpec config lookup binds the root for change evidence.
Allow change listings, canonical markers, active metadata and task files.
For a matched archive, enumerate the tree and compare all files with its receipt.
Only archived delta paths can select required main files for pending writes.
Derive requests from checked names and ticket IDs.
Recheck every observation, including absence, before publishing any counts.

The first initiative index binds subsequent reader requests to that ticket tree.
Only the collector interprets the index. It requests indexed epic folders, matching
metadata, ticket directories and their indexes and Markdown files. A refused local
source yields no bytes. Verification repeats observations in the same session.
The private protocol allows 1,024 requests including root acquisition and release.

## Additional checks on a Mac

- Record the installed entry and reader separately with Xcode Instruments
  File Activity. Limit recording to each launched process. Use private streams
  and replay the same ordered requests for the native executable. Check the
  FsSyscall paths, kdebug arguments and syscall-name-map, including attempted
  opens that do not return a file descriptor. Match events by timestamp.
  Inspect process creation, JavaScript origins, open flags and write targets.
- For a native replay, prefix each UTF-8 request with a four-byte big-endian
  byte count. Send `R` followed by the physical root once, then `F` for files
  or `L` for listings followed by a relative path. A bound listing requests a
  continuation with its sequence and code 7. Acknowledge with the four-byte
  sequence. Repeat evidence checks and finish with `Q`. Replies include length,
  sequence, result, volume, inode and payload. The harness moves a directory
  while the reader waits for continuation.
- Mount a disposable test volume at the fixture's empty `.mad-openspec`
  directory. Confirm a different device ID, put a sentinel config on the
  mounted volume and require `UNSAFE_PATH` without disclosure. Eject the
  volume before disposing of the fixture.
- To test actual cancellation, wait for the CLI's direct child, verify its
  executable and pause it during inspection. Terminate the CLI with SIGTERM
  or kill only that test helper in a separate run. Check the child exits, the
  caller receives no successful result, stderr remains empty and the fixture
  manifest is unchanged.

## Initial budgets accepted by Dashboard

One project inspection has a five-second hard deadline from command dispatch.
Verification consumes the same allowance as the first pass. The initial limits
are 1 MiB per file, 16 MiB total, 1,024 reader requests, 4,096 listing entries, depth 32, 100,000
parsed nodes, 100,000 graph operations and 4 MiB of UTF-8 output including
the newline. Exhaustion returns `unavailable` and `LIMIT_EXCEEDED` with
exit 1 and no rows. Never retry, fall back to another reader or emit truncated
success. Revalidate populated initiatives, graph complexity,
response size and elapsed time before enablement.

## Independent platform checks

The release builder stages one executable reader with the CLI assets and client
examples. On the matching Mac, test native and migrated projects explicitly
updated from 1.0.0 to 1.1.0. Confirm the installed candidate version and require
`VERSION_MISMATCH` for the older pin before updating. Use schema 3, registry schema 1 when present,
Method 7.2.1 repository storage and built-in OpenSpec 2.1.1. Run the installed
Mac audit on local APFS and the pinned kernel, architecture and runtime.
Install the identical archive on Ubuntu and check both BMAD 7 profiles,
legacy refusal, closure and inspection refusal.

```sh
consumer=$(mktemp -d)
npm install --ignore-scripts --prefix "$consumer" /absolute/path/to/mad-openspec-1.1.0.tgz
node scripts/check-package.ts "$consumer" "<reader SHA-256 from build output>"
```

Keep test installations disposable. To roll back a client, restore its prior trusted launcher configuration without editing inspected projects.
