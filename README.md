# MadOpenSpec

MadOpenSpec makes spec-driven development (SDD) easier to follow by connecting a plan for what to build with an up-to-date specification of what the project already does. BMAD’s planning tools turn product goals into requirements, epics, and stories. OpenSpec records the expected behavior for each change and keeps the project specs current as stories are completed.

MadOpenSpec links each selected BMAD story to one OpenSpec change. Review the proposed behavior and tasks, implement the story, and run the project checks. When you close the change, MadOpenSpec updates the project specs, archives the change, and marks the story `done` in BMAD.

## How the tools fit together

```text
BMAD          Plan requirements, epics, and stories
  |
  | selected story
  v
MadOpenSpec   Link the story to one OpenSpec change
  |
  | linked change
  v
OpenSpec      Specify behavior and tasks
  |
  | updated specs and archived change
  v
MadOpenSpec   Mark the linked story done in BMAD
```

## Set up the tools

A new project gets BMAD 7.2.1 with the planning profile, OpenSpec 2.1.1 and Codex skills in `.agents/skills/`. Install Node.js 22.20.0 or later, npm, Git, uv and Python 3.11+ with PyYAML. Check the Python environment with `python3 -I -B -c "import tomllib, yaml"`. Setup needs network access to fetch the pinned BMAD modules. Preview runs offline.

The CLI uses English for help, reports and diagnostics. It preserves the original language of ticket titles, task descriptions and quoted tool output.

BMAD uses English for conversations and documents by default. To chat in Russian and keep documents in English, add `--communication-language Russian` to both setup commands. Set the document language separately with `--document-output-language <language>`. The preview shows both choices.

To install both complete BMAD 7 modules, add `--bmad-profile full` to both setup commands. [Check the version and profile](docs/usage.md#installation-and-setup) before installing.

**Breaking change in 0.6.0.** BMAD 6 projects and the `migrate` command are no longer supported. For a new migration, back up your project and use [MadOpenSpec 0.5.1](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project). Recover an interrupted migration with the CLI version that started it. For native or already migrated BMAD 7 projects on 0.5.0, 0.5.1, 0.6.0 or 0.7.0, [preview and run the update](docs/usage.md#update-madopenspec-in-an-existing-project).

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

The release check inspects the installed files and verifies that the consumer resolves one copy of `bmad-method@7.2.1`. It installs both profiles in separate projects, checks safe refusal of BMAD 6 metadata and takes a blocked ticket through verified closure and retry. Setup needs network access.

```sh
candidate=$(mktemp -d)
archive=$(npm pack --silent --pack-destination "$candidate")
mkdir "$candidate/consumer"
npm install --prefix "$candidate/consumer" "$candidate/$archive"
node scripts/check-package.ts "$candidate/consumer"
```

The archive and consumer installation remain in `$candidate` for inspection. A failed check stops the release before the archive is uploaded for publication.

## Publish a release

Update the version in the package manifest and lockfile. Add a matching version section to `CHANGELOG.md` with the user-visible changes, omitting routine upgrade reminders. Commit the changes, then push the commit and its matching stable version tag (for example, `v0.3.8`). GitHub Actions runs CI, installs the release tarball in a clean directory, publishes that tarball to npm and compares its SHA-512 digest with the registry integrity value before creating the GitHub Release from the changelog section. The npm trusted publisher is `briginas/MadOpenSpec`, workflow `release.yml`, with direct publishing enabled.

For the first publication only, set the repository variable `NPM_BOOTSTRAP_TAG` to the first tag before pushing it. Download the successful run's `npm-package` artifact and publish the tarball with `npm publish <tarball> --access public`. Verify installation from npm, create the GitHub Release for the same tag, configure the trusted publisher on npm, and remove the variable.

## License

[MIT](LICENSE) © 2026 Ivan Briginas.
