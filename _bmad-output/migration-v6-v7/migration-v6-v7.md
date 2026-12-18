---
type: migration
title: MadOpenSpec migration from BMAD 6.12.4 to 7.2.1
status: done
created: '2026-12-18'
---

# MadOpenSpec migration to BMAD 7.2.1

## Scope and decisions

- **Sources.** The configured planning folder contains one PRD, one architecture document, their two memory logs and the epic backlog. Implementation contains one sprint file. These six files account for the entire output tree. No separate story files, additional sources, retrospectives, action items, loose work or pre-release specs were found.
- **Repository.** Keep one local initiative in the existing repository. The CLI supports the repo store. No workspace, separate history or remote writes are needed. Use Git moves and local commits per applicable migration step. Exclude the journal and backups.
- **Backup.** `.v6-v7-migration-backup-20261218-1359/` holds the verified BMAD 6 installation, skills, settings and output after the CLI update. The original CLI and checkout were also saved separately before the update.
- **Versions and settings.** Use the published MadOpenSpec 0.5.0, BMAD 7.2.1 planning and OpenSpec 2.1.1. Retain Developer, Russian conversation, English documents, the project name and the output folder. Carry planning guidance to the PM and PO. Set the local active initiative to `initiative-madopenspec`. Keep personal overrides outside Git.
- **Grouping.** Both dated documents describe MadOpenSpec. Keep both versions and their memory logs together in one initiative. No older versions need archiving.
- **Build records.** All stories and the epic are done. No work needs finishing or folding. Keep the full criteria in entries and create minimal done plans for stories 1.1–1.6. All six lack BMAD build records and trustworthy baseline revisions. Preserve the OpenSpec evidence separately.
- **Epic completion.** Retain BMAD 6 compatibility, inspect and complete local BMAD 7 tickets through OpenSpec, preserve all six links and dependency decisions during explicit migration, and verify setup for both versions.

## Moves under `_bmad-output/`

Rename `planning-artifacts/` to `initiative-madopenspec/`. Flatten the grouping folders and keep both dated folders intact. Adjust live links and metadata.

| Original | Destination inside the initiative |
| --- | --- |
| `planning-artifacts/prds/prd-MadOpenSpec-2026-12-16/prd.md` | `prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md` |
| `planning-artifacts/architecture/architecture-MadOpenSpec-2026-12-16/ARCHITECTURE-SPINE.md` | `architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md` |
| Both sibling `.memlog.md` files | Beside the respective document, unchanged |
| `planning-artifacts/epics.md` | `archive-v6/epics.md`, unchanged |
| `implementation-artifacts/sprint-status.yaml` | `archive-v6/sprint-status.yaml`, unchanged |

Create the initiative and epic envelopes, both ticket indexes and the six plans. Keep empty `backlog/` and `archive/` at the store root. Only MadOpenSpec may update the connection and registry through its explicit finish command.

## Epic 1 · BMAD 7 Support

Each row identifies one story in `tickets/epic-bmad-7-support/tickets/tickets.toml`. The table records the expected state on both sides of migration.

| ID | Original sprint key | Change | After | Status | Tasks | Dependency check |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | `1-1-extract-the-bmad-6-adapter` | `story-1-1` | None | done, closed | 5/5 | ready |
| 1.2 | `1-2-connect-and-inspect-a-bmad-7-backlog` | `story-1-2` | 1.1 | done, closed | 10/10 | ready |
| 1.3 | `1-3-complete-a-bmad-7-story-through-openspec` | `story-1-3` | 1.2 | done, closed | 10/10 | ready |
| 1.4 | `1-4-install-bmad-7-and-configure-planning` | `story-1-4` | 1.3 | done, closed | 11/11 | ready |
| 1.5 | `1-5-migrate-a-connected-bmad-6-project` | `story-1-5` | 1.4 | done, closed | 11/11 | ready |
| 1.6 | `1-6-default-new-projects-to-bmad-7` | `story-1-6` | 1.5 | done, closed | 8/8 | ready |

## References outside the store

These line numbers refer to the pre-migration checkout. Archive proposals and markers retain historical paths because the closure receipts protect them. The setup test uses independent fixture paths. The CLI owns its configuration and preserves original source evidence in its registry.

| File | Lines |
| --- | --- |
| `.mad-openspec/config.json` | 7, 8 |
| `.mad-openspec/registry.json` | 5, 45, 89, 133, 175, 221 |
| `openspec/changes/archive/2026-12-16-story-1-1/.mad-openspec-link.json` | 4 |
| `openspec/changes/archive/2026-12-16-story-1-1/proposal.md` | 28, 29, 30, 31 |
| `openspec/changes/archive/2026-12-17-story-1-2/.mad-openspec-link.json` | 4 |
| `openspec/changes/archive/2026-12-17-story-1-2/proposal.md` | 31, 32, 33, 34, 35 |
| `openspec/changes/archive/2026-12-17-story-1-3/.mad-openspec-link.json` | 4 |
| `openspec/changes/archive/2026-12-17-story-1-3/proposal.md` | 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42 |
| `openspec/changes/archive/2026-12-17-story-1-4/.mad-openspec-link.json` | 4 |
| `openspec/changes/archive/2026-12-17-story-1-4/proposal.md` | 30, 31, 32, 33, 34, 35, 36, 37, 38 |
| `openspec/changes/archive/2026-12-18-story-1-5/.mad-openspec-link.json` | 4 |
| `openspec/changes/archive/2026-12-18-story-1-5/proposal.md` | 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43 |
| `openspec/changes/archive/2026-12-18-story-1-6/.mad-openspec-link.json` | 4 |
| `openspec/changes/archive/2026-12-18-story-1-6/proposal.md` | 31, 32, 33, 34, 35, 36, 37, 38 |
| `test/setup.test.ts` | 82, 87 |

## Rehearsal on a separate copy

The published 0.5.0 CLI completed the explicit migration on a copy. All six story IDs, archive paths, markers, input hashes, receipts, closed phases and dependency checks matched. The comparison verified 51 archived file hashes, 55 completed tasks and five dependency edges. All eight OpenSpec specifications passed strict validation.

A clean checkout with Git line ending normalization changed the installed BMAD brainstorming CSV and caused a setup conflict. Pin `.agents/skills/bmad-brainstorming/assets/brain-methods.csv` to `text eol=crlf` in the root `.gitattributes` to preserve the published asset. A second checkout with that rule passed setup verification. Leave upstream skill contents byte-for-byte intact, including their whitespace.

The pre-upgrade project and CLI archives passed SHA-256 verification. The extracted 0.4.0 CLI produced the original status report on the restored checkout.

## Approval

The maintainer approved the single-repository plan, document moves, completion criteria and local commits on 2026-12-18. No additional sources were requested.

## Working repository verification

The installed MadOpenSpec 0.5.0 CLI completed the explicit begin and finish sequence. Both previews matched the rehearsal. The connection now selects `_bmad-output/initiative-madopenspec` with BMAD 7.2.1 planning and OpenSpec 2.1.1.

| BMAD checklist | Verified result |
| --- | --- |
| 1. Source inventory | All six source files accounted for. The two tracking files and both memory logs match the originals byte for byte. |
| 2. Document structure | Both dated folders retain their original names and contain matching main files. Empty archive and backlog folders contain placeholders. |
| 3. Versions | One PRD and one architecture version retained. The document bodies match after accounting for link destinations. |
| 4. Ticket status | The native ticket reader returned success for one repo initiative, one completed epic and six done stories. The loose backlog is empty. |
| 5. Plan joins | All six lookups resolved to the expected plan by ID. There are no separate epic story files. |
| 6. Status and history | One refactor and five feature plans retain done status. Stories 1.1–1.6 have no recorded baseline revision. The optional retrospective has no report. |
| 7. Requirements | All 13 requirement IDs have entry coverage. The six release requirements map to stories 1.1–1.6. Each entry retains its original acceptance criteria. |
| 8. Pre-release specs | The BMAD fold check found no folders to convert and no problems. No unresolved capability IDs remain. |
| 9. Live paths | All 81 local references checked in live documents and plans resolve. Historical paths remain in archived material. |
| 10. Active initiative | The personal override selects `initiative-madopenspec`. The output folder resolves to the repository store. |
| 11. Module settings | No other module paths required remapping. The PM and PO both reference the updated planning instructions. |
| 12. Repository | One Git repository tracks the store. A clean checkout preserved installed assets and reproduced the setup and status reports. |
| 13. Backup | Compared the original BMAD installation and output with the ignored backup. No backup, private configuration, environment or migration journal entered Git. |
| 14. Decisions and results | Scope, approval, moves, external references, missing history and checks are recorded here. |

### MadOpenSpec and OpenSpec

The table above matched the installed CLI reports before the upgrade, after the CLI update on BMAD 6 and after migration. All six changes retained their original IDs, input hashes, archive paths and full closure receipts. All 51 archived file hashes matched, including six link markers. The entire OpenSpec tree was unchanged. All eight main specs passed strict validation.

Dependency extraction and all six story checks preserved the five direct dependencies, ready decisions and empty blocker lists. BMAD 7 also reports empty epic gates. All 55 tasks remain complete. Progress queries returned the expected `CHANGE_NOT_ACTIVE` for each already closed change. Setup preview reported ready with all steps skipped. Update preview listed no changes.

### Local environment

The host Python lacks PyYAML. The local virtual environment uses Python 3.11.15 and PyYAML 6.0.5. Run `uv run mad-openspec status` in this checkout. A fresh checkout can use `uv run --with PyYAML mad-openspec status` with Python 3.11 or later. Both paths use the installed CLI.

The release diff reports a final blank line in each of `.agents/skills/bmad-agent-po/customize.toml` and `.agents/skills/bmad/references/initiative.md`. These files retain their upstream bytes for the installer digest check. All changes outside the supplied BMAD skills passed the whitespace check.
