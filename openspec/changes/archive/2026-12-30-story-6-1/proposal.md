# Proposal

## Why

Developers need a visible decision point before Codex acts on a recommendation. In ordinary chat, each question must end the turn even when a choice tool is available.

## What Changes

- Ask ordinary chat questions in text with explicit choices across guide, prepare, apply and close. End the turn and wait for an explicit reply.
- Distinguish choosing a story from authorizing a command. Silence, suggestions and ambiguous replies leave the proposed action pending.
- Preserve localized choices, exact commands, final CLI output and behavior outside ordinary chat.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `agent-workflow` changes how Codex asks for the next workflow step and when it may act on a reply.

## Impact

The four packaged skills and their project copies, usage guide, managed update recognition and regression tests are affected. Existing CLI commands, version pins, dependency checks and archive rules stay unchanged.

## Sources

- [Story 6.1](../../../_bmad-output/initiative-madopenspec/tickets/epic-explicit-chat-decisions/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-explicit-chat-decisions/tickets/tickets.toml`
- [Epic 6 requirements R5–R7, R23 and R38–R40](../../../_bmad-output/initiative-madopenspec/tickets/epic-explicit-chat-decisions/epic-explicit-chat-decisions.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-explicit-chat-decisions/epic-explicit-chat-decisions.md`
- [Architecture decisions AD-1 and AD-2](../../../_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md)
  - Project path `_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md`
- [Accepted chat and reporting rules](../../specs/agent-workflow/spec.md)
  - Project path `openspec/specs/agent-workflow/spec.md`
- [Managed update rules](../../specs/project-integration/spec.md)
  - Project path `openspec/specs/project-integration/spec.md`
- [Story acceptance criteria](../../../_bmad-output/initiative-madopenspec/tickets/epic-explicit-chat-decisions/tickets/story-confirm-workflow-actions-in-ordinary-chat.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-explicit-chat-decisions/tickets/story-confirm-workflow-actions-in-ordinary-chat.md`
