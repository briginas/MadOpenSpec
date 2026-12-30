# Proposal

## Why

A completed checklist can hide a defect. Developers need to request a repair in the same active change and decide separately when to close it.

## What Changes

- Let a developer describe a defect in a normal apply request after `all_done`. Recheck ownership, approval and readiness. Reopen only the task that clearly covers the unchanged criterion and resume the same change.
- Ask about unclear matches. Route changed outcomes through BMAD and prepare for renewed approval.
- Verify the original failure and project checks. Cancel any previous closure offer on a repair request. Where independent review applies, wait for a passing recheck and then explicit user acceptance before offering closure once.
- Keep the decision to close separate from accepting the repair.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `agent-workflow` covers the first checkbox edit, confirmation of the pending task, repair verification and the conditions for offering closure.

## Impact

Update the packaged and project copies of `mad-openspec-apply`, recognize the original 0.8.1 apply skill during managed updates and add regression coverage. Keep the existing CLI contracts, upstream skills, pins, ticket records and archive procedure. No Dashboard integration or release work is required.

## Sources

- [Story 7.1](../../../_bmad-output/initiative-madopenspec/tickets/epic-rework-after-all-done/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-rework-after-all-done/tickets/tickets.toml`
- [Epic 7](../../../_bmad-output/initiative-madopenspec/tickets/epic-rework-after-all-done/epic-rework-after-all-done.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-rework-after-all-done/epic-rework-after-all-done.md`
- [Initiative R5–R7, R26, R38–R47 and C1–C3](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [Repair brief RW-8 through RW-13](../../../_bmad-output/initiative-madopenspec/brief-rework-after-all-done/brief-rework-after-all-done.md)
  - Project path `_bmad-output/initiative-madopenspec/brief-rework-after-all-done/brief-rework-after-all-done.md`
- [Product requirements FR-105 through FR-107](../../../_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md)
  - Project path `_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md`
- [Architecture AD-1 through AD-4 and AD-9](../../../_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md)
  - Project path `_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md`
- [Accepted agent workflow](../../specs/agent-workflow/spec.md)
  - Project path `openspec/specs/agent-workflow/spec.md`
- [Targeted readiness](../../specs/story-dependencies/spec.md)
  - Project path `openspec/specs/story-dependencies/spec.md`
- [Project checks and closure](../../specs/change-completion/spec.md)
  - Project path `openspec/specs/change-completion/spec.md`
- [Managed updates](../../specs/project-integration/spec.md)
  - Project path `openspec/specs/project-integration/spec.md`
- [Story 7.1 acceptance criteria](../../../_bmad-output/initiative-madopenspec/tickets/epic-rework-after-all-done/tickets/story-resume-an-active-change-after-an-explicit-return-for-repair.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-rework-after-all-done/tickets/story-resume-an-active-change-after-an-explicit-return-for-repair.md`
