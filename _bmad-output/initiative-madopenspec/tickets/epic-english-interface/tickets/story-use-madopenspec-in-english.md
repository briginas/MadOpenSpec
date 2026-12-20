---
id: 1
type: story
title: "Use MadOpenSpec in English"
parent: epic-english-interface
covers: [R21, R22, R23, R24, R25, R26]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, openspec/specs/agent-workflow/spec.md, openspec/specs/project-integration/spec.md, openspec/specs/workflow-status/spec.md, openspec/specs/toolchain-setup/spec.md, openspec/specs/story-change-preparation/spec.md]
after: []
refined: true
hitl: false
risk: medium
---

# Use MadOpenSpec in English

## Description

Developers can follow the packaged guide through setup, error recovery and story closure in English. Existing projects keep their languages and automation.

## Requirements

- R21: WHEN a developer invokes a command, MadOpenSpec shall render its own help, labels, progress, next steps and logs in English.
- R22: IF an operation fails, THEN MadOpenSpec shall explain the failure in English in text and supported JSON output.
- R22: WHEN recovery guidance exists, MadOpenSpec shall give those instructions in English.
- R23: The npm package shall use English for MadOpenSpec documentation, examples and skill instructions.
- R23: WHEN requesting a decision, the agent shall localize the question and prose choices to the user's language.
- R24: MadOpenSpec shall retain the existing command syntax, exit statuses, diagnostic codes, JSON fields and machine values.
- R25: MadOpenSpec shall display supplied names, paths, task descriptions and external diagnostics without translation.
- R25: MadOpenSpec shall respect independent conversation and document language settings.
- R26: WHEN upgrading from 0.6.0, MadOpenSpec shall replace unmodified managed skills with their packaged versions.
- R26: WHEN an update succeeds, MadOpenSpec shall record the installed CLI version in the applicable project pins.
- R26: IF a managed skill has local edits, THEN MadOpenSpec shall report the conflicting path before writing files.

## Invariants & Boundaries

- C1 — Explicit version checks
- C2 — Ownership and read-only inspection
- C3 — Archive recovery
- Keep exact skill invocations, project content and historical archives intact. CLI language selection is outside this story.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R21, R23 | Follow the packaged guide in a clean project | English instructions, help, progress and closure reports agree | Installed package journey |
| R22, R24 | Invalid arguments and a missing prerequisite | English diagnostics, unchanged codes and exit statuses, valid JSON where supported | CLI contract tests |
| R23, R25 | Non-English conversation, different document language | Localized choices, exact commands and independent settings | Inspect shipped skills and setup reports |
| R21, R24, R25 | Multilingual titles and tasks, external error text | English labels, original data, stable machine values | Compare text and JSON with input |
| R26 | Preview, apply and repeat a 0.6.0 update | Preview writes nothing, installed skills match the package, pins match the CLI, settings and links survive, retry has no changes | Isolated upgrade test |
| R26 | Locally edited skill | Conflict names the path and leaves the project intact | Snapshot comparison |
| R25 | Existing OpenSpec language preference and agent-supplied foreign text | Setup retains the preference and change creation preserves the supplied text | Configuration and document comparison |
| C1 | Unsupported CLI pin | English recovery advice, no writes | Upgrade refusal test |
| C3 | Retry closure after verified archive | Same archive and plan, no repeated merge | Installed package journey |

Verify: Install the package in isolation, complete a multilingual ticket, then compare the preview and result of upgrading a separate 0.6.0 project.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-english-interface/epic-english-interface.md, Requirements R21–R26
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1, AD-2, AD-7 and AD-10
- specification — openspec/specs/workflow-status/spec.md, Text and JSON interfaces
- specification — openspec/specs/agent-workflow/spec.md, Story progress checklist and Select the next workflow step in chat
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version
- specification — openspec/specs/toolchain-setup/spec.md, Select BMAD languages during setup and English artifact language on fresh OpenSpec setup
- specification — openspec/specs/story-change-preparation/spec.md, English change documents
