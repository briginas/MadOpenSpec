# Design

## Context

Story 2.1 already rejects live BMAD 6 projects and protects incomplete upgrades. The remaining document branches in connection, dependency inspection, status, creation and close still share types and fixtures with the supported ticket path. AD-9 narrows these operations to local BMAD Method 7.2.1 and OpenSpec 2.1.1.

## Goals / Non-Goals

Keep the existing public ticket contracts and verify the same owner from connection through closure. Preserve the schema 3 connection, registry, original migration anchors, canonical change input and archived files. Existing BMAD plans remain optional.

Story 2.3 owns the installer, profiles, package dependency tree and release pipeline. External trackers, conversion, automatic approval and changes to historical evidence are outside this change.

## Decisions

### Resolve the owner before interpreting progress

Use the existing Method interface and local path guards in connection and disconnected discovery. A saved selection takes precedence. Require an explicit initiative when more than one candidate exists. Reject the four retired flags during argument parsing, including in otherwise valid calls. A document fallback could silently select a second project with the same numbered story.

Keep the ticket reader, snapshot and plan writer separate. Move numeric ID comparison and shared types to their consumers before removing the adapter switch and the document reader. Preserve the YAML frontmatter parser, Markdown reference checks and migration guidance for removed OpenSpec requirements. These serve the supported workflow independently of the old backlog parser.

### Derive progress and permission independently

Build the status views from one report. Expose the initiative index and each ticket’s own index, leaf, plan and raw state. Keep the inert sprint placeholder so existing schema 1 consumers can still deserialize reports. An absent plan is normal. Conflicting plan evidence produces a diagnostic.

Resolve structured references and inherited gates in the selected initiative. Walk every reachable edge, including those beyond a completed ticket. Preserve blocking chains and isolate unrelated graph errors. A full extraction error alone cannot decide a targeted check. Recheck the connection, migration guard, ticket tree including absent files, registry and relevant completion evidence before returning readiness. A cached result could miss a newly created plan or replaced marker.

### Reuse one verified change

Use the selected epic index as the input source, derive the leaf and scoped key and compare them to the registry. For migrated links, also verify the original marker using the preserved migration evidence. Rewriting that marker for the current index would invalidate prior receipts. Reject conflicting identities even if the numeric ID, title or change directory matches.

Keep the write lock and existing creation phases. Retry a verified interrupted creation with matching input by filling missing files only. Preserve edits to active changes. Dependencies govern implementation, so preparation and recovery remain available. The skills require approval of the current scope and a fresh targeted ready result before each start or resume. PM and PO own planning corrections.

### Commit completion in two steps

Verify ownership, artifacts, nonempty completed tasks and strict validation before archive. Persist the archiving snapshot before invoking OpenSpec. Verify synchronization, marker, archive files and counts and persist the receipt before writing a plan. Recheck the destination and preserve an existing plan’s body and metadata or create the minimal plan at a verified empty destination. Confirm the selected ticket is done before recording closure.

| Evidence on retry | Allowed action |
| --- | --- |
| Uncertain archive outcome | Stop for recovery and preserve the evidence. |
| Verified receipt and pending write | Recheck required main spec hashes and ownership, finish only outstanding writes and confirm closure. |
| Verified closed link | Recheck the original archive, receipt, counts and current done plan. Later main spec edits alone do not invalidate closure. Return without writes. |
| Substituted marker or ticket | Refuse reuse, closure and dependent readiness for the affected branch. |

## Risks / Trade-offs

- Losing coverage during removal → Port shared fixtures first and compare source snapshots and archive call counts. Keep negative legacy metadata cases for the upgrade guard.
- Changed skill files on upgrade → Recognize prior shipped hashes and test that locally edited files survive a refused update.
- Divergence between installed and development CLIs → Run the candidate only in disposable projects and exercise a packed consumer. Compare the six original migrated receipts in a repository copy.

## Migration Plan

Existing BMAD 7 projects follow the update path from 2.1 without a format conversion. Replace document arguments with initiative selection and pass the owning index in change input. New BMAD 6 migrations still require 0.5.1. Pending operations require the originating CLI. If verification fails, discard the isolated candidate and retain the original installation and evidence.
