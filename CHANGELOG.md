# Changelog

<!--
Release template. Paste a copy of the entry after this comment, above the latest release.
Replace the placeholders, omit empty sections and use absolute links in the notes.
Add [X.Y.Z]: https://github.com/briginas/MadOpenSpec/releases/tag/vX.Y.Z
to the link definitions at the end of this file.

## [X.Y.Z] · YYYY-MM-DD

Summarize the main benefit for users in one or two sentences.

### What's new

- Describe a new capability and give a short example.

### Improvements

- Explain what is easier, faster or more reliable.

### Bug fixes

- Describe the symptom and the corrected behavior.

### Breaking changes

- Identify who is affected and what they need to change.

### Upgrade instructions

Use a range for consecutive supported releases. Include upgrade commands and verification steps.
Cover inspect compatibility, native and migrated BMAD 7 projects, the BMAD 6
migration guide and recovery of interrupted migrations.

### Known limitations

- Explain the affected configurations and any workarounds.
-->

## [1.1.0] · 2027-01-01

### What's new

- Guide, prepare, apply and close now number every set of choices in ordinary chat, including clarifications. Each question starts at 1. Reply `2` to select the second story, for example. Starting work on that story takes a separate reply.
- A number selects an option once, only for the current question. If your choice is unclear or out of range, the agent repeats the numbered options and waits. Exact commands and clear text replies still work.

### Improvements

- The guides and release notes now show consecutive versions that support a direct upgrade as a range.

### Upgrade instructions

Native and migrated BMAD 7.2.1 projects on MadOpenSpec 0.5.0–1.0.0 can update directly to 1.1.0. Preview with `mad-openspec update --dry-run`, apply with `mad-openspec update`, and confirm a repeat lists no pending writes. Use the [0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project) for new BMAD 6 migrations. Recover interrupted migrations with the CLI that started them.

The `mad-openspec inspect` command requires project pin 1.1.0. See the [inspection guide](https://github.com/briginas/MadOpenSpec/blob/v1.1.0/docs/usage.md#external-inspection) for configuration and limits.

## [1.0.0] · 2026-12-31

### Breaking changes

- An explicit invocation of `$mad-openspec-release` now authorizes one complete stable release. It replaces the staged preparation, qualification, approval, and publication commands.
- New GitHub releases no longer carry a per-release inspection qualification report. Use the packaged `reader.json` to check the required macOS kernel, architecture, and Node.js version. Independent inspection tests remain available.

### Release workflow

- The maintainer command builds the full macOS package and runs the unit suite in an isolated snapshot before committing and pushing the release edits.
- GitHub Actions publishes the same archive to npm through trusted publishing, removes the temporary draft asset, and publishes the GitHub release with the tagged changelog.

### Upgrade instructions

Native and migrated BMAD 7.2.1 projects on MadOpenSpec 0.5.0–0.9.0 can update directly to 1.0.0. Preview with `mad-openspec update --dry-run`, apply with `mad-openspec update`, and confirm a repeat lists no pending writes. Use the [0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project) for new BMAD 6 migrations. Recover interrupted migrations with the CLI that started them.

The `mad-openspec inspect` command requires project pin 1.0.0. See the [inspection guide](https://github.com/briginas/MadOpenSpec/blob/v1.0.0/docs/usage.md#external-inspection) for configuration and limits.

## [0.9.0] · 2026-12-31

- Resume an open OpenSpec change after all tasks were checked off. When a defect matches one task under an unchanged acceptance criterion, the apply workflow reopens that task and reruns the failing check before offering closure. Projects that require independent review also require a passing recheck and fresh acceptance.
- Maintainers can prepare, qualify and publish one approved npm archive. If publication is interrupted, the workflow can resume from verified evidence, recheck the original GitHub Actions run before each draft recovery write, and require complete installation checks before marking the release verified.

### Upgrade instructions

Native and migrated BMAD 7.2.1 projects on MadOpenSpec 0.5.0–0.8.1 can update directly to 0.9.0. Preview with `mad-openspec update --dry-run`, apply with `mad-openspec update`, and confirm a repeat lists no pending writes. Use the [0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project) for new BMAD 6 migrations. Recover interrupted migrations with the CLI that started them.

The `mad-openspec inspect` command requires project pin 0.9.0. See the [inspection guide](https://github.com/briginas/MadOpenSpec/blob/v0.9.0/docs/usage.md#external-inspection) for configuration and limits.

## [0.8.1] · 2026-12-30

- The guide, prepare, apply and close skills now present plain-text choices in ordinary chat and wait for an explicit reply before running the selected action.
- Native and migrated BMAD 7.2.1 projects on MadOpenSpec 0.5.0–0.8.0 can explicitly update to 0.8.1. Preview with `mad-openspec update --dry-run`, apply with `mad-openspec update`, and confirm a repeat lists no writes. Use the [0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project) for new BMAD 6 migrations. Recover an interrupted migration with the CLI version that started it.
- The 0.8.1 `inspect` archive requires the 0.8.1 project pin. Earlier pins return `VERSION_MISMATCH`. See the [inspection guide](https://github.com/briginas/MadOpenSpec/blob/v0.8.1/docs/usage.md#external-inspection) for the qualified configuration, limits and response handling.

## [0.8.0] · 2026-12-26

- The npm package adds read-only `inspect` for external clients on the qualified Mac configuration. It reports the saved initiative with ticket identity, progress, closure and blockers. See the [inspection guide](https://github.com/briginas/MadOpenSpec/blob/v0.8.0/docs/usage.md#external-inspection) for the runtime, project pin, limits and response handling.
- Native and migrated BMAD 7.2.1 projects on 0.7.1 can explicitly update and retain their ticket links, language settings and archives. For a new BMAD 6 migration, use the [0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project). Recover an interrupted migration with the CLI version that started it.
- The release workflow installs the approved archive to verify the BMAD 7 profiles and Ubuntu inspection refusal. It publishes the same archive to npm and checks registry integrity before creating the GitHub Release.

## [0.7.1] · 2026-12-22

- `status` and `change check` now flag missing links, unfinished operations and conflicting completion records. Independent stories remain available. Batch ticket lookups speed up both commands on larger BMAD backlogs.
- `change close` lists unfinished tasks and distinguishes an empty checklist from unfinished work. For scripts that match message text, the diagnostic code remains `INCOMPLETE_TASKS`. Close verifies counts against the archived checklist and checks the full set of required main specifications before resuming a pending BMAD update.
- Retrying `setup` repairs an interrupted installation record when the installed components pass verification. Creation and closure also detect changes to source files or migration state during an operation.
- The CLI preserves Unicode across subprocess output chunks and includes `epicGates` in failed JSON checks. New proposals include project-relative source paths for use after archiving.
- The prepare and apply skills explain how to run the bundled OpenSpec 2.1.1 CLI from the configured root.
- Native and migrated BMAD 7 projects on 0.7.0 can upgrade directly and keep their BMAD 7.2.1 ticket links. For a new BMAD 6 migration, use the [0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project). Recover an interrupted migration with the CLI version that started it.

## [0.7.0] · 2026-12-20

- **Breaking change for scripts that match message text.** The CLI now reports progress, diagnostics and recovery steps in English, including explanations in JSON. Use structured status fields and error codes for automation. Command syntax, JSON structure and exit codes are unchanged.
- The packaged skills use English instructions and ask questions in your language. Ticket titles, task descriptions and existing language preferences keep their original wording or values.
- Native and migrated BMAD 7 projects on MadOpenSpec 0.5.0–0.6.0 can update directly. The installer still uses BMAD 7.2.1. For a new BMAD 6 migration, follow the [0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project). Recover an interrupted migration with the CLI version that started it.

## [0.6.0] · 2026-12-20

- **Breaking change.** MadOpenSpec now supports only BMAD 7.2.1 repository tickets. Setup installs the planning profile by default. Use `--bmad-profile full` for both complete modules. Conversation and document languages still default independently to English.
- Connect with `mad-openspec connect --initiative <path>`. Use the ticket index for change creation. The CLI resolves the story file and completes the ticket plan after it verifies the OpenSpec archive. Document and sprint flags have been removed.
- Before upgrading a connected BMAD 6 project, follow the [MadOpenSpec 0.5.1 migration procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project). The `migrate` command has been removed. Recover pending migrations with the CLI that started them. Native and migrated BMAD 7 projects on MadOpenSpec 0.5.0–0.5.1 can preview and run `mad-openspec update` directly.

## [0.5.1] · 2026-12-19

- New BMAD 6 and 7 projects default to English for conversations and documents. Setup shows both languages in previews and installation reports. To keep the previous defaults for new projects, run `mad-openspec setup --communication-language Russian --document-output-language Russian`. Existing projects keep their settings.

## [0.5.0] · 2026-12-18

- New projects use BMAD 7.2.1 with the planning profile. Setup requires Git, uv and Python 3.11 or later with PyYAML. Use `--bmad-version 6.12.4` to start a BMAD 6 project.
- Connect a local BMAD 7 initiative with `mad-openspec connect --initiative <path>`. MadOpenSpec reads ticket dependencies, checks readiness and marks the story plan done when its OpenSpec change closes.
- Existing BMAD 6 projects keep their version during updates. To move to BMAD 7, preview the migration with `mad-openspec migrate --begin --dry-run` and follow the [migration guide](https://github.com/briginas/MadOpenSpec/blob/v0.5.0/docs/usage.md#migrate-a-connected-bmad-6-project) to preserve story links, archives and completion records.

## [0.4.0] · 2026-11-26

- Upgrade to OpenSpec 2.1.1 and Node.js 22.20.0 or later. Run `mad-openspec update` to migrate project skills and existing connections.
- New installations use the BMAD planning profile by default. Use `--bmad-profile full` for all core and BMM skills, or preview an existing installation's migration with `mad-openspec setup --bmad-profile planning --dry-run`.

## [0.3.10] · 2026-11-20

- Setup and update connect BMAD requirements, sprint change proposals and story planning to accepted capability specifications, including changes made directly through OpenSpec.

## [0.3.9] · 2026-11-20

- The apply skill continues when only the implementation method changes. When acceptance criteria change, it pauses implementation, routes the affected documents to their BMAD owners and returns the same OpenSpec change for fresh approval.

## [0.3.8] · 2026-11-19

- The README uses a plain-text diagram of the BMAD, MadOpenSpec, and OpenSpec workflow so it is readable on npm as well as GitHub.

## [0.3.7] · 2026-11-19

- First public npm release. Install the CLI with `npm install -g mad-openspec`.
- Connect a BMAD backlog, prepare an OpenSpec change for a selected story, and mark the story done when the change is archived.

[1.1.0]: https://github.com/briginas/MadOpenSpec/releases/tag/v1.1.0
[1.0.0]: https://github.com/briginas/MadOpenSpec/releases/tag/v1.0.0
[0.9.0]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.9.0
[0.8.1]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.8.1
[0.8.0]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.8.0
[0.7.1]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.7.1
[0.7.0]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.7.0
[0.6.0]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.6.0
[0.5.1]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.5.1
[0.5.0]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.5.0
[0.4.0]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.4.0
[0.3.10]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.3.10
[0.3.9]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.3.9
[0.3.8]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.3.8
[0.3.7]: https://github.com/briginas/MadOpenSpec/releases/tag/v0.3.7
