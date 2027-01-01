# Proposal

## Why

The usage guide invites replies by number, but the four skills do not consistently show option numbers. A developer needs to know exactly which choice a short reply selects.

## What Changes

- Number each alternative from 1 on a separate line in ordinary chat, including story selection and repair clarification.
- Accept one displayed number for the pending question alongside exact commands and unambiguous text replies.
- Ask again with numbered choices after an invalid or ambiguous selection. A number from a resolved or cancelled question grants no permission.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `agent-workflow` covers the presentation and interpretation of ordinary chat choices in guide, prepare, apply and close.

## Impact

Update the four distributed skills, their project copies, the usage guide and regression tests. Preserve checks before execution, final CLI reports and input behavior outside ordinary chat. No CLI, storage, dependency or release changes are planned.

## Sources

- [Story 10.1](../../../_bmad-output/initiative-madopenspec/tickets/epic-numbered-chat-choices/tickets/tickets.toml)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-numbered-chat-choices/tickets/tickets.toml`
- [R23](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R38](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R39](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R40](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R76](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R77](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [R78](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md)
  - Project path `_bmad-output/initiative-madopenspec/initiative-madopenspec.md`
- [Source](../../../_bmad-output/initiative-madopenspec/tickets/epic-numbered-chat-choices/tickets/story-answer-workflow-questions-by-number.md)
  - Project path `_bmad-output/initiative-madopenspec/tickets/epic-numbered-chat-choices/tickets/story-answer-workflow-questions-by-number.md`
