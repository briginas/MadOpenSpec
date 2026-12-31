# Design

## Context

The [proposal](proposal.md) replaces the repository release procedure. The current release job gets an archive through a separate candidate branch. A normal Git push only transfers tracked objects. The new job needs the exact package built before the release commit.

The TypeScript build alone omits the inspection launcher and native reader. The package builder in `scripts/inspection/build.ts` currently requires a clean commit, compiles the reader on macOS and records the actual kernel, architecture, Node version and executable digest. The installed inspector uses those values at runtime.

## Goals / Non-Goals

Keep one package build, one unit run and a single source commit. Preserve inspection on the supported Mac and ordinary CLI behavior elsewhere. Keep live publishing, installing into the active profile and touching user projects out of development tests. Leave archived releases and decisions for the four distributed skills unchanged.

## Decisions

### 1. Prepare an isolated snapshot

The repository skill reads the committed range, chooses the largest applicable SemVer increment and drafts English release notes. The script resolves the target against the same base and stable tag. Accept `patch`, `minor`, `major` or a newer stable `X.Y.Z`. Stop with a cause on ambiguity, unavailable inventory, conflicts or an empty release range. Do not advance to another version to bypass a conflict.

Reuse the release edit generator for package metadata, upgrade sources, managed skill hashes, explicit inspection pin, tests, current documentation and changelog. Apply the release patch to a disposable copy of the committed tree. Building in the live checkout could include user edits. Keep the original index, local work and active installation out of validation.

### 2. Build and test before committing

Separate package construction from the old qualification command. Allow the prepared snapshot to build without a prior release commit. Use the existing Mac toolchain to compile and sign the reader, package the launcher and write its runtime metadata. Keep version alignment in the build. Omit the separate audit, installed checks and qualification paperwork. Use the existing unit runner once with smoke excluded. Avoid recursive builds from test fixtures or npm lifecycle scripts.

On success, apply the same edits to the unchanged base with the existing isolated-index approach. Commit only the validated tree. Refuse drift or overlaps without discarding local work. No temporary release commit, candidate repository or release branch is needed.

### 3. Transfer the archive through the release draft

Push the source commit to its intended origin branch without forcing. Stage the tarball as a temporary asset on a new unpublished GitHub Release draft for the target tag and full source commit. Use [GitHub's release API](https://docs.github.com/en/rest/releases/releases) and [asset API](https://docs.github.com/en/rest/releases/assets). The draft is a transport for the one build. It has no review step. Never overwrite an existing draft or tag.

After upload, push an annotated stable tag targeting that commit. Bind the draft ID, asset ID and archive digest to the tag so Actions can fetch that exact archive without a candidate branch or an untrusted filename lookup. Keep the digest comparison inside the transfer. Final verification does not download the archive. A rebuild on a hosted runner could change the reader's host binding and would repeat validation.

The tag workflow uses a job with draft access to retrieve the package. Restrict npm publishing credentials to the publish job and retain trusted publishing. Avoid running source or package lifecycle scripts with publication credentials. Publish the transferred tarball with `--ignore-scripts`. Only after npm succeeds, remove the temporary staging asset and publish the same draft with the tagged changelog entry. Do not call the full CI workflow from Release. Keep development checks independently runnable.

### 4. Report bounded results

Match the Release run by workflow, tag event and source. Bound observation of run startup, completion and registry visibility. On success check only the target version on npm and the public GitHub Release for its tag. Report the version and links. On failure report the stage, cause, any completed writes and the run or draft identifier when known. A draft alone cannot establish completion.

Use noninteractive credentials and fail clearly if authentication is unavailable. Never retry a write with unknown outcome or replace an occupied target. If npm succeeds before a later step fails, preserve that publication. A recovery of the same run must skip completed writes. A fresh invocation targeting a published version stops during preparation. Retire the separate candidate qualification and confirmation commands. Keep earlier release records intact.

## Risks / Trade-offs

- Reduced regression coverage → Keep inspection and consumer exercises available to developers outside the release. Publish no claim of qualification.
- Draft access or upload fails after the source push → Report the exact partial state. Withhold the tag when handoff is incomplete. Do not delete user-owned refs or drafts.
- The package requires a Mac → Document the required build tools and the packaged reader configuration. Never substitute a plain TypeScript package.
- Accidental publication → Scope the skill to explicit release invocations in the release repository. Exercise tests with simulated remotes and registries.

## Migration Plan

Ship the skill, packaging changes and workflow together. Update usage instructions and remove obsolete links to release reports and separate approvals. Leave old tags, archived reports and candidate refs untouched. For rollback before a new release, revert the coordinated changes together. Once npm accepts a version, preserve that version and use a later fix release for corrections.
