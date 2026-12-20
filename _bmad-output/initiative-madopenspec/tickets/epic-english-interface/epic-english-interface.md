---
type: epic
title: English interface
parent: initiative-madopenspec
covers: ["R21", "R22", "R23", "R24", "R25", "R26"]
sources: ["_bmad-output/initiative-madopenspec/initiative-madopenspec.md"]
companions: ["_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md"]
after: []
refined: true
status: done
risk: medium
---

# English interface

## Description

The published guide already uses English. The CLI still requires Russian to interpret progress and recover from errors.

## Outcome

Developers can complete the documented workflow in English with a multilingual backlog.

## Requirements

- R21: MadOpenSpec shall present its CLI help, reports, progress and operational logs in English.
- R22: IF a command fails, THEN MadOpenSpec shall provide its diagnostics and recovery guidance in English, including prose in JSON reports.
- R23: MadOpenSpec shall ship English public documentation, examples and workflow instructions while keeping agent prompts responsive to the user's language.
- R24: MadOpenSpec shall preserve command syntax, exit codes, error codes, JSON structure and machine-readable values across the language change.
- R25: MadOpenSpec shall preserve project language settings, user data and external tool output in their original languages.
- R26: WHEN upgrading a supported BMAD 7 project from 0.6.0, MadOpenSpec shall refresh unmodified managed skills without overwriting local edits.

## Constraints

- C1 — Keep version checks and recovery guidance.
- C2 — Preserve local edits and verified links.
- C3 — Retain archive evidence and retry behavior.

## Story Coverage Matrix

| Story | Outcome | Requirements | Constraints |
| --- | --- | --- | --- |
| 3.1 | Use the English package from setup or upgrade through closure | R21, R22, R23, R24, R25, R26 | C1, C2, C3 |

## Done when

- A clean installation completes the documented journey with English output, including a failed command and recovery.
- Text and JSON checks show the same ticket data and preserve non-English literals.
- A 0.6.0 installation upgrades once. Local edits cause a conflict before writes.

## Boundaries

Exclude locale selection for the CLI, translation of project data, third-party changes, historical rewrites and publication.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements R21–R26
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, AD-1, AD-2, AD-7 and AD-10
- specification — openspec/specs/agent-workflow/spec.md, Story progress checklist and Select the next workflow step in chat
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version

## Notes

- Decision: 2026-12-20 — One story covers the installed workflow. Both prior epics shipped, so no outstanding prerequisite gates this work.
- Decision: 2026-12-20 — Replace the accepted Russian progress heading through the linked change. Keep the checklist markers and original task descriptions.
- Risk is medium because a change to machine values or managed skill recognition could disrupt existing projects.
