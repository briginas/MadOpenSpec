# Identify stories in a partially readable backlog

## Why

AI Agent Dashboard needs to show which tickets still belong to the saved initiative when part of its backlog is unreadable. Reused story numbers can attach another initiative's progress to a ticket, and treating an unreadable plan as absent can send a story back to backlog.

## What Changes

- Extend the isolated `inspect` candidate to report ordered epics, indexed tickets, verified sources and raw BMAD states for the saved initiative.
- Resolve declared prerequisites and inherited gates from the same observations. Distinguish confirmed empty lists from uncertain lists.
- Recheck the evidence before emitting results. Keep verified fields when a source fails locally and exercise a real `partial` response in the installed candidate.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- [workflow-status](specs/workflow-status/spec.md) adds inspection requirements for identity, plan evidence and partial results.
- [story-dependencies](specs/story-dependencies/spec.md) adds inspection requirements for resolving structured declarations.

## Impact

The change affects the qualification package in `scripts/inspection/`, its native reader, fixtures and tests. The report stays at schema version 1. Normal builds keep inspection disabled. Existing workflow commands, project records and BMAD plans stay unchanged.

Story 4.3 verifies links and progress, 4.4 verifies closure and 4.5 evaluates readiness and blockers. This change makes no release or platform support claim.

## Sources

- [Story 4.2 and verification cases](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/story-identify-stories-in-a-partially-readable-backlog.md)
- [Epic ticket index, entry 2](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/tickets.toml)
- [Initiative requirements R27, R32–R35 and constraint C2](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
- [Epic scope and sequence](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md)
- [Solution design, AD-12 and AD-13](../../../_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md)
