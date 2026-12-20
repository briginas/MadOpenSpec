# Complete stories through BMAD 7 tickets only

## Why

The CLI rejects live BMAD 6 projects but still carries a second path for discovering documents, reading dependencies and writing sprint state. Using the selected repository initiative throughout prevents a reused story number or stale document from authorizing work on another ticket.

## What Changes

- **BREAKING** Remove document discovery, the BMAD 6 workflow adapter and sprint writes. Reject `--epics`, `--sprint-status`, `--bmad-manifest` and `--story-file` before any write.
- Resolve a local initiative automatically when unique. Keep explicit selection and local OpenSpec root support.
- Report progress and readiness separately from the same ticket evidence. Allow blocked tickets to be prepared and require current approval and a fresh targeted check for implementation.
- Verify native and migrated ownership on reuse. After OpenSpec confirms synchronization and archival, complete only the selected plan and resume interrupted writes from the receipt.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-integration` — Connect one repository initiative, reject retired flags and preserve scoped ownership.
- `story-dependencies` — Evaluate structured prerequisites and inherited gates against a stable ticket snapshot.
- `workflow-status` — Keep schema 1 and all status views consistent for disconnected and connected ticket stores.
- `story-change-preparation` — Validate the owning index and automatic leaf and preserve edits when preparing blocked tickets.
- `change-completion` — Write only the verified ticket plan after synchronization and recover from the recorded receipt.
- `agent-workflow` — Guide all four skills through scoped tickets, approval, fresh checks and verified completion.

## Impact

CLI users and the four shipped skills must use initiative paths and ticket indexes. Keep the existing change input format, schema 1 status and registry, schema 3 connection, and archive receipts. Preserve the upgrade and recovery rules from story 2.1.

The installed package check will exercise the ticket workflow in isolation. Installer selection, dependency removal and release pipeline changes belong to story 2.3.

## Sources

- [Epic ticket index](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/tickets/tickets.toml)
- [Story 2.2](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/tickets/story-complete-stories-through-bmad-7-tickets-only.md)
- [R16](../../../_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md)
- [R17](../../../_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md)
- [AD-9 — Use one ticket source](../../../_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md#ad-9--use-one-ticket-source)
- [Ticket workflow verification](../../../_bmad-output/initiative-madopenspec/tickets/epic-bmad-7-only/architecture.md)
