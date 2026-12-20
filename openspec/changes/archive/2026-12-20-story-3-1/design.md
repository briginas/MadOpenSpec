# Design

## Context

MadOpenSpec 0.6.0 assembles reports from typed states and free text. Shared diagnostics reach both terminal output and JSON. Some messages include paths, ticket titles, task descriptions or child process output. The package also installs workflow instructions that update verifies against known release content.

## Goals / Non-Goals

Keep one English CLI vocabulary across all commands and preserve data at the point where it enters a message. Leave archived changes, completed tickets, third-party tools and the user's language choices untouched. This change adds no locale flag or translation service.

## Decisions

### Translate messages where they originate (R21, R22, R24)

Edit the strings produced by command handlers, validation, adapters and report formatters. Keep reused state labels in their current shared mappings. Use “story” for BMAD work, “change” for OpenSpec work and “task” for checklist entries. Distinguish “all tasks complete” from “closed”, and dependency readiness from workflow progress.

A final pass over rendered output could alter identifiers or external errors. Keep interpolated values intact. Compare JSON structurally, allowing differences in prose such as `message`, `nextStep` and `summary.nextSteps`. Preserve the existing stdout and stderr routing, color rules, task order and markers.

### Keep the language choices independent (R23, R25)

Document that BMAD settings control agent conversation and document generation. Author skill examples in English and explicitly localize prose at interaction time. Keep literal commands and identifiers exact. The CLI checklist remains verbatim in agent reports. Existing OpenSpec settings and input supplied to change creation retain their own language.

### Recognize a clean 0.6.0 installation (R26)

Before changing the three skill files, verify their bytes against the installed 0.6.0 package. Include their original digests in the existing per-skill allowlist. Add 0.6.0 to supported update sources alongside 0.5.0 and 0.5.1. A version match alone cannot establish that a file is unmodified. Keep conflict checks ahead of all writes.

## Risks / Trade-offs

- Scripts matching previous prose can fail. Document the change and point readers to JSON codes and state fields.
- A blanket character ban would reject valid multilingual data. Restrict the automated Cyrillic check to MadOpenSpec-owned message literals and shipped prose. Exercise dynamic data separately with non-English fixtures and quoted external errors.
- Tests using the current release as both source and target can miss version regressions. Use distinct source and target pins and verify the installed skill contents after update.

## Migration Plan

Target 0.7.0 for the package checks. Test the candidate only in disposable projects. Compare 0.6.0 snapshots before and after preview, verify updated pins and skills, then repeat the update. A locally changed skill must block writes. Preserve upgrade tests for both 0.5.x versions.

Maintainers should back up the project before updating. If a rollback is needed, restore the matching pre-update snapshot and CLI together. Keep the existing migration recovery procedure for unfinished migrations. Releasing the package and updating this repository's installed environment are separate operations.
