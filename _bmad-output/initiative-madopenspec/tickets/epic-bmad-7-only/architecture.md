# Implementation notes for MadOpenSpec 0.6.0

Apply [AD-8 through AD-10](../../architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md#support-boundary-for-060) to the [BMAD 7 only epic](epic-bmad-7-only.md). The reference baseline is tag `v0.5.1`. Recheck the accepted specifications before preparing each story.

## 2.1 — Upgrade and recovery

Check for an incomplete transition before offering a generic CLI update. Repeat the check under the write lock and include it in readiness snapshots. Help and version remain available.

| Evidence | Expected handling |
| --- | --- |
| `.mad-openspec/migration/pending.json`, including a partially switched connection | Block project writes and positive readiness. Keep the journal and backups. Direct recovery to the CLI that began the operation. For damaged evidence require investigation. |
| Interrupted BMAD 6 profile change under `.mad-openspec/bmad-profile-migration/` | Preserve the backup and direct the operator to recover with the prior CLI. This is separate from backlog migration. |
| BMAD 6 connection, setup receipt or installed 6.x manifest | Refuse before installers or changes to pins and skills. Identify the source in text and in existing JSON diagnostics. For unconnected installations explain that the migration command requires a connection. |
| Conflicting current installations, unsupported pins or damaged metadata | Stop with a conflict. Never select by guessing. Archived sprint files, backup directories and completed migration metadata alone do not identify a live BMAD 6 installation. |
| Native or upgraded BMAD 7 on 0.5.0 or 0.5.1 | Support preview, update and an idempotent retry, including projects connected without setup. Keep the selected initiative, OpenSpec root, settings, ticket tree and registry. |

Retire the migration dispatcher and conversion, comparison, publication and journal-writing modules. Remove migration-only lock bypasses and alternate registry inputs. Keep the pending-file guard in `src/state.ts`. Check version selection in `src/version.ts` at the target version, including 0.5.1 as a prior version. Check managed skill hashes in `src/update.ts` each time shipped skills change. Preserve locally edited files on conflict.

### Migration guidance for README and usage

Use a short breaking-change notice in the README and the following procedure in the packaged guide. Keep the detailed [0.5.1 instructions](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project) pinned to that tag.

1. Back up the project, including local metadata, skills and external source folders. If a journal already exists, resume the original CLI's finish procedure or restore BMAD 6 before aborting. Do not switch CLI versions mid-operation.
2. For a new migration of a connected BMAD 6 project, install `mad-openspec@0.5.1` and confirm `mad-openspec --version`. Finish incomplete create or close operations with the compatible CLI first. If the project pin needs updating, preview `mad-openspec update --dry-run` and run `mad-openspec update` with 0.5.1 while BMAD 6 is intact.
3. Review `mad-openspec migrate --begin --dry-run`, then run `mad-openspec migrate --begin`. Follow the tagged guide to convert the documents with BMAD 7.2.1. Preserve exact story keys, original files and archive evidence.
4. Review `mad-openspec migrate --finish --initiative <path> --dry-run`. Resolve differences before repeating without `--dry-run`. Check `status --json`, `change check --story N.M --json` and `change progress --story N.M` with 0.5.1. Compare identities, counts and blockers.
5. Only after completion, install 0.6.0, preview and run its update, then repeat the checks. Projects already on BMAD 7 start here.

### Evidence that survives conversion

Use a frozen, minimal post-migration fixture in place of running the old converter. Keep schema 3 `migration.links` ownership hashes and schema 1 registry entries with `original`, original source hashes, input hash, change ID, archive path and receipt. Validate the original marker source separately from the live ticket index, scoped key, automatic leaf and unique `v6_key`. Reject missing or substituted records. A new ticket in a migrated initiative needs no legacy key. Later edits to main specs must not invalidate a verified closed archive.

## 2.2 — Ticket workflow

Remove BMAD 6 discovery, document parsing, adapter selection and sprint writes. Keep the ticket reader, snapshot and plan writer independent of approval and readiness policy. Move shared comparisons and types to their remaining owners. Keep YAML plan frontmatter, Markdown reference checks and the OpenSpec `REMOVED` operation's migration text.

- Keep `--initiative`, `--openspec-root` and automatic local selection. Reject `--epics`, `--sprint-status`, `--bmad-manifest` and `--story-file`. Retain the automatically resolved registry `storyFile` and scoped `statusKey`.
- Preserve BMAD 7 status schema 1, including the inert `inputs.sprintStatus` placeholder with unknown state and null path. Never use it to select sources or recommend sprint planning. Keep exit codes, structured diagnostics, summary and epic views.
- Preserve missing-plan handling, structured `after`, inherited gates, branch isolation, source rechecks and the distinction between an empty and an unresolved prerequisite set. Check linked completion against the archive receipt.
- Port shared creation, status, dependency, recovery and closure fixtures before deleting document-based tests. Update the four shipped workflow skills and their upgrade hashes. Preserve approval and fresh targeted checks for resumed work.

## 2.3 — Package and release

Remove core/BMM installation, profile conversion, legacy discovery assets and customization branches. Keep one direct pinned BMAD Method 7.2.1 installer, both pinned modules, the planning and full profiles and independent language choices. Preserve explicit `--bmad-version 7.2.1` for existing scripts. Retain the 0.5.1 migration pointer in current documentation.

Update the lockfile, packaged assets, smoke tests, CI and release workflow together. Keep the verified tarball, integrity comparison and tag checks. Run rejection tests on minimal metadata without installing BMAD 6. In 2.1, remove the positive BMAD 6 smoke run and move any affected CLI fixtures to tickets as soon as refusal lands. In 2.2, finish moving shared unit fixtures before removing the adapter. Keep the BMAD 7 path green throughout.

## OpenSpec coverage and checks

| Capability | Accepted behavior at 0.5.1 | Planned change and owner |
| --- | --- | --- |
| [Project integration](../../../../openspec/specs/project-integration/spec.md) | Dual connections, pinned CLI and explicit migration | 2.1 replaces conversion and recovery with safe refusal and update paths. 2.2 retires document discovery and adapter compatibility while keeping scoped ownership. |
| [Story dependencies](../../../../openspec/specs/story-dependencies/spec.md) | Field grammar, structured edges and migration comparison | 2.1 retires conversion comparisons. 2.2 removes field grammar and carries graph, snapshot and completion guarantees into ticket scenarios. |
| [Workflow status](../../../../openspec/specs/workflow-status/spec.md) | Both source families, progress and diagnostics | 2.2 replaces sprint examples and missing-field advice with repository ticket cases. |
| [Story preparation](../../../../openspec/specs/story-change-preparation/spec.md) | Structured input and one link per story | 2.2 uses ticket indexes and automatic leaves only. Preserve edited changes and interrupted creation recovery. |
| [Change completion](../../../../openspec/specs/change-completion/spec.md) | Archive before source updates and verify migrated links | 2.1 retains verification after upgrade. 2.2 removes sprint writes and preserves plan-only retry. |
| [Agent workflow](../../../../openspec/specs/agent-workflow/spec.md) | Both planning routes, approvals and dependency checks | 2.2 removes legacy source and owner instructions while preserving PM and PO reconciliation. |
| [Toolchain setup](../../../../openspec/specs/toolchain-setup/spec.md) | Two versions and profiles, independent English defaults | 2.1 establishes refusal of legacy projects. 2.3 removes dual installation, customization and profile conversion. |
| [CLI distribution](../../../../openspec/specs/cli-distribution/spec.md) | Both versions pass packaged checks | 2.1 retires the positive BMAD 6 run when refusal lands. 2.3 verifies the final dependency tree, guide and supported journey. |

Use one linked change per selected story. Re-read shared capabilities after the previous archive. Preserve all scenario names for modified requirements. Retire obsolete requirements with reasons and migration guidance, adding distinct replacements where retained guarantees need new scenarios. Leave archived changes and prior release notes intact.

Run type checking, build, unit and integration tests, strict OpenSpec validation and packaged smoke checks against isolated projects. Compare a disposable copy of this repository with its six original links before and after the candidate update. Keep the installed project CLI and live connection unchanged during development.
