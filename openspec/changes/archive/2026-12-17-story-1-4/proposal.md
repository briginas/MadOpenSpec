# Proposal

## Why

Teams can already connect a local BMAD 7 initiative. They need a reproducible way to install the planning tools and check proposed work against accepted OpenSpec behavior before creating that initiative.

## What Changes

- Add explicit BMAD 7.2.1 selection to setup with offline preview and verified planning and full profiles for Codex.
- Attach OpenSpec guidance to the BMAD 7 product manager and product owner. Allow separate conversation and document languages.
- Reuse compatible installations without writes. Reject conflicting selections before installation and preserve the BMAD 6 default.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `toolchain-setup`: Offer an explicit, verified BMAD 7 installation for Codex and preserve existing installations.
- `agent-workflow`: Use accepted specifications when BMAD 7 agents plan requirements and stories.

## Impact

Extend CLI setup, installer dependencies, setup receipts, customization delivery, usage guidance and tests. Preserve the existing connection and ticket lifecycle. Story 1.5 owns backlog migration and story 1.6 owns the fresh-project default and release checks.

## Sources

- [Story 1.4](../../../_bmad-output/planning-artifacts/epics.md)
- [FR4](../../../_bmad-output/planning-artifacts/epics.md)
- [FR-101](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [FR-102](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [FR-103](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [NFR-2](../../../_bmad-output/planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md)
- [AD-1](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-2](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [AD-5](../../../_bmad-output/planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md)
- [Reconcile product plans with current capability specifications](../../specs/agent-workflow/spec.md)
- [Separate tool setup from backlog connection](../../specs/toolchain-setup/spec.md)
