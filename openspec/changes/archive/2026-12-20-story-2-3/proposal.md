# Install and verify the BMAD 7 package

## Why

The CLI already refuses BMAD 6 projects, yet a clean install still brings in BMAD 6.12.4 alongside the aliased 7.2.1 installer. The current package check even requires a legacy planning template and exercises only the default profile.

## What Changes

- **BREAKING** Ship only BMAD Method 7.2.1. Remove core/BMM installation, BMAD 6 profile conversion and workflow customization. Keep read-only refusal and recovery guidance.
- Keep explicit 7.2.1 selection, the planning and full profiles and independent language choices. Verify that setup previews match installation and that repeat runs preserve user settings and timestamps.
- Inspect a clean consumer installation and test both profiles from the candidate tarball. Require the ticket journey from story 2.2 to pass before publication.
- Document the 0.6.0 support boundary and the tagged 0.5.1 migration path in the shipped materials.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `toolchain-setup` — Install both pinned BMAD 7 modules and attach one effective planning rule each to PM and PO.
- `cli-distribution` — Verify the installed dependency tree, archive contents, setup, ticket closure and release checks.

## Impact

Setup, update, installer resolution, the npm manifest and lockfile, packaged assets, tests, release workflows and current documentation change together. Keep the existing project formats, registry, historical releases and archive receipts. The rehearsal stops before publication.

## Sources

- [Epic ticket index](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/tickets/tickets.toml)
- [R14](../../../_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md)
- [R18](../../../_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md)
- [R19](../../../_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md)
- [R20](../../../_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md)
- [AD-10](../../../_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md)
- [Package and release checks](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md)
- [Story 2.3](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/tickets/story-install-and-verify-the-bmad-7-package.md)
