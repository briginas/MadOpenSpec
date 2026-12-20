# Design

## Context

The 0.5.x connection pins original ownership in schema 3 while the schema 1 registry records live ticket paths and original sources. Conversion used a separate publication journal. See [the proposal](proposal.md).

## Goals / Non-Goals

Preserve both identities across the update and guard all supported project commands. Keep document adapter cleanup, installer removal, dependency changes and release automation in their separate stories. This story's refusal rules take precedence over earlier BMAD 6 workflows.

## Decisions

- Check pending evidence before CLI pins and recheck under the lock and during readiness inspection. An entry check alone would miss a concurrent migration. Inspect only current installation and connection metadata so archived files cannot trigger refusal.
- Retain the read guard independently of conversion. Replaying a journal requires the CLI that created it. Profile backups have separate recovery instructions.
- Plan writes before replacement and repeat planning under lock. Recognize both prior releases explicitly and use the package version as the target. Preserve migration anchors in place because regenerating them from the registry could legitimize a substituted link.
- Verify migrated changes using the original marker source and current scoped ticket. Keep the existing distinction between pending and closed receipts so later main spec updates do not invalidate historical closure.

## Risks / Trade-offs

- A converter-generated test could hide a regression in the reader. Use fixed post-conversion evidence and test one corruption at a time.
- Synthetic records may miss historical differences. Compare all six receipts and archives on a disposable project copy, keeping the live connection pinned.

## Migration Plan

Back up before changing versions. Finish interrupted work with the originating CLI or restore matching BMAD 6 sources before abort. For new migrations follow the tagged 0.5.1 procedure. Verify the resulting initiative, preview and apply the 0.6.0 update, then compare progress and blockers. Retain the backup and previous CLI for restoration.
