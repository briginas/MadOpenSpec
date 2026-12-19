# MadOpenSpec usage guide

Run shell commands from the **target project root**. Send skills beginning with `$` as messages in that project's Codex chat. For the installation commands and a first story walkthrough, start with the [README](../README.md).

[Setup](#installation-and-setup) · [Connect](#connecting-a-backlog) · [Dependencies](#story-dependencies) · [Prepare and apply](#preparing-a-selected-story) · [Close and recover](#closing-a-change-and-recovering-from-errors) · [Status](#status) · [Update](#update-madopenspec-in-an-existing-project) · [Migrate BMAD](#migrate-a-connected-bmad-6-project)

## Installation and setup

On a fresh project, `mad-openspec setup` installs [BMAD 7.2.1 planning](#install-bmad-7-for-codex), OpenSpec 2.1.1 with the built-in `spec-driven` schema and Codex skills. The CLI pins the installers. Check the prerequisites below before running the preview.

| To configure | Option | Default for a new project |
| --- | --- | --- |
| BMAD version | `--bmad-version 6.12.4\|7.2.1` | `7.2.1` |
| BMAD skill profile | `--bmad-profile planning\|full` | `planning` |
| BMAD user name | `--user-name <name>` | `Developer` |
| BMAD conversation language | `--communication-language <language>` | `English` |
| BMAD document language | `--document-output-language <language>` | `English` |
| OpenSpec location | `--openspec-root <directory>` | Project root (the parent of `openspec/`) |

Choose either or both languages on the first setup. For example, to chat in Russian and keep documents in English, run the following commands in a new project.

```sh
mad-openspec setup --dry-run --communication-language Russian
mad-openspec setup --communication-language Russian
```

For Russian documents as well, add `--document-output-language Russian` to both commands. To change only the document language in a new project, use just `--document-output-language <language>`. Repeat setup reuses saved preferences. A conflicting flag stops setup before installation.

To verify the selection, run `mad-openspec setup --dry-run --json` with the same flags and find the entry with `id` equal to `bmad` in `steps`. Check `expected`, `profile`, `communicationLanguage` and `documentOutputLanguage`. After `setup --json`, confirm that `actual` matches `expected` and `toolchain` is `ready`. A repeat preview should show `action` equal to `skip`.

Setup preserves compatible versions even before connection. To switch a connected backlog, follow the [explicit migration procedure](#migrate-a-connected-bmad-6-project). After an interruption, [retry finish](#retry-an-interrupted-finish) with the same inputs or [restore BMAD 6 before aborting](#restore-bmad-6-and-abort).

Fresh OpenSpec artifacts use English. Setup preserves compatible installations and their settings. It reports conflicts for incompatible versions, modified skills, conflicting explicit settings, or unsafe paths. Keep the OpenSpec store inside the project and use the built-in schema without overrides.

Add `--json` to setup or its preview for `steps`, `issues`, `nextSteps`, and the overall `toolchain` result (`planned`, `ready`, `blocked`, or `failed`). If an installer fails, correct the reported issue and rerun setup. For `SETUP_RECOVERY_REQUIRED`, compare the component files with `.mad-openspec/setup-state.json` and resolve the partial installation first.

### Install BMAD 7 for Codex

Use Node.js 22.20.0 or later, Git, uv and Python 3.11+ with PyYAML available to `python3 -I`. Check the interpreter with `python3 -I -B -c "import tomllib, yaml"`. Activate an environment with PyYAML if the import fails. Preview checks local prerequisites without downloading modules or creating a project lock. The installation needs network access to fetch the tagged modules. BMAD workflows run their own script dependencies through uv.

```sh
mad-openspec setup --dry-run --json
mad-openspec setup --json
mad-openspec setup --dry-run --json
```

To pin this version explicitly, add `--bmad-version 7.2.1` to both setup commands. Check the BMAD step for installer `bmad-method@7.2.1`, both `core-tools` and `method` at 7.2.1, the selected profile and the action. The last preview should show `skip`. Both modules are staged in isolation. Setup verifies skill assets, initializes the runtime for a single repository with the default empty design system and checks the local ticket and customization scripts. It publishes only the selected Codex skills and project runtime, leaving installer caches and the temporary skills lock outside the project. Setup records the selection in `.mad-openspec/setup-state.json`.

The default BMAD 7 planning profile keeps both module records, the analyst, PM, PO, architect and UX agents, plus bmad, customize, facilitate, brainstorming, review, advanced elicitation and party mode. The upstream module records describe the full modules. Delivery skills such as build and code review are intentionally absent in planning. For all skills in both modules, add `--bmad-profile full` to the first two commands in a new project.

Omit the version and profile to reuse a compatible installation. A conflicting version, BMAD 7 profile, managed file or saved setting stops setup. Keep local overrides under `_bmad/custom/`. Setup never converts an existing backlog. After planning, [connect the initiative](#bmad-721-repository-initiatives) separately.

### Install BMAD 6 for Codex

To start with core and BMM, select 6.12.4 explicitly on the first install. Use Node.js 22.20.0 or later and npm. BMAD workflows use uv. [Automatic document discovery](#bmad-6124-documents) requires Python 3.11+.

```sh
mad-openspec setup --bmad-version 6.12.4 --dry-run --json
mad-openspec setup --bmad-version 6.12.4 --json
mad-openspec setup --dry-run --json
```

The BMAD 6 `planning` profile installs thirteen BMAD skills for Codex. The planning workflows are `bmad-product-brief`, `bmad-spec`, `bmad-prd`, `bmad-architecture`, `bmad-ux`, `bmad-brainstorming`, `bmad-create-epics-and-stories`, `bmad-sprint-planning`, and `bmad-correct-course`. Their completion, review and facilitation steps use `bmad-help`, `bmad-review`, `bmad-advanced-elicitation`, and `bmad-party-mode`.

Use `mad-openspec setup --bmad-version 6.12.4 --bmad-profile full` on a fresh project to install all core/BMM skills. Repeat setup reuses the installed profile. Existing full installations keep their skills. To migrate an existing BMAD 6 full installation, run `mad-openspec setup --bmad-profile planning --dry-run` to list the skills selected for removal, then `mad-openspec setup --bmad-profile planning` to apply. Setup checks the selected directories against the pinned BMAD package before removal. A locally changed or additional file blocks migration and the diagnostic gives its path. The migration updates the two manifests, the help catalogs and the setup receipt. It preserves BMAD customizations, backlog documents, story links and unrelated project skills. Setup keeps originals under `.mad-openspec/bmad-profile-migration/` until verification and restores them on an error. If a process interruption leaves this directory behind, setup reports `SETUP_RECOVERY_REQUIRED` and preserves the saved files for recovery.

### Planning changes to an existing product

For BMAD 7, setup and update attach `.mad-openspec/bmad-planning.md` to `agent.persistent_facts` for `$bmad-agent-pm` and `$bmad-agent-po`. The PM compares requirements with the main specs before drafting or revising a PRD and passes the comparison and language preferences to bmad-facilitate. The PO checks the same baseline before splitting, revising or replanning tickets. Both report discrepancies during validation without editing the source. The agents use the saved OpenSpec root even before connection.

BMAD 7 receives the [selected languages](#installation-and-setup) through project planning instructions because its installer no longer accepts the BMAD 6 language flags.

For BMAD 6, setup and update connect a shared planning rule to four BMAD skills through `workflow.persistent_facts` in their project customizations under `_bmad/custom/`. Use the skills as usual. Once the scope is known, they read the affected specifications under `openspec/specs/` and identify accepted behavior, remaining work and constraints to preserve. With no relevant specifications, planning continues as usual.

`$bmad-spec` and `$bmad-prd` compare before recording requirements. Validation reports discrepancies only. `$bmad-correct-course` compares before drafting a sprint change proposal. A direct call to `$bmad-create-epics-and-stories` also checks previously prepared inputs and routes stale requirements through their document owner before drafting affected stories.

## Connecting a backlog

### BMAD 7.2.1 repository initiatives

Use an existing project-local Method installation with `.agents/skills/bmod-method/bmod.toml`, `_bmad/method/scripts/tickets.py`, Python 3.11+ with PyYAML available to `python3`, and local OpenSpec 2.1.1. Only the repository store is supported. Run from the project root.

```sh
mad-openspec connect --initiative _bmad-output/initiative-shop --json
mad-openspec status --summary
mad-openspec dependencies extract --json
mad-openspec change check --story 1.2 --json
```

On first connection, omit `--initiative` to use `core.active_initiative` under `core.output_folder` or the sole local initiative. If several qualify, choose one of the reported project-relative paths. BMAD 6 document flags cannot be combined with initiative selection. The configuration records the selected path and version pins. Reconnecting retains that selection, even if the active initiative changes. Story numbers are local to the initiative. A link must match its epic index and the exact `<initiative path>#N.M` key.

Inspection, preparation and implementation leave tickets and plans untouched. Use the same change commands for both versions. Only successful archiving permits a BMAD completion write.

### BMAD 6.12.4 documents

Run `mad-openspec connect` once BMAD has produced the epics document and sprint status file. Use `--json` to see each chosen path and its source. A compatible manual installation can connect directly.

| Document | Where automatic discovery looks |
| --- | --- |
| Epics | `epics*.md` directly in `modules.bmm.planning_artifacts` |
| Sprint status | `sprint-status*.yaml` directly in `modules.bmm.implementation_artifacts` |

Discovery uses Python 3.11+ and BMAD's `_bmad/scripts/resolve_config.py`. It applies `_bmad/config.toml`, `_bmad/config.user.toml`, `_bmad/custom/config.toml`, and `_bmad/custom/config.user.toml` in that order. If no file matches, check the configured directory. If several match, select the intended file with its flag. Passing both paths also works without Python.

```sh
mad-openspec connect --epics planning/epics.md --sprint-status planning/sprint-status.yaml
```

The manifest defaults to `_bmad/_config/manifest.yaml` and must report `installation.version: 6.12.4`. Use `--bmad-manifest` or `--openspec-root` for other locations. Backlogs use `## Epic N:` and `### Story N.M:` headings. Each selected story must have exactly one sprint key of the form `N-M-title` or `N-M`.

Commit `.mad-openspec/config.json` and `.mad-openspec/registry.json` with the project. The config saves document paths for later runs. The registry records story-to-change links. Reconnecting with conflicting paths reports an error. In older scripts, replace `mad-openspec init` with `mad-openspec connect`.

## Story dependencies

### BMAD 7 ticket inspection

`status --json` reports `inputs.initiative` and the initiative index in `inputs.backlog`. The legacy sprint input is unused. Each verified story includes `ticket.initiative`, `epicSlug`, `entryId`, `index`, optional `leaf`, existing `plan` and raw `planStatus`. A bare entry reads as `planned`, a leaf without a plan as `backlog`. A null plan means no file exists. Unreliable evidence produces a diagnostic. Check `workflowState` for progress and `dependencyState` for readiness. Before connection, readiness stays unconfirmed.

The reader resolves sibling and cross-epic `after` references into direct story IDs in `dependsOn`. Whole epics and inherited gates appear in `epicGates`. Extraction includes the initiative index hash and contributing file hashes in `source.files`. A check follows each gate through the upstream epic, its members and their prerequisites. Epic blockers carry `type: "epic"` and the epic slug. MadOpenSpec requires `done` even when BMAD accepts `in-review` or `built`. A linked prerequisite also requires a verified closed archive, marker, receipt and completed task counts. Changes during inspection invalidate readiness. Repeat inspection after resolving diagnostics.

### BMAD 6 dependency fields

Give each story one dependency field. Use `**Dependencies:** none` for a story that can start immediately, or `**Dependencies:** Story 1.1, Story 2.3` for prerequisites. IDs can cross epics. Story order alone has no effect.

```sh
mad-openspec dependencies extract          # Check the whole backlog
mad-openspec change check --story 1.2      # Can this story start?
```

Both commands read the current files and accept `--json`. Extraction reads only the backlog. The targeted check also reads sprint status and the registry and follows transitive prerequisites. An unrelated cycle or unknown field can fail extraction while the selected story is ready.

| Readiness | What to do |
| --- | --- |
| `ready` | Start or resume the approved change. The check exits with 0. |
| `blocked` | Finish the named prerequisite. An unlinked story needs BMAD status `done`. A linked story also needs verified closure. |
| `unknown` | Clarify the field in the backlog or fix the unreadable or inconsistent source named in the diagnostic. |
| `invalid` | Correct a graph error such as a cycle, duplicate edge, self-reference, or missing story ID. |

A targeted check exits with 1 for any state other than `ready`. Extraction exits with 1 for unknown or invalid data anywhere in the backlog. You can still prepare a story or close a completed change. If either check reports `SOURCE_CHANGED`, wait for edits to finish and rerun it.

### Accepted field values

The labels `Dependencies` and `Зависимости` are case-insensitive and accept the colon inside or outside the bold text. Values are case-sensitive and must match in full. IDs are positive integers without leading zeros.

| Value | Meaning |
| --- | --- |
| `Story 1.1` or a comma-separated list of `Story N.M` references | Depends on the listed stories. A final period is optional. |
| `Story 1.1; будущих stories нет.` | Same result. The suffix also works after a list. |
| `none`, `нет`, `отсутствуют`, `нет зависимостей между stories` | No prerequisites. A final period is optional. |
| `только существующий движок и интерфейс; Story 1.2 для завершения этой story не требуется.` | No prerequisites. The full phrase accepts any one valid story ID. |

Missing, empty, repeated, or partially recognized fields produce `unknown`. The parser ignores ordinary prose and fenced examples. In extraction JSON, `source` identifies the backlog path and hash. Each story includes the original field and line, `extractionState`, `dependsOn` (IDs, `[]`, or `null`), and issues. Check JSON gives the selected `storyId`, `dependencyState`, and each blocker's shortest `chain`. See the [sample backlog and expected results](examples/story-dependencies/README.md).

## Preparing a selected story

Send `$mad-openspec-prepare story 1.2` in Codex. The agent reads the story, related requirements, current specs, and active changes. It creates `story-1-2`, refines its proposal, delta specs, design, and tasks, and presents the change for your approval.

After approval, send `$mad-openspec-apply story 1.2` or `$mad-openspec-apply story-1-2`. With no argument, apply uses the story selected in the chat or the sole active linked change. It asks you to choose if several qualify. At every start or resume it checks readiness for that story, then invokes the upstream OpenSpec apply skill and runs the project's applicable checks.

For BMAD 7, use the same linked change even when a plan exists. A newly unfinished prerequisite stops resumption until the targeted check returns `ready` again. Review any change in scope and obtain approval again. Keep the checklist in OpenSpec.

To see the checklist, run `mad-openspec change progress --story 1.2`. A check mark means complete, an arrow marks the first open task, and a circle marks each later open task.

### Create a change from JSON

For scripts or manual preparation, save input matching the [change input schema](../schemas/change-input.schema.json). For example, given story `1.2` in the configured backlog and requirement `FR1` in its PRD, save this as `change-input.json`.

```json
{
  "schemaVersion": 1,
  "story": {"id": "1.2", "source": "planning/epics.md"},
  "title": "Invite a team member",
  "why": "The team owner needs to invite members by email.",
  "references": [{"path": "planning/prd.md", "requirementId": "FR1"}],
  "capabilities": [{
    "path": "invitations",
    "purpose": "Invite members by email and show pending invitations to the team owner.",
    "requirements": [{
      "operation": "ADDED",
      "name": "Invite a team member",
      "text": "The system SHALL send an invitation by email.",
      "scenarios": [{
        "name": "Successful invitation",
        "given": "a team exists",
        "when": "the owner invites a member",
        "then": "the member receives an email",
        "and": ["the invitation appears in the list", "the system sends no duplicate email"]
      }]
    }]
  }]
}
```

```sh
mad-openspec change create --story 1.2 --input change-input.json
```

For BMAD 7, replace `planning/epics.md` in the example with the exact `ticket.index` from the selected status row, such as `_bmad-output/initiative-shop/tickets/epic-team/tickets/tickets.toml`. Keep the same create command. Cite the real requirement IDs and files for that entry. A story file, when present, is included automatically. For a bare entry, read its description, verification criteria and references before proposing a change. Clarify missing criteria first.

Only BMAD 6 accepts `--story-file <path>` to register a separate BMAD story file. If `tasks` is omitted, the CLI generates implementation and verification tasks from each THEN and AND. Review the generated change before apply.

For `MODIFIED`, match the existing requirement name exactly and retain its scenarios. For `REMOVED`, supply `reason` and `migration`. For `RENAMED`, supply `from` and the new `name`. Keep names and scenario fields on one line.

Repeating create with identical input preserves refinements. For `STORY_ALREADY_LINKED`, continue with the existing change. After an interruption, retry the original input. The CLI restores missing files only when it can verify ownership.

## Closing a change and recovering from errors

After implementation and project checks, run `mad-openspec change close story-1-2` or send `$mad-openspec-close story-1-2` in Codex. Close verifies the link, required artifacts, a nonempty completed checklist, and strict OpenSpec validation. It verifies the archive and synchronization of the main specs, then saves an archive receipt before updating BMAD. Closing the last story leaves the BMAD epic status unchanged.

- BMAD 6 updates the selected sprint entry and any registered story file.
- BMAD 7 sets only the selected plan's `status` to `done`. Existing metadata, comments and body stay intact. For a ticket without a plan, the CLI creates a minimal plan with the local entry ID at the location resolved by the Method reader. The CLI reads back the result before recording `closed`. It leaves story files, indexes and other tickets unchanged.

If a plan changes during archiving, inspect the current ticket and plan before retrying. With a recorded `archived` receipt, retrying `mad-openspec change close story-1-2` for that change rechecks the archive, main specs and ticket ownership. It skips any completed plan write and never archives a second time. If the operation stopped in `archiving` or `recovery-required`, follow the recovery instructions below.

| Outcome | Next action |
| --- | --- |
| Incomplete tasks or invalid specs | Fix the change, run the applicable checks, and retry close. |
| `BMAD_UPDATE_PENDING` or phase `archived` | Fix the reported BMAD issue and retry close with the same change ID. The CLI verifies the saved receipt and finishes the outstanding writes. |
| `RECOVERY_REQUIRED` | Stop retries. Compare the operation log, archived marker, original delta, and main specs to establish which writes succeeded. A second merge or manual edit to the registry or BMAD status can hide an incomplete update. |
| `PROJECT_LOCKED` | Read the PID in `.mad-openspec/write.lock`. Remove a stale lock only after verifying the process has exited. |
| Phase `closed` | Review and commit the result. Repeating close preserves the files. |

Keep main spec targets inside `openspec/specs/` and remove symlinks inside the change before archive. Avoid concurrent edits while close is running. An already-synced delta can close successfully with `specsUpdated: false` and zero archive totals.

## Status

| To see | Run |
| --- | --- |
| Counts, open stories, blockers, and next steps | `mad-openspec status` |
| Every epic and story, including completed work | `mad-openspec status --summary` |
| A checklist for one epic | `mad-openspec status --epic 1` |
| The full machine-readable report | `mad-openspec status --json` |

All views are read-only. Before connection, status looks for the BMAD documents. Missing files can be normal during planning. After connection, it uses the saved paths. For a plain-text epic checklist highlighting a verified closure, use `status --epic 1 --just-closed 1.2`. Set `NO_COLOR=1` to disable terminal colors.

### JSON report

`inputs` identifies document paths and whether each input is present, missing, unknown, ambiguous, or invalid. Ambiguous inputs include candidates. If the backlog is unreadable, the report may contain empty story and epic lists. `summary` gives the project stage, counts, active story IDs, and next steps.

Each story has a BMAD status, change ID and phase when linked, task counts when available, and dependency details (`dependencyState`, `dependsOn`, `blockedBy`). Its `workflowState` describes recorded progress.

| State | How to read it |
| --- | --- |
| `not-started` | Unlinked story in the backlog or ready for development. |
| `prepared` | Active change with a nonempty checklist and no recorded implementation progress. Review approval before apply. |
| `in-progress` | Partly completed checklist or BMAD status `in-progress` or `review`. |
| `tasks-complete` | All tasks checked. Confirm project checks and close the change. |
| `done` | BMAD records completion and any linked change has verified closure. |
| `attention` | An operation is incomplete or records conflict. Read the diagnostic. |
| `unknown` | Evidence is missing, unreadable, or unrecognized. |

Status exits with 0 for a successful report. Known blockers or a missing dependency field alone allow exit 0, even when that story's readiness check exits with 1. Other diagnostics, including ambiguous inputs and cycles, give exit 1. Invalid command arguments give exit 2. For commands supporting `--json`, stdout contains one report even on operational failure.

### Choosing the next step

Send `$mad-openspec-guide` for help interpreting status or `$mad-openspec-guide story 1.2` to focus on one story. The guide reads project state and recommends the next command or skill. Before the backlog exists, it may ask which planning documents you have completed.

## Update MadOpenSpec in an existing project

From the target project, run the CLI version you want the project to use.

```sh
mad-openspec --version
mad-openspec update --dry-run
mad-openspec update
mad-openspec status
```

Use Node.js 22.20.0 or later for the upgrade from OpenSpec 1.16.0. After updating a connected project, run `mad-openspec status` to continue its active stories.

Update refreshes the managed skills and BMAD planning guidance, records the tool versions in the setup receipt when present, and updates the pins in a connected project. It works before backlog connection and can adopt an unversioned connection or migrate versions 0.3.3 through 0.3.10, 0.4.0 and 0.5.0. For other versions, use the CLI identified by the diagnostic. Add `--json` to see affected files. If a managed file was edited locally, save your edits and restore its released contents before retrying.

## Installing Codex skills

Setup normally installs all four MadOpenSpec skills and the upstream OpenSpec apply skill. To install **only the four MadOpenSpec skills**, run the following from the target project root with the checkout or installed package path. It copies missing files, skips identical skills, and reports conflicts for local modifications.

```sh
node --input-type=module - /absolute/path/to/MadOpenSpec <<'JS'
import path from 'node:path';
import {existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const packageDir = path.resolve(process.argv[2]);
const entry = existsSync(path.join(packageDir, 'src/setup.ts')) ? 'src/setup.ts' : 'dist/src/setup.js';
const {copySkill} = await import(pathToFileURL(path.join(packageDir, entry)).href);
for (const name of ['mad-openspec-guide', 'mad-openspec-prepare', 'mad-openspec-apply', 'mad-openspec-close']) {
  await copySkill(process.cwd(), name);
}
JS
```

## Migrate a connected BMAD 6 project

Use the CLI version pinned by the project. If needed, update MadOpenSpec separately while the BMAD 6 installation is intact. Ordinary setup, update and status leave the selected BMAD version in place.

### Before converting documents

Run these commands from the project root. Add `--json` for machine-readable reports.

```sh
mad-openspec migrate --begin --dry-run
mad-openspec migrate --begin
```

Review the proposed IDs, exact sprint keys and affected paths first. Resolve missing or ambiguous dependencies and finish pending create or close operations. An unfinished prerequisite with a known status can migrate. Active changes may stay open.

Begin saves a verified baseline in `.mad-openspec/migration/pending.json`. Keep that directory private and out of commits. An identical retry preserves the baseline. Normal workflow commands are suspended until finish or abort. Keep the same CLI available throughout the handoff.

Back up the complete BMAD 6 installation, skills, settings, output and any custom source folders, including registered story files. Follow the [BMAD 7.2.1 migration procedure](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmod-method/migration-1.toml) and approve the document moves in BMAD. Use one local repository initiative, retain original tracking files in `archive-v6/` and keep the original story numbers and exact `v6_key` values. Leave OpenSpec files, markers, archives and MadOpenSpec records untouched. Preserve the installation profile and the backup until verification is complete.

### Check the converted initiative

The initiative must contain the original backlog and sprint file under `archive-v6/` with their original filenames and contents. For each registered story file, keep a byte-for-byte copy at its project-relative path under a project-root `.v6-v7-migration-backup-*/` directory. For example, a file registered as `records/member.md` needs a copy such as `.v6-v7-migration-backup-demo/records/member.md`, even if BMAD incorporated it into a plan.

```sh
mad-openspec migrate --finish --initiative _bmad-output/initiative-demo --dry-run --json
```

Substitute the repository-relative initiative directory. Check each original key against its ticket, plan status and index path. For example, `review` maps to `in-review` and still blocks dependent work. The CLI compares direct dependencies, inherited epic gates, readiness, blocking chains and task counts. A dropped prerequisite is a discrepancy even when it was already done. The preview leaves the journal, connection, registry and tickets intact. Correct any mapping or plan issues in BMAD and repeat the preview before finishing.

### Finish and verify

After a clean preview, use the same initiative and check the result. Substitute your own story ID for `1.2`.

```sh
mad-openspec migrate --finish --initiative _bmad-output/initiative-demo
mad-openspec status --json
mad-openspec change check --story 1.2 --json
mad-openspec change progress --story 1.2
```

Finish verifies the project again, updates the links, reconciles existing planning guidance and setup records, then switches the connection. It keeps original markers and archive receipts. Compare the story IDs, change IDs, task counts and blockers with the original project. Resume the same active change after a fresh successful check. Future closes update the corresponding BMAD 7 plan. Previously closed changes keep their existing archives.

### Retry an interrupted finish

Keep the journal and backup. If `.mad-openspec/write.lock` remains, check its PID and remove the lock only after confirming the process has exited. Repeat the finish preview and finish commands with the same initiative and unchanged inputs. The CLI skips files already written. Repeating a successful finish for the same initiative leaves later work untouched.

If a file differs from both recorded versions, save the local edit separately and inspect the reported path. Restore a verified version from your backup or the exact verified target before retrying. Keep the pending journal intact. If the converted project cannot be recovered, restore BMAD 6 first.

### Restore BMAD 6 and abort

Use this path while migration is pending, including when BMAD stopped partway through converting the documents. Preserve any new work separately. Undo the partial BMAD installation and document moves using the BMAD backup. Restore the complete original `_bmad/` tree, skills, settings, backlog, sprint file and registered story files at their original paths. Leave MadOpenSpec records and OpenSpec artifacts in place.

```sh
mad-openspec migrate --abort
mad-openspec status --json
mad-openspec change check --story 1.2 --json
```

Abort verifies the original sources and changes before restoring MadOpenSpec files. A missing runtime or a conflicting file keeps recovery pending. Restore the reported file and retry. After success, compare the original connection, links and dependency decisions. Abort is unavailable once finish has succeeded.
