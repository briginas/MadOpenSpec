---
id: 2
type: story
title: "Complete stories through BMAD 7 tickets only"
parent: epic-bmad-7-only
covers: [R16, R17]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md]
after: [1]
refined: true
hitl: false
risk: high
---

# Complete stories through BMAD 7 tickets only

## Description

Developers can connect, inspect and close local tickets using the ownership checks retained by 2.1. The same journey runs in the packaged installation check.

## Requirements

- R17: WHEN connecting, MadOpenSpec shall bind the selected local initiative to the local OpenSpec root.
- R17: IF selection is ambiguous, THEN MadOpenSpec shall require explicit initiative selection.
- R17: IF a caller supplies a retired document flag, THEN the CLI shall reject it before writing.
- R17: WHEN inspecting tickets, MadOpenSpec shall report workflow state separately from dependency readiness without creating plans.
- R17: WHEN checking a ticket, MadOpenSpec shall evaluate every reachable structured prerequisite and epic gate.
- R17: IF required evidence changes during inspection, THEN MadOpenSpec shall withhold readiness.
- R17: WHEN preparing a blocked ticket, MadOpenSpec shall allow creation of its linked change.
- R17: WHEN preparing the same ticket again, MadOpenSpec shall preserve edits to the existing change.
- R17: Before implementation or resume, the apply skill shall require approval and a fresh successful targeted check.
- R17: WHEN OpenSpec confirms archival and synchronization, MadOpenSpec shall mark only the selected ticket plan done.
- R17: IF plan completion fails after verified archival, THEN retry shall resume from the receipt without repeating archival.
- R16: IF migrated ownership evidence conflicts with the selected ticket, THEN MadOpenSpec shall refuse the affected operation.

## Invariants & Boundaries

C1 — Pinned tools. C2 — Local scoped identity and stable snapshots. C3 — Verified archive before completion. Preserve the upgrade checks from 2.1 and the existing OpenSpec input format.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R17 | Two local initiatives sharing an ID, an external tracker, legacy document flags | Explicit selection resolves ambiguity. Invalid inputs leave connection and links untouched | Compare project snapshots before and after each call |
| R17 | Bare entry, detailed leaf and existing plan | Correct sources, raw states and counts, no sprint advice or created plans | Compare text, JSON, summary and epic views, including disconnected status |
| R17 | Sibling, cross-epic and inherited prerequisites, a cycle, an unrelated invalid branch and a concurrent edit | Accurate chains, affected targets blocked or invalid, independent targets still eligible | Compare extraction and targeted checks before and after completion |
| R17 | Blocked ticket prepared twice, edited change, approval absent or outdated | One change with edits intact. Implementation waits for approval and a fresh ready result | Review skill instructions and check the registry and tasks |
| R16, R17 | Migrated active link and a native ticket, failed validation, interruption after archive | No premature completion. Retry preserves the plan body, sibling states and a single archive | Count archive invocations and compare plan and receipt snapshots |
| R16 | Closed migrated link after later specification edits, then a tampered marker | Valid closure remains verifiable. Tampering prevents reuse | Repeat close and check a dependent ticket |

Verify: Follow a blocked ticket through release of its prerequisite, preparation and verified closure, then retry after interruption.

## Notes

High risk of authorizing work on stale records. Repeat the ownership check with an identically numbered ticket in another initiative and confirm that no link transfers.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/epic-bmad-7-only.md
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-9
- verification — _bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md, Ticket workflow
