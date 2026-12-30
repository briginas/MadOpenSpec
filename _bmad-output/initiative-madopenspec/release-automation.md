# Release decisions and verification

[MadOpenSpec initiative](initiative-madopenspec.md#requirements) · Epic 8 · R48–R62

A maintainer can prepare a candidate, pause before approval and later account for every step through installation of the published package on a disposable project. A rehearsal must also demonstrate where the process stops. Use isolated repositories and simulated remote responses for acceptance tests. No production release is required.

## Existing contracts and remaining work

The [architecture](architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md) separates approval from checks and requires publication of the tested package (AD-1, AD-7, AD-10). The [distribution specification](../../openspec/specs/cli-distribution/spec.md) and [inspection design](solution-design-safe-initiative-report/solution-design-safe-initiative-report.md#rollout-and-risks) govern qualification. The [project integration specification](../../openspec/specs/project-integration/spec.md) separates workflow upgrades from inspection compatibility.

Epic 5 supplied the builder, installed checks and Actions handoff. Epic 6 established [explicit chat decisions](../../openspec/changes/archive/2026-12-30-story-6-1/design.md) for the four shipped skills. The missing work is to coordinate those checks across releases, surface incomplete evidence, bind decisions to a candidate and recover after interruption.

Keep `.agents/skills/mad-openspec-release/` local to this repository. Scripts perform repeatable checks and operations. The skill interprets results, explains failures and asks for decisions. Check packed contents and clean setup and update for the four managed skills and absence of release tooling. Exclude new public CLI commands, additional inspection platforms, changes to the report schema and automatic updates to real projects or the active profile.

## Choose and prepare a version · R48–R51

- With no argument, `$mad-openspec-release` identifies the last reachable stable release tag, summarizes subsequent commits and user-visible changes, and explains a proposed version. Identify uncommitted changes separately. Resolve ambiguous baselines before editing.
- Accept `patch`, `minor`, `major` or an explicit stable `X.Y.Z` as a version choice. Show the resulting version and source range. Stop on invalid, conflicting or already released targets. Version selection grants no release permissions. Reserve `resume` for reconciliation of an existing attempt.
- Show the intended file changes. Have scripts prepare the version edits and check the resulting diff, including the release notes drafted from the change summary. Preserve unrelated staged, unstaged and untracked work. Stop on overlap or unclear ownership. Keep development CLI checks and build outputs outside the connected working copy.
- Present the exact release diff for a separate commit decision. After explicit approval, recheck the base revision and diff, commit only the approved edits and verify the resulting commit. Any change to the reviewed inputs requires a new review. Use this commit as the qualification source.

| Check | Evidence before packing |
| --- | --- |
| Version and notes | Match `package.json`, both root version fields in `package-lock.json`, installed CLI expectations, README, usage and inspection guides, tests and a nonempty English changelog section for the chosen version. |
| Upgrade compatibility | Retain tested sources in [src/version.ts](../../src/version.ts). For the first successor to 0.8.1, test 0.5.0, 0.5.1, 0.6.0, 0.7.0, 0.7.1, 0.8.0 and 0.8.1. Explicitly include each outgoing version once it ceases to be `cliVersion`. Check released managed skill hashes in [src/update.ts](../../src/update.ts), fixtures and conflicts. |
| Inspection | Select the candidate pin independently in [selection.ts](../../scripts/inspection/selection.ts). Verify package mismatch stops the build. Update the installed baseline in [qualify.ts](../../scripts/inspection/qualify.ts) to the previous public release. Older workflow pins do not confer inspection support. |
| Source and environment | Reuse [CI](../../.github/workflows/ci.yml) checks for clean dependency installation, type checking, build, unit tests, strict OpenSpec validation and smoke tests. Check whitespace. Record Node, npm, OS, toolchain and reproducible isolated Python and PyYAML versions provisioned with `uv`. |

## Qualify one candidate · R52–R55

Build once on the qualified Mac from the clean release commit with [build.ts](../../scripts/inspection/build.ts). Retain the tarball and provenance outside the checkout. Verify the same archive digest before each isolated installation. Reuse [installed package checks](../../scripts/check-package.ts) and the [qualification procedure](../../scripts/inspection/README.md).

- On macOS, check reader digest, mode and signature, all four inspection outcomes, limits, cancellation, path substitution and unchanged fixture manifests. Compare identities, blockers, progress and closure with trusted status on updated native and migrated copies. Review attributable CLI and reader syscall evidence, including failed opens, attempted writes, code origins and child launches. Record the scope of any sampled traces and any outstanding manual checks.
- On Ubuntu, verify both BMAD 7 profiles, repeat setup, legacy refusal, story closure and inspection refusal before any reader or fallback starts. Expect `UNSUPPORTED_PLATFORM`, exit 1 and no rows.
- Record source commit, version, inspection pin, archive SHA-512 SRI and SHA-256, lockfile, reader source and binary hashes, build provenance, platform matrix, limits and each check's evidence in or alongside `qualification.md`. A missing trace, failed check or unsupported claim blocks admission. Identify what must be rerun. Passing scripts and approval flags alone cannot establish audit coverage.

Offer to stop with the qualified candidate and report available locally. Retain the version, source, paths, digests, completed checks and pending decisions across sessions. No approval, tag or remote change follows from preparation. Review the report with the consumer before asking the maintainer to approve the exact source, archive, provenance, report, limits and configuration.

## Approve and hand off · R57–R60

In ordinary chat, ask in the user's language with explicit text alternatives and end the turn. Never call `request_user_input_async`. Silence, a suggested choice, ambiguity and `resume` grant no permission. Exercise these cases in transcripts with and without the tool available.

| Decision | Limit of authority |
| --- | --- |
| Approve candidate after consumer review | Record only confirmed results in `approval.json`, including source, SRI, reader and report SHA-256, pin, reviewer confirmation, maintainer and time. Check all four files for private data before sharing. |
| Push source or candidate | Name each approved remote and ref with the expected commit. The separate candidate commit holds the tarball, provenance, report and approval at its root. Keep `release-candidates/vX.Y.Z` on that commit. |
| Create annotated tag | Obtain permission for the local tag on the approved source with `Candidate-Commit` and `Archive-Integrity`. Verify its object and contents. Never move or overwrite a conflicting tag. |
| Publish and push the tag | Explain that pushing `vX.Y.Z` starts [Release](../../.github/workflows/release.yml), which can publish to npm and create the GitHub Release automatically. Require express authorization for both publication and tag push before sending it. |
| Retry through dispatch | Identify the existing approved tag, failed stage and outstanding effects. Obtain explicit permission for the retry and any publication it can trigger. |

## Resume and verify · R56, R60–R62

Reconcile saved evidence with the actual source, candidate commit, local and remote refs, run and attempt, registry and GitHub Release. Use [release-candidate.ts](../../scripts/release-candidate.ts) to verify the existing handoff and integrity. Stop on unknown or conflicting state. Invalidate affected checks and approvals on source, archive or report drift. Requalify changed source or bytes. Never rebuild a replacement during publication or recovery. Report the last verified step, any missing evidence and the next permitted action.

Follow the matching Actions run through CI, package, publish and release. Report the failed or pending job and next safe action. Observe an active run without starting another. If npm already holds the approved bytes, skip publication. A different digest blocks further release actions. Confirm the GitHub Release matches the tag, changelog and approved report digest. Recognize an already complete release without repeating writes.

Verify the exact public package and installed reader on disposable copies. On native and migrated BMAD 7 fixtures with and without setup receipts, check old pin refusal, read-only update preview, explicit update, zero writes on repeat and read-only inspection parity. Preserve languages, links, history and recovery evidence. Local skill edits must stop update before writes. Keep installation into the active profile and changes to a live project separate from verification.

## Recovery cases from prior releases

- [0.8.0 publication](../../openspec/changes/archive/2026-12-26-story-5-1/release-evidence.md) stopped during artifact download before npm publication. A dispatch from main checked the original tagged source and reused the approved bytes. Rehearse this failure and interruption after npm succeeds but before GitHub Release creation.
- [0.8.1 rehearsal](../../openspec/changes/archive/2026-12-30-story-5-2/qualification.md) used temporary snapshot `fbee8f2` and lacked attributable reader syscall evidence. The annotated tag `v0.8.1` identifies source `8a284f3` and candidate commit `cd5defbd5eebb60ade173cee2be0a48f59f19ce4`. Its `qualification.md` records a clean build and additional CLI and reader traces for successful and refused opens. Its `approval.json` binds the new report. Rehearse rejection of the earlier evidence even when both archives have identical bytes.
