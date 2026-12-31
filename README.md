# MadOpenSpec

MadOpenSpec connects BMAD 7 planning with spec-driven development (SDD) in OpenSpec. In BMAD, you define requirements and group story tickets into epics within an initiative stored in your repository. OpenSpec records the project’s accepted behavior and describes how each proposed change would affect it.

MadOpenSpec links each selected story to one OpenSpec change and checks story and epic dependencies before implementation. When you close the change, MadOpenSpec verifies the archive and the updated project specs before setting the story’s plan status to `done` in BMAD. When planning the next change, BMAD’s PM and PO agents use those specs to identify what still needs to be built.

## How the tools fit together

```text
BMAD 7        Plan requirements, epics, and stories
  |
  | selected story from the connected initiative
  v
MadOpenSpec   Link the story to one OpenSpec change
  |
  | linked change
  v
OpenSpec      Specify behavior and implementation tasks
  |
  | updated specs and archived change
  v
MadOpenSpec   Verify both and mark the linked story done in BMAD
```

## Set up the tools

A new project gets BMAD 7.2.1 with the planning profile, OpenSpec 2.1.1 and Codex skills in `.agents/skills/`. Install Node.js 22.20.0 or later, npm, Git, uv and Python 3.11+ with PyYAML. Check the Python environment with `python3 -I -B -c "import tomllib, yaml"`. Setup needs network access to fetch the pinned BMAD modules. Preview runs offline.

The CLI uses English for help, reports and diagnostics. It preserves the original language of ticket titles, task descriptions and quoted tool output.

BMAD uses English for conversations and documents by default. To chat in Russian and keep documents in English, add `--communication-language Russian` to both setup commands. Set the document language separately with `--document-output-language <language>`. The preview shows both choices.

To install both complete BMAD 7 modules, add `--bmad-profile full` to both setup commands. [Check the version and profile](docs/usage.md#installation-and-setup) before installing.

**Breaking change in 0.6.0.** BMAD 6 projects and the `migrate` command are no longer supported. For a new migration, back up your project and use [MadOpenSpec 0.5.1](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project). Recover an interrupted migration with the CLI version that started it. For native or already migrated BMAD 7 projects on 0.5.0, 0.5.1, 0.6.0, 0.7.0, 0.7.1, 0.8.0 or 0.8.1, [preview and run the update](docs/usage.md#update-madopenspec-in-an-existing-project).

Install the CLI from npm, then run setup from your target project.

```sh
npm install -g mad-openspec
mad-openspec --version

cd /absolute/path/to/target-project
mad-openspec setup --dry-run
mad-openspec setup
```

## Connect the backlog

**BMAD 7.** In Codex, use `$bmad-agent-pm` to plan the product and `$bmad-agent-po` to organize stories in a local repository initiative. If the initiative already exists, [connect it directly](docs/usage.md#bmad-721-repository-initiatives). For multiple initiatives, pass `--initiative` with the project-relative path.

Connect the backlog from the project root and check which stories are open.

```sh
mad-openspec connect
mad-openspec status
```

For read-only reports from external clients on the qualified Mac configuration, see [external inspection](docs/usage.md#external-inspection).

## Take one story through implementation

The prepare and apply skills run native OpenSpec commands from the saved `openspec.root`. For a global npm installation, run `export PATH="$(npm root -g)/mad-openspec/node_modules/.bin:$PATH"` in the current shell and check that `openspec --version` prints `2.1.1`. For a local installation, use `export PATH="$PWD/node_modules/.bin:$PATH"` from the project root.

Suppose BMAD story `1.2` calls for exporting a report to CSV.

Invoke each skill in a separate message to your coding agent.

1. **Prepare.** Send `$mad-openspec-prepare story 1.2`. Review the proposal, spec changes, design, and tasks for `story-1-2`. Approve them when they describe the work you want.
2. **Implement.** Send `$mad-openspec-apply story 1.2`. The agent checks prerequisites, implements the tasks, and runs the project's checks. BMAD 7 uses ticket `after` references. [Dependency examples](docs/usage.md#story-dependencies)
3. **Close.** After the checks pass, send `$mad-openspec-close story-1-2`. Review the epic checklist, then commit the code, specs, archive, and updated BMAD and MadOpenSpec records together.

For help choosing the next story, send `$mad-openspec-guide`. For CLI commands, JSON reports, and recovery steps, see the [usage guide](docs/usage.md).

For changes by version, see the [changelog](https://github.com/briginas/MadOpenSpec/blob/main/CHANGELOG.md).

## Development

See the [archived proposal source index](https://github.com/briginas/MadOpenSpec/blob/main/docs/archive-sources.md) for the current locations of planning documents and specifications cited by earlier stories.

Run the CI checks from the MadOpenSpec checkout with the [BMAD 7 prerequisites](docs/usage.md#install-bmad-7-for-codex) available.

```sh
npm ci
npm run typecheck
npm run build
npm test
npm exec -- openspec validate --all --strict
npm run test:smoke
```

The smoke suite exercises the source and packaged CLI in temporary projects. To test recovery and customization with both real BMAD profiles, run `node --test test/integration/setup7.test.ts` with network access.

### Verify the release archive locally

Build and qualify the release archive from a clean source revision on the qualified Mac. Use the same archive on Ubuntu to check installed files, both BMAD 7 profiles, safe refusal of BMAD 6 metadata, verified closure and inspection refusal. Setup needs network access.

```sh
node scripts/inspection/build.ts
node scripts/inspection/qualify.ts /absolute/path/to/mad-openspec-0.9.0.tgz /absolute/path/to/0.8.1/dist/bin/mad-openspec.js
```

The [release procedure](scripts/inspection/README.md) describes the candidate records and the installed package check.

## Publish a release

Update the package manifest and lockfile. Copy the template from the opening comment in [CHANGELOG.md](https://github.com/briginas/MadOpenSpec/blob/main/CHANGELOG.md?plain=1) and fill in the new entry. GitHub Actions uses the tag (`vX.Y.Z`) as the release title and the text under `## [X.Y.Z]` as the description. Use `###` for sections within a release and omit empty sections.

Commit the release source. Qualify one archive and obtain the maintainer's approval after consumer review. Follow the [candidate handoff procedure](scripts/inspection/README.md#handoff-to-github-actions) to bind its digest and evidence to the annotated version tag. GitHub Actions runs CI, verifies the archive in a clean installation, publishes the checked bytes through npm trusted publishing and compares registry integrity before creating the GitHub Release. The npm trusted publisher is `briginas/MadOpenSpec`, workflow `release.yml`, with direct publishing enabled.

## License

[MIT](LICENSE) © 2026 Ivan Briginas.
