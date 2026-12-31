# Design

## Context

The 8.1 release preparation review binds a diff, a public baseline and a source commit. The inspection builder and installed harnesses already exercise the packaged CLI. Qualification needs to connect those operations to the same source and archive and preserve evidence for a later session.

## Decisions

- Verify the original review and the current Git and npm evidence before cloning. Run checks in disposable checkouts of the full reviewed commit and use an isolated Python environment and tool caches. Preserve one Mac build, identified by both archive digests. Cross-host transfer includes the local attempt manifest and provenance. Verify against the original manifest digest communicated independently of the transfer.
- Keep qualification commands in the repository release skill. Reuse the Mac harness and installed package checks, and capture Ubuntu process tracing around the candidate inspection invocation. Record command logs and measured limits. The Mac audit procedure supplies additional evidence from process-scoped observations and manual checks.
- Require explicit maintainer confirmation of the exact audit evidence after review. Bind that evidence and both platform records to the attempt. Save a generated local report and return its digest for later verification. Resume is read-only and rechecks the original review, relevant Git refs and npm state, the retained files, the audit and the report before identifying the next step.
- Stop or consumer review is a separate choice after qualification. A stop, silence or resume leaves approval pending. The qualification scripts perform no release-side writes.

## Risks and trade-offs

- Platform and tracing tools may be unavailable. Report which check or evidence is missing and keep the attempt blocked.
- Matching archive bytes can occur across distinct builds. Bind platform records, the report and audit evidence to the reviewed commit and attempt.
