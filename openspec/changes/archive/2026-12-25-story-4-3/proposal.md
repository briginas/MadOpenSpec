# Explain active change progress and ownership

## Why

Dashboard users need to know which change belongs to each ticket and how much work remains. A missing registry entry can hide an orphaned change, and a reused story number can attach another initiative's progress to the selected ticket.

## What Changes

- Verify each link against the saved initiative, ticket, registry, change location and marker. Distinguish proven absence from unresolved ownership.
- Count active tasks using the trusted checklist parser. Keep raw BMAD status, task progress and dependency diagnostics separate.
- Recheck each source before reporting. Preserve independent facts when a registry, marker or checklist fails verification.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- [project-integration](specs/project-integration/spec.md) adds ownership and absence checks for native and migrated links during inspection.
- [workflow-status](specs/workflow-status/spec.md) adds active task counts and lifecycle rules for the inspection report.

## Impact

Only the isolated inspection candidate, its native reader, tests and qualification guide change. The report uses existing version 1 fields. The normal build keeps inspection disabled. Existing CLI operations, stored records and recovery procedures stay unchanged.

Story 4.4 verifies closure and recovery evidence. Story 4.5 evaluates readiness and blockers and covers enablement.

## Sources

- [Story 4.3 and verification cases](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/story-explain-active-change-progress-and-ownership.md)
- [Epic ticket index, entry 3](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/tickets.toml)
- [Initiative requirements R34 and R35, constraints C2 and C3](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
- [Epic scope and sequence](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md)
- [Solution design, AD-13 and qualification fixtures](../../../_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md)
- [Existing migration evidence rules](../../specs/change-completion/spec.md)
