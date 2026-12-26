# Design

## Context

The standard build ships the portable CLI. The inspection builder stages a private package on macOS, with a native reader and an inspection-only project pin of 0.7.1. The release workflow currently packs on Ubuntu after a tag push. Approval of a specific macOS archive before tagging requires a handoff from the qualified Mac to that workflow.

## Goals / Non-Goals

**Goals**

- Ship a single npm archive that keeps ordinary commands available on Ubuntu and enables read-only inspection on the qualified Mac configuration.
- Verify one immutable archive from source commit through npm and the active installation.
- Preserve project evidence during explicit upgrade and match installed inspection results to trusted native and migrated project references.

**Non-Goals**

- Dashboard integration, additional readers or a wider platform matrix.
- Automatic project updates and changes to report schema 1.

## Decisions

### Package the native reader at release preparation

Keep the portable build for routine development and Ubuntu CI. Reuse the Mac staging build to compile the native reader once with the system toolchain, verify its ad hoc signature and executable mode, and pack the release staging directory with lifecycle scripts disabled. The release package contains one reader, the launcher, the decoder, the example reports and the normal CLI assets. The entry selects inspection before importing ordinary workflow code. Document the release staging command and the installed package in the English guide and changelog.

On the tested Mac, bind reader execution to the recorded architecture, Darwin kernel, Node runtime, digest and mode. Retain the reader's local APFS requirement. Unsupported hosts must return the established refusal before spawning a reader. An unsuitable packaged reader must return its existing diagnostic. Approval covers the specific tested deployment, including the host and signing provenance.

### Keep workflow updates and inspection compatibility independent

Add 0.7.1 to the explicit workflow upgrade route. Check the update against native and migrated 0.7.1 fixtures with applicable setup receipts, preserving project languages, selection, links, archived evidence and managed-skill conflict handling. The inspection selector admits the 0.8.0 project pin with the qualified connection schema, registry schema, BMAD store and OpenSpec layout. Keep missing and unsupported pin diagnostics and live legacy and recovery checks. A connected 0.7.1 project with a matching old setup receipt must still receive `VERSION_MISMATCH` from the public inspector.

### Bind the approved tarball to the source tag

Create a clean source commit before packing. Qualify its single archive on Mac and Ubuntu, record the source and build provenance, package SHA-512, reader SHA-256 and mode, installed checks, compatibility and limit evidence, and obtain the maintainer's explicit approval after consumer review. Keep the candidate and approval evidence together.

Transfer the approved archive and evidence in a dedicated Git commit referenced by a candidate branch outside the main source tree. Put the candidate commit ID and approved SHA-512 in the annotated `v0.8.0` tag, which points to the source commit. The workflow reads the candidate files as Git blobs from the pinned commit. A branch movement, missing evidence, tag/version mismatch, source mismatch or digest mismatch stops the release. Transfer the artifact only after approval. Keep the candidate reference available for workflow retries.

Retain the source CI check and verify both installed BMAD 7 profiles, legacy refusal, closure and inspection refusal on Ubuntu against the approved tarball. Pass the approved digest independently to the jobs that download the checked artifact. Check the bytes before npm publishing via the existing GitHub Actions trusted publisher and before comparing registry integrity. Create the GitHub Release after the registry match. For retries after npm accepts the archive, use a matching registry result to finish release verification. Any mismatch requires investigation.

### Preserve installation and closure evidence

Keep the 0.7.1 private trial intact. Before replacing the global public CLI, retain a separate ordinary installation of npm 0.7.1 for the workspace pinned to that version. Verify 0.8.0 by installing the public npm version into the active profile, checking the resolved binary and reader, and following the trusted launch instructions against an updated isolated project. Close the linked change in the original repository with the compatible installed CLI after recording verification. Keep the release tag on the tested source commit and capture closure in a subsequent commit.

## Risks / Trade-offs

- The artifact transfer needs a source ref and a separate candidate ref. Binding the tag to the candidate commit and digest keeps retries tied to the approved bytes.
- The candidate's ad hoc signature is only one part of local verification. Record the toolchain and installed file identity with the qualification evidence and require the consumer to trust the deployment and launcher separately.
- Ubuntu verifies refusal and the portable workflow. Use the qualified Mac to establish successful reader behavior, report parity and the resource envelope.
- A new artifact or target combination requires new qualification and approval. Use the preserved 0.7.1 installation and project backups if activation fails.
