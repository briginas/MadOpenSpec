## Context

Story 1.1 (FR1) introduces a shared interface while retaining the accepted behavior of MadOpenSpec 0.4.0. The current Markdown parser and YAML writer already handle BMAD 6.12.4. Dependency fields, sprint keys, status values and source paths also appear in workflow code. These details would otherwise need separate changes in each command when another format arrives.

## Goals / Non-Goals

Keep document knowledge in one implementation and let the workflow evaluate evidence. Preserve the existing CLI and persisted data, including partial results on malformed input. Exclude BMAD 7 formats, version negotiation, migrations, setup changes and releases.

## Decisions

- Define a typed adapter with one BMAD 6 implementation. Keep discovery and document validation available before connection. Expose story and epic identities, source paths, dependency declarations with field locations, and exact status keys and values. Keep YAML nodes and Markdown field grammar private to the implementation. A plugin loader or a new persistent schema would add complexity before a second format exists.
- Keep tracked byte reads and source rechecks in the workflow. Preserve the hash of the original bytes, independent failures for backlog and sprint, and empty epics for status. A single eager project load would lose partial diagnostics and make extraction depend on sprint data. The adapter reports declared edges. MadOpenSpec validates the graph, checks reachable prerequisites, computes workflow states and verifies closed links (AD-1, AD-4).
- Reuse the same source and status evidence for link creation, consistency checks and closure. Keep registry schema 1, markers, canonical hashes and phase transitions in MadOpenSpec (AD-3). Separate a read-only completion check from guarded writes. Retain the project lock, path checks, snapshots and atomic replacements (AD-5). Only a confirmed archive and persisted receipt authorize completion. A retry verifies that receipt before finishing pending records (AD-6).

## Risks / Trade-offs

- Changing read order can change error precedence or hide incomplete data. Compare text, JSON and exit codes against the installed 0.4.0 CLI in isolated fixtures, including invalid data.
- Concurrent edits and interrupted writes can leave different records pending. Exercise source conflicts, optional story files and recovery through the existing close tests and focused adapter tests.
- The interface reflects today's evidence. Revisit identity and source representation when the next story defines ticket semantics.

## Migration Plan

No project conversion is required. Reverting the code leaves existing links, checksums and completion receipts readable by 0.4.0.
