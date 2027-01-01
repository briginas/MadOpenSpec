# MadOpenSpec usage guide

Except for [external inspection](#external-inspection), run shell commands from the **target project root**. Send skills beginning with `$` as messages in that project's Codex chat. For the installation commands and a first story walkthrough, start with the [README](../README.md).

[Setup](#installation-and-setup) · [Connect](#connecting-a-backlog) · [Dependencies](#story-dependencies) · [Prepare and apply](#preparing-a-selected-story) · [Close and recover](#closing-a-change-and-recovering-from-errors) · [Status](#status) · [Update](#update-madopenspec-in-an-existing-project) · [Migrate BMAD](#migrate-a-connected-bmad-6-project)

## Installation and setup

On a fresh project, `mad-openspec setup` installs [BMAD 7.2.1 planning](#install-bmad-7-for-codex), OpenSpec 2.1.1 with the built-in `spec-driven` schema and Codex skills. The CLI pins the installers.

Use Node.js 22.20.0 or later, npm, Git, uv and Python 3.11+ with PyYAML available to `python3 -I`. Check the interpreter with `python3 -I -B -c "import tomllib, yaml"`. Activate an environment with PyYAML if the import fails. Preview checks local prerequisites without downloading modules or creating a project lock. The installation needs network access to fetch the tagged modules. BMAD workflows run their own script dependencies through uv.

| To configure | Option | Default for a new project |
| --- | --- | --- |
| BMAD version | `--bmad-version 7.2.1` | `7.2.1` |
| BMAD skill profile | `--bmad-profile planning\|full` | `planning` |
| BMAD user name | `--user-name <name>` | `Developer` |
| BMAD conversation language | `--communication-language <language>` | `English` |
| BMAD document language | `--document-output-language <language>` | `English` |
| OpenSpec location | `--openspec-root <directory>` | Project root (the parent of `openspec/`) |

The CLI always uses English for its own messages, including diagnostics in JSON. Ticket titles, paths, task descriptions and external tool output keep their original wording. The agent asks questions in your language and shows commands and CLI checklists verbatim.

Choose either or both languages on the first setup. For example, to chat in Russian and keep documents in English, run the following commands in a new project.

```sh
mad-openspec setup --dry-run --communication-language Russian
mad-openspec setup --communication-language Russian
```

For Russian documents as well, add `--document-output-language Russian` to both commands. To change only the document language in a new project, use just `--document-output-language <language>`. Repeat setup reuses saved preferences. A conflicting flag stops setup before installation.

To verify the selection, run `mad-openspec setup --dry-run --json` with the same flags and find the entry with `id` equal to `bmad` in `steps`. Check `expected`, `profile`, `communicationLanguage` and `documentOutputLanguage`. After `setup --json`, confirm that `actual` matches `expected` and `toolchain` is `ready`. A repeat preview should show `action` equal to `skip`.

MadOpenSpec 1.0.0 ships a single installer, `bmad-method@7.2.1`. It refuses BMAD 6 projects and rejects `--bmad-version 6.12.4` before installation. Check the [migration and recovery procedure](#migrate-a-connected-bmad-6-project) before changing CLI versions.

Fresh OpenSpec artifacts use English. Setup preserves compatible installations and their settings. It reports conflicts for incompatible versions, modified skills, conflicting explicit settings, or unsafe paths. Keep the OpenSpec store inside the project and use the built-in schema without overrides.

Add `--json` to setup or its preview for `steps`, `issues`, `nextSteps`, and the overall `toolchain` result (`planned`, `ready`, `blocked`, or `failed`). If an installer fails, correct the reported issue and rerun setup. For `SETUP_RECOVERY_REQUIRED`, compare the component files with `.mad-openspec/setup-state.json` and resolve the partial installation first.

### Install BMAD 7 for Codex

```sh
mad-openspec setup --dry-run --json
mad-openspec setup --json
mad-openspec setup --dry-run --json
```

To pin this version explicitly, add `--bmad-version 7.2.1` to both setup commands. Check the BMAD step for installer `bmad-method@7.2.1`, both `core-tools` and `method` at 7.2.1, the selected profile and the action. The last preview should show `skip`. Both modules are staged in isolation. Setup verifies skill assets, initializes the runtime for a single repository with the default empty design system and checks the local ticket and customization scripts. It publishes only the selected Codex skills and project runtime, leaving installer caches and the temporary skills lock outside the project. Setup records the selection in `.mad-openspec/setup-state.json`.

The default BMAD 7 planning profile keeps both module records, the analyst, PM, PO, architect and UX agents, plus bmad, customize, facilitate, brainstorming, review, advanced elicitation and party mode. The upstream module records describe the full modules. Delivery skills such as build and code review are intentionally absent in planning. For all skills in both modules, add `--bmad-profile full` to the first two commands in a new project.

Omit the version and profile to reuse a compatible installation. A conflicting version, BMAD 7 profile, managed file or saved setting stops setup. Keep local overrides under `_bmad/custom/`. Setup never converts an existing backlog. After planning, [connect the initiative](#bmad-721-repository-initiatives) separately.

### Planning changes to an existing product

For BMAD 7, setup and update attach `.mad-openspec/bmad-planning.md` to `agent.persistent_facts` for `$bmad-agent-pm` and `$bmad-agent-po`. The PM compares requirements with the main specs before drafting or revising a PRD and passes the comparison and language preferences to bmad-facilitate. The PO checks the same baseline before splitting, revising or replanning tickets. Both report discrepancies during validation without editing the source. The agents use the saved OpenSpec root even before connection.

Setup and update check the effective team, personal and cross-skill rules. Each agent loads the guidance once. If a managed rule has local edits or multiple attachments, resolve the conflict before retrying. Repeating a compatible setup preserves files and timestamps.

BMAD 7 receives the [selected languages](#installation-and-setup) through project planning instructions.

## Connecting a backlog

### BMAD 7.2.1 repository initiatives

Use an existing project-local Method installation with `.agents/skills/bmod-method/bmod.toml`, `_bmad/method/scripts/tickets.py`, Python 3.11+ with PyYAML available to `python3`, and local OpenSpec 2.1.1. Only the repository store is supported. Run from the project root.

```sh
mad-openspec connect --initiative _bmad-output/initiative-shop --json
mad-openspec status --summary
mad-openspec dependencies extract --json
mad-openspec change check --story 1.2 --json
```

On first connection, omit `--initiative` for a single local initiative. If several qualify, pass one of the reported project-relative paths with `--initiative`, even when `core.active_initiative` is set. The configuration records the selected path and version pins. Reconnecting retains that selection, even if the active initiative changes. Story numbers are local to the initiative. A link must match its epic index and the exact `<initiative path>#N.M` key.

Inspection, preparation and implementation leave tickets and plans untouched. Only successful archiving permits a BMAD completion write.

Commit `.mad-openspec/config.json` and `.mad-openspec/registry.json` with the project. The config saves the initiative and OpenSpec root for later runs. The registry records story-to-change links. Reconnecting with conflicting paths reports an error. In older scripts, replace `mad-openspec init` with `mad-openspec connect`.

## External inspection

The MadOpenSpec 1.0.0 inspection archive includes a macOS reader, launcher, response decoder and ten example responses under `dist/scripts/inspection/`. Read `dist/scripts/inspection/reader.json` in the trusted installation to find the required Darwin kernel, architecture, Node.js version and reader SHA-256. Publication does not certify an independent inspection audit.

### Launch from a trusted installation

Provision a verified package and dependency tree outside the target. Pin the absolute physical Node executable, installed `dist/bin/mad-openspec.js` entry and an external working directory before starting Node. Use private pipes, an allowlisted environment and separate arguments. Exclude shell evaluation, inherited startup options, global module paths, add-ons, caches and package managers. Refuse launch if isolation cannot be established. Never load a launcher, configuration or executable from the target.

The installed `launch.js` accepts trusted `{node, entry, cwd}` pins and a physical absolute project directory. It starts the equivalent of the following argument vector with only the C locale variables set.

```js
[node, '--no-addons', '--no-global-search-paths', entry,
 'inspect', '--root', root, '--json']
```

Trust the host, installation, selected directory and local mount namespace. The native reader pins the directory at acquisition. A path cannot prove continuity across sessions. Use local APFS and match the exact kernel, architecture and runtime in the packaged `reader.json`. Compare the installed reader SHA-256 with its `sha256` field and verify mode 0755 and the strict code signature. The signature is ad hoc. Ubuntu returns `UNSUPPORTED_PLATFORM` before starting the reader. Ordinary commands retain their existing platform and version policy.

MadOpenSpec 1.0.0 inspection requires a project pin of 1.0.0 with connection schema 3, registry schema 1 when present, local BMAD Method 7.2.1 repository tickets and local OpenSpec 2.1.1 with the built-in `spec-driven` schema. A missing or older pin returns `VERSION_MISMATCH`. Follow the [explicit update procedure](#update-madopenspec-in-an-existing-project) for a trusted 0.9.0 project or another supported starting version. Inspection reads the saved selection. Before implementing work, confirm approval and run a new targeted dependency check in the trusted project.

### Interpret a refresh

Require one UTF-8 object with `kind: "initiative-inspection"`, `schemaVersion: 1`, `availability`, `inputs`, `epics`, `stories` and `issues`. Validate required types and exit status. Ignore additive fields. Treat project text as inert data. The inspection version is independent of ordinary status.

| Availability | Exit | Client action |
| --- | --- | --- |
| `complete` | 0 | Replace the snapshot even for an empty index or known blockers. |
| `not-connected` | 0 | Clear the selection after verified absence. |
| `partial` | 1 | Show surviving identities, verified fields and scoped issues. Never fill gaps from prior rows. |
| `unavailable` | 1 | Show the diagnostic and no current rows. Mark prior data stale only for this project. |

Use the trusted project identity as the history key. Collect stdout bytes separately from stderr. On launch failure, timeout or crash pass a null exit. The example decoder also rejects ordinary status, bad JSON, unknown versions and kinds, invalid types and exit mismatches as transport failures. Syntax errors exit 2 before access. Correct the caller arguments first.

```js
// In the trusted client, relative to the installed package root
import {launch} from './dist/scripts/inspection/launch.js'
import {refresh} from './dist/scripts/inspection/client.js'

const child = launch(pins, root)
// After collecting bounded output and waiting for close
const result = refresh(projectKey, previous, stdoutBytes, exitCode)
```

Use `result.current` only for current data. Label `result.stale` explicitly. On `transport-failure`, check the launcher and streams. A valid `unavailable` response carries handled diagnostics in `result.issues`. The last two records in `examples.json` show 1.2 blocked by 1.1 with one of three tasks complete, then ready after verified closure. Both exit 0.

A story's `workflowState`, `tasks` and `closure` describe separate facts. A fully checked active change stays open. Follow `dependencyState` in order of precedence. A proven structural error is `invalid`, unresolved evidence is `unknown`, verified unfinished work is `blocked`, and only a fully satisfied graph is `ready`. Null prerequisite lists are uncertain. Empty arrays are verified. Each `blockedBy` record contains a shortest chain. Epic blockers carry `type: "epic"` and their slug in `storyId`.

### Recover from failed inspection

- For `SOURCE_CHANGED`, wait for edits to settle. Recheck the selection and run a fresh inspection. Rechecks detect observed changes without guaranteeing an atomic snapshot.
- For `VERSION_MISMATCH`, verify the package and project pins. Only in a trusted project, use the [update preview](#update-madopenspec-in-an-existing-project). For interrupted work, preserve the evidence and use the applicable [recovery procedure](#closing-a-change-and-recovering-from-errors) in a trusted environment.
- For `UNSUPPORTED_PLATFORM` or `READER_UNAVAILABLE`, verify the host and installation. Never switch to ordinary status, discovery or another reader after failure.
- For `LIMIT_EXCEEDED`, review the workload before retrying. Each invocation including verification has five seconds, 1,024 reader requests, 1 MiB per file, 16 MiB aggregate reads, 4,096 directory entries, depth 32, 100,000 parsed nodes, 100,000 graph operations and 4 MiB of UTF-8 output including the newline. A truncated result is unusable.

## Story dependencies

### BMAD 7 ticket inspection

`status --json` reports `inputs.initiative` and the initiative index in `inputs.backlog`. The compatibility field `inputs.sprintStatus` stays at `{"state":"unknown","path":null}`. Each verified story includes `ticket.initiative`, `epicSlug`, `entryId`, `index`, optional `leaf`, existing `plan` and raw `planStatus`. A bare entry reads as `planned`, a leaf without a plan as `backlog`. A null plan means no file exists. Unreliable evidence produces a diagnostic. Check `workflowState` for progress and `dependencyState` for readiness. Before connection, readiness stays unconfirmed.

The reader resolves sibling and cross-epic `after` references into direct story IDs in `dependsOn`. Whole epics and inherited gates appear in `epicGates`. Extraction includes the initiative index hash and contributing file hashes in `source.files`. A check follows each gate through the upstream epic, its members and their prerequisites. Epic blockers carry `type: "epic"` and the epic slug. MadOpenSpec requires `done` even when BMAD accepts `in-review` or `built`. A linked prerequisite also requires a verified closed archive, marker, receipt and completed task counts. Changes during inspection invalidate readiness. Repeat inspection after resolving diagnostics.

```sh
mad-openspec dependencies extract          # Check the whole backlog
mad-openspec change check --story 1.2      # Can this story start?
```

See the [two-ticket example](examples/story-dependencies/README.md). Both commands read current files and accept `--json`. Extraction reads structured ticket references. The targeted check also checks plan statuses and the registry and follows transitive prerequisites. An unrelated cycle or unknown field can fail extraction while the selected story is ready.

| Readiness | What to do |
| --- | --- |
| `ready` | Start or resume the approved change. The check exits with 0. |
| `blocked` | Finish the named prerequisite. An unlinked story needs BMAD status `done`. A linked story also needs verified closure. |
| `unknown` | Clarify the field in the backlog or fix the unreadable or inconsistent source named in the diagnostic. |
| `invalid` | Correct a graph error such as a cycle, duplicate edge, self-reference, or missing story ID. |

A targeted check exits with 1 for any state other than `ready`. Extraction exits with 1 for unknown or invalid data anywhere in the backlog. You can still prepare a story or close a completed change. If either check reports `SOURCE_CHANGED`, wait for edits to finish and rerun it.

## Choosing the next step in chat

In ordinary chat, all four skills ask in your language and list one choice per line, numbered from 1 for each question. They wait for your next message even when the client supports cards. Reply with one listed number, the exact command or an unambiguous choice in your own words.

For example, guide might ask:

> Which story should we focus on?
>
> 1. Story 3.2 — List teams
> 2. Story 5.1 — Invite a team member

Replying `2` selects story `5.1`. Guide then asks separately:

> Prepare the change for story 5.1?
>
> 1. `$mad-openspec-prepare story 5.1`
> 2. Stop here

Now `1` starts preparation and `2` stops. Each number applies only to the current question. If you reply `3` or `1 or 2` here, the agent repeats the numbered choices and waits. Asking what option 1 means leaves the action pending. Silence, elapsed time and suggested or preselected answers never count as consent. A bare number cannot reactivate an answered or cancelled offer.

| Skill | Your choices |
| --- | --- |
| Guide | When several stories qualify, pick one by ID and title. Your selection focuses the recommendation. In a separate reply, choose the suggested command, such as `$mad-openspec-prepare story 1.2`, or stop. |
| Prepare | Choose `$mad-openspec-apply story 1.2` to approve the validated plan and start apply, or request revisions. The agent validates the revised change and asks again. |
| Apply | After all tasks and applicable checks pass, choose `$mad-openspec-close story-1-2` or leave the change open. The agent offers closure once. |
| Close | After successful closure, choose `$mad-openspec-guide` for a fresh overview or stop. This choice appears only when project status confirms unfinished work across the project. |

Apply and close report the outcome first, then any question and choices, and end with the exact CLI checklist or its read diagnostic. Outside ordinary chat, clients with cards show choices separately and wait for a submitted answer. Other clients show the same choices in text.

## Preparing a selected story

Send `$mad-openspec-prepare story 1.2` in Codex. The agent reads the story, related requirements, current specs, and active changes. It creates `story-1-2`, refines its proposal, delta specs, design, and tasks, and presents the change for your approval.

To resume an approved change, send `$mad-openspec-apply story 1.2` or `$mad-openspec-apply story-1-2`. With no argument, apply uses the story selected in the chat or the sole active linked change. It asks you to choose if several qualify. At every start or resume it confirms approval and checks readiness for that story, then invokes the upstream OpenSpec apply skill and runs the project's applicable checks.

Use the same linked change even when a plan exists. If approval is missing or outdated, pause implementation and task checkoffs. Route changed requirements to `$bmad-agent-pm` and ticket or epic revisions to `$bmad-agent-po`. Refresh the comparison with accepted specs, refine the same change and validate it again. Obtain renewed approval and run a fresh targeted check before resuming. A newly unfinished prerequisite stops implementation until the check returns `ready` again. Keep the checklist in OpenSpec.

To see the checklist, run `mad-openspec change progress --story 1.2`. A check mark means complete, an arrow marks the first open task, and a circle marks each later open task.

### Create a change from JSON

For scripts or manual preparation, save input matching the [change input schema](../schemas/change-input.schema.json). For example, given story `1.2` in the configured backlog and requirement `FR1` in its PRD, save this as `change-input.json`.

```json
{
  "schemaVersion": 1,
  "story": {"id": "1.2", "source": "_bmad-output/initiative-shop/tickets/epic-team/tickets/tickets.toml"},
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

Use the exact `ticket.index` from the selected status row as the story source. Cite the real requirement IDs and files for that entry. A story file, when present, is included automatically. For a bare entry, read its description, verification criteria and references before proposing a change. Clarify missing criteria first.

If `tasks` is omitted, the CLI generates implementation and verification tasks from each THEN and AND. Review the generated change before apply.

For `MODIFIED`, match the existing requirement name exactly and retain its scenarios. For `REMOVED`, supply `reason` and `migration`. For `RENAMED`, supply `from` and the new `name`. Keep names and scenario fields on one line.

Repeating create with identical input preserves refinements. For `STORY_ALREADY_LINKED`, continue with the existing change. After an interruption, retry the original input. The CLI restores missing files only when it can verify ownership.

## Closing a change and recovering from errors

After implementation and project checks, run `mad-openspec change close story-1-2` or send `$mad-openspec-close story-1-2` in Codex. Close verifies the link, required artifacts, a nonempty completed checklist, and strict OpenSpec validation. It verifies the archive and synchronization of the main specs, then saves an archive receipt before updating BMAD. Closing the last story leaves the BMAD epic status unchanged.

BMAD 7 sets only the selected plan's `status` to `done`. Existing metadata, comments and body stay intact. For a ticket without a plan, the CLI creates a minimal plan with the local entry ID at the location resolved by the Method reader. The CLI reads back the result before recording `closed`. It leaves story files, indexes and other tickets unchanged.

| Outcome | Next action |
| --- | --- |
| Incomplete tasks or invalid specs | Fix the change, run the applicable checks, and retry close. |
| `BMAD_UPDATE_PENDING` or phase `archived` | Inspect the current plan, fix the BMAD issue and retry close with the same ID. The CLI rechecks ownership, the archive, the receipt and required main specs, then finishes outstanding writes without archiving again. |
| `RECOVERY_REQUIRED`, phase `archiving` or `recovery-required` | Stop retries. Compare the operation log, archived marker, original delta, and main specs to establish which writes succeeded. A second merge or manual edit to the registry or BMAD status can hide an incomplete update. |
| `PROJECT_LOCKED` | Read the PID in `.mad-openspec/write.lock`. Remove a stale lock only after verifying the process has exited. |
| Phase `closed` | Review and commit the result. Repeating close verifies the original archive, receipt and completed ticket without writing files. Later main spec edits are allowed. |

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

Status exits with 0 for a successful report. Known blockers alone allow exit 0, even when that story's readiness check exits with 1. Other diagnostics, including ambiguous inputs and cycles, give exit 1. Invalid command arguments give exit 2. For commands supporting `--json`, stdout contains one report even on operational failure.

### Choosing the next step

Send `$mad-openspec-guide` for help interpreting status or `$mad-openspec-guide story 1.2` to focus on one story. The guide reads project state and recommends the next command or skill. Before the backlog exists, it may ask which planning documents you have completed.

## Update MadOpenSpec in an existing project

Native and previously migrated BMAD 7 projects on MadOpenSpec 0.5.0–0.9.0 can upgrade directly to 1.0.0. Back up the project first.

Starting with 0.7.0, scripts that match Russian messages need to switch to structured output. For example, read `workflowState` and `dependencyState` from `mad-openspec status --json` and use `issues[].code` for diagnostics. Human-readable messages can change.

If you have a BMAD 6 installation, pending journal or profile backup, [resolve it before upgrading](#migrate-a-connected-bmad-6-project).

For a published 1.0.0 release, start with the npm installation below. Installation alone leaves existing project pins unchanged.

```sh
npm install -g mad-openspec@1.0.0
mad-openspec --version
mad-openspec update --dry-run
mad-openspec update
mad-openspec status --json
mad-openspec change check --story 1.2 --json
mad-openspec change progress --story 1.2
```

Use a real story ID and check progress for an active change. Compare the initiative, story and change IDs, blockers, task counts, edits and archive receipts with the backup. A repeat update should list no writes.

Update refreshes the managed skills and BMAD planning guidance, records the tool versions in the setup receipt when present, and updates the pins in a connected project. It supports projects connected without setup and completed setup installations before connection. For other versions, use the CLI identified by the diagnostic. Add `--json` to see affected files. If a managed file was edited locally, save your edits and restore its released contents before retrying.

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

MadOpenSpec 1.0.0 refuses BMAD 6 evidence in the connection, setup record or installation manifest. Keep a complete backup of the installation, skills, settings, local metadata, OpenSpec changes, archives, planning output and any custom or external source folders. Keep backups private.

### Recover an interrupted operation first

If `.mad-openspec/migration/pending.json` exists, keep the journal and backups even if the connection already says BMAD 7. Use the exact CLI version that started the migration. Investigate damaged evidence or conflicting edits before retrying. Check the PID of a leftover write lock before removing it. Follow the originating version's finish preview and finish procedure with the same initiative and verified inputs. To abandon a pending conversion, save new work separately, restore the original BMAD 6 runtime, settings, skills and sources first, then use that same CLI's `mad-openspec migrate --abort`. Verify status and dependencies. Only the originating CLI should clear the journal.

An interrupted profile change has a separate backup at `.mad-openspec/bmad-profile-migration/`. Preserve it and recover the profile with the previous CLI before running setup. Backlog migration commands cannot repair that backup.

### Start a new migration with 0.5.1

Follow the [tagged 0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project). Finish pending create and close operations using the compatible CLI first. Migration requires a connection. If only BMAD 6 is installed, connect the backlog with 0.5.1 before beginning. Keep BMAD 6 intact while updating an older supported pin.

```sh
npm install -g mad-openspec@0.5.1
mad-openspec --version
mad-openspec update --dry-run
mad-openspec update
```

Confirm version 0.5.1. Skip the update pair if the project already uses that pin. Save the original status, progress and blockers. Review each preview before continuing.

```sh
mad-openspec migrate --begin --dry-run
mad-openspec migrate --begin
```

Convert the documents with BMAD 7.2.1 as described in the tagged guide. Select one local repository initiative. Preserve the numeric story IDs, exact sprint keys in `v6_key`, original backlog and sprint file in `archive-v6/`, and registered story files at their original relative paths under the BMAD backup. Keep the markers, registry, changes, archives and receipts intact.

Substitute the converted initiative path and your active story ID. Resolve every discrepancy and repeat the preview before finishing.

```sh
mad-openspec migrate --finish --initiative _bmad-output/initiative-shop --dry-run
mad-openspec migrate --finish --initiative _bmad-output/initiative-shop
mad-openspec status --json
mad-openspec change check --story 1.2 --json
mad-openspec change progress --story 1.2
```

With 0.5.1 still installed, compare identities, task counts, plans, blockers and archive receipts to the saved evidence. After successful verification, [install 1.0.0, preview and run update, then repeat the checks](#update-madopenspec-in-an-existing-project).
